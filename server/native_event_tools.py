"""Native type-75 tool consumers; source double dial and disclosed super pool."""
from functools import lru_cache
import json
from pathlib import Path
import secrets

import character_progress
import inventory
from mail_rewards import RewardError
import netzone_events as events
import source_campaigns as game
import storage


@lru_cache(maxsize=1)
def catalog():
    data=json.loads(Path(__file__).with_name('source_extras_catalog.json').read_text(encoding='utf-8'))
    for tool in data['tools'].values():
        assert all(type(p['nDropRate']) is int and p['nDropRate']>0 for p in tool['outer']+tool['inner'])
    assert sum(p['nDropRate'] for p in data['tools']['2600004']['outer'])==10_000_000
    assert sum(p['nDropRate'] for p in data['tools']['2600004']['inner'])==10_000_000
    assert data['tools']['8000245']['minimumLevel']==20
    assert len(data['vip']['outer'])==10 and sum(p['nDropRate'] for p in data['vip']['outer'])==10_000_000
    return data


def initialize():
    catalog()
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_native_tool_spins(id INTEGER PRIMARY KEY AUTOINCREMENT,profile_id INTEGER NOT NULL,tool_id INTEGER NOT NULL,created_at INTEGER NOT NULL,awards TEXT NOT NULL)')
        if 'mode' not in {r[1] for r in db.execute('PRAGMA table_info(bb_native_tool_spins)')}:db.execute("ALTER TABLE bb_native_tool_spins ADD COLUMN mode TEXT NOT NULL DEFAULT 'normal'")
        db.execute('CREATE INDEX IF NOT EXISTS bb_native_tool_history ON bb_native_tool_spins(profile_id,tool_id,id)')


def extend_available(allowed):
    data=catalog()
    for key,row in data['items'].items():
        if row['nContType'] not in (2,3):continue
        allowed['item:'+key]=dict(key='item:'+key,kind='item',id=int(key),name=data['names'][key],category='event',
            unique=False,level=0,container=row['nContType'],stack_max=row['iStackMax'],max_quantity=1_000_000)
    return allowed


def resolve(item_id,quantity,*,proof=False):
    if item_id==3000153:
        # The source only promises moon/sun crystal. Quantity and 50/50 choice
        # are disclosed local policy, not inferred original server odds.
        return [game.reward('item',i,quantity) for i in (3000147,3000148)] if proof else [game.reward('item',(3000147,3000148)[secrets.randbelow(2)],quantity)]
    rows=catalog()['fixedPacks'].get(str(item_id))
    if rows:
        result=[]
        for r in rows:
            if r['nGiveType']==1:result.append(game.reward('item',r['nReuseA'],r['iCount']*quantity))
            elif r['nGiveType']==2 and r['nReuseA'] in (1,2,3):result.append(game.reward('currency',{1:'cash',2:'golden',3:'gift'}[r['nReuseA']],r['iCount']*quantity))
            else:raise RewardError('tool_pack','Gói thưởng chưa được hỗ trợ.')
        return result
    return game.slot_rewards(item_id,quantity,False)


def vip_entitlement(db,state,stamp,profile_id=None):
    import character_info
    vip=character_info.public_vip_fields(db,state,profile_id if profile_id is not None else state.get('char_id'))
    points=vip['char_vippoint'];expires=vip['char_vip_time']
    level=max([0]+[r['nId'] for r in catalog()['vip']['levels'] if points>=r['nPoint']]) if expires>stamp else 0
    return dict(level=level,expiresAt=expires,ready=level>=catalog()['vip']['minimumVip'])


def use(db,ident,state,tool_id,count,stamp,allowed,*,vip=False):
    tool=catalog()['tools'].get(str(tool_id))
    if not tool or vip and tool_id!=2600004:raise RewardError('tool_unknown','Đạo cụ không thuộc bảng sử dụng này.')
    cost=count
    if vip:
        if not vip_entitlement(db,state,stamp,ident)['ready']:raise RewardError('vip_required','Cần VIP từ cấp 3 còn hạn; chưa dùng Quả cầu.')
        tool=dict(tool,**catalog()['vip']);cost=count*tool['costPerSpin']
    if character_progress.snapshot(db,state)['level']<tool['minimumLevel']:
        raise RewardError('tool_level','Cần đạt cấp '+str(tool['minimumLevel'])+' để dùng đạo cụ này.')
    if events._count(inventory.load(db),tool_id)<cost:raise RewardError('tool_missing','Không đủ đạo cụ dùng được; chưa trừ gì.')
    proof=[]
    for p in tool['outer']+tool['inner']:proof+=resolve(p['nItemID'],p['iCount']*count,proof=True)
    # One immutable proof for every possible slot of every draw precedes RNG.
    costs=[(tool_id,cost)];events._plan(db,events._rewards(proof),allowed,costs)
    awards=[];grants=[]
    for _ in range(count):
        rings=[];rows=[]
        for name,pool in [('outer',tool['outer']),('inner',tool['inner'])]:
            if not pool:continue
            p=pool[events._draw_slot([q['nDropRate'] for q in pool])]
            selected=resolve(p['nItemID'],p['iCount']);rows+=selected
            rings.append(dict(ring=name,sourceRow=p['nID'],itemId=p['nItemID'],quantity=p['iCount']))
        grants+=rows;awards.append(dict(rings=rings,rewards=game.public_rewards(rows,allowed)))
    value=events._plan(db,events._rewards(grants),allowed,costs)
    db.execute('INSERT INTO bb_native_tool_spins(profile_id,tool_id,created_at,awards,mode) VALUES(?,?,?,?,?)',(ident,tool_id,stamp,events._json(awards),'vip' if vip else 'normal'))
    return value,awards


def snapshot(db,ident,state,stamp,allowed):
    bags=inventory.load(db);level=character_progress.snapshot(db,state)['level'];out=[];data=catalog()
    def describe(ident_tool,tool,mode):
        rings={}
        for name,pool in [('outer',tool['outer']),('inner',tool['inner'])]:
            total=sum(p['nDropRate'] for p in pool)
            rings[name]=[dict(sourceRow=p['nID'],itemId=p['nItemID'],name=data['names'][str(p['nItemID'])],quantity=p['iCount'],probability=p['nDropRate']/total) for p in pool]
        history=[dict(createdAt=r['created_at'],awards=json.loads(r['awards'])) for r in db.execute('SELECT created_at,awards FROM bb_native_tool_spins WHERE profile_id=? AND tool_id=? AND mode=? ORDER BY id DESC LIMIT 3',(ident,ident_tool,mode))]
        return dict(id=ident_tool,mode=mode,name=tool['name'],costPerSpin=tool.get('costPerSpin',1),minimumLevel=tool['minimumLevel'],levelReady=level>=tool['minimumLevel'],count=events._count(bags,ident_tool),rules=tool['rules'],rings=rings,history=history)
    for key,tool in data['tools'].items():
        entry=describe(int(key),tool,'normal')
        if key=='2600004':
            entry['vip']=dict(describe(2600004,dict(tool,**data['vip']),'vip'),entitlement=vip_entitlement(db,state,stamp,ident))
        out.append(entry)
    return out
