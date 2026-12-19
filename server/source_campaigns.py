"""Source roulette type 14 and explicitly disclosed local event policies.

No client chooses a reward, price, account or progress. Source templates are
bounded to this catalog. Receipt, balance, grant and progress commit together.
"""
from datetime import datetime
from functools import lru_cache
import json
from pathlib import Path
import secrets
import time

import character_progress
import characters
import cosmetic_shop
import finance_fund
import inventory
import mail_rewards
from mail_rewards import RewardError
import netzone_events as events
import normal_shop
import offline_mail
import social_quests
import storage


@lru_cache(maxsize=1)
def catalog():
    value=json.loads(Path(__file__).with_name('source_campaigns_catalog.json').read_text(encoding='utf-8'))
    value['start']=int(datetime.fromisoformat(value['startsAt']).timestamp())
    value['end']=int(datetime.fromisoformat(value['endsAt']).timestamp())
    assert value['start']<value['end'] and events.ID.fullmatch(value['campaignId'])
    rows=value['roulette']['prizes']
    assert len(rows)==12 and sum(r['nDropRate'] for r in rows)==10_000_000
    assert all(r['nType']==14 and r['nNeedItemId']==2600054 and r['nDropRate']>0 for r in rows)
    assert value['cloud']['capacity']==10 and value['cloud']['dailyLimit']==20
    return value


def initialize(*,start_worker=True):
    catalog();events.initialize()
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_r14_bank(profile_id INTEGER NOT NULL,campaign TEXT NOT NULL,tickets INTEGER NOT NULL CHECK(tickets>=0),uses INTEGER NOT NULL CHECK(uses>=0),PRIMARY KEY(profile_id,campaign))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_r14_daily(profile_id INTEGER NOT NULL,campaign TEXT NOT NULL,day TEXT NOT NULL,login INTEGER NOT NULL DEFAULT 0,bought INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(profile_id,campaign,day))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_r14_spins(id INTEGER PRIMARY KEY AUTOINCREMENT,profile_id INTEGER NOT NULL,campaign TEXT NOT NULL,created_at INTEGER NOT NULL,awards TEXT NOT NULL)')
    import cloud_purchase
    import native_event_tools,roulette_rank
    native_event_tools.initialize();roulette_rank.initialize()
    import source_welfare
    source_welfare.initialize()
    import pvp_drop_events
    pvp_drop_events.initialize()
    import team_competitions
    team_competitions.initialize(recover=start_worker)
    import firepower_events
    firepower_events.initialize()
    import arena_events
    arena_events.initialize()
    cloud_purchase.initialize(start_worker=start_worker)


def now():return int(time.time())
def day_key(stamp):return datetime.fromtimestamp(stamp,events.VN).strftime('%Y-%m-%d')
def active(stamp):return catalog()['start']<=stamp<catalog()['end']
def reward(kind,ident,quantity):return dict(kind=kind,id=ident,quantity=quantity)


def available(db):
    result=dict(events._available(db));source=catalog()
    for key,row in source['items'].items():
        cont=row['nContType']
        if cont not in (2,3):continue  # Helpers retain the existing runtime consumer guard.
        result['item:'+key]=dict(key='item:'+key,kind='item',id=int(key),name=source['names'][key],category='event',
            unique=False,level=0,container=cont,stack_max=row['iStackMax'],max_quantity=1_000_000)
    import native_event_tools
    result=native_event_tools.extend_available(result)
    # Honor medals are a native stackable material, not a grant of Guild points.
    if 'item:2004051' in result:result['item:2004051']['name']='Huân chương danh dự đội'
    return result


def public_rewards(rows,allowed):return [events._public_reward(r,allowed) for r in events._rewards(rows)]


def bank(db,ident):
    r=db.execute('SELECT tickets,uses FROM bb_r14_bank WHERE profile_id=? AND campaign=?',(ident,catalog()['campaignId'])).fetchone()
    return dict(r) if r else dict(tickets=0,uses=0)


def daily(db,ident,stamp):
    r=db.execute('SELECT login,bought FROM bb_r14_daily WHERE profile_id=? AND campaign=? AND day=?',(ident,catalog()['campaignId'],day_key(stamp))).fetchone()
    return dict(r) if r else dict(login=0,bought=0)


def owned_water(db):
    return bool(db.execute("SELECT 1 FROM garage WHERE profile_id=? AND tank_id=10000079 AND COALESCE(json_extract(data,'$.cont_type'),0)=0",(storage.profile_id(),)).fetchone())


def water_reward(owned):
    return reward('item',2900055,catalog()['roulette']['duplicateFragments']) if owned else reward('tank',10000079,1)


def slot_rewards(item_id,quantity,owned):
    source=catalog()
    if item_id==2000059:return [water_reward(owned)]
    fixed=source['fixedPacks'].get(str(item_id))
    if not fixed:return [reward('item',item_id,quantity)]
    result=[]
    for row in fixed:
        if row['nGiveType']==1:result.append(reward('item',row['nReuseA'],row['iCount']*quantity))
        elif row['nGiveType']==2 and row['nReuseA'] in (1,2,3):
            result.append(reward('currency',{1:'cash',2:'golden',3:'gift'}[row['nReuseA']],row['iCount']*quantity))
        else:raise RewardError('source_pack','Gói thưởng chưa có cách mở đã xác minh.')
    return result


def weights(uses):
    return [r['nDropRate'] if r['nID']!=146 or uses+1>=catalog()['roulette']['rareAfterUses'] else 0 for r in catalog()['roulette']['prizes']]


def spin(db,ident,count,allowed,stamp=None):
    import roulette_rank
    stamp=now() if stamp is None else stamp;roulette_rank.ensure_open(db,stamp)
    source=catalog();current=bank(db,ident)
    if current['tickets']<count:raise RewardError('tickets_missing','Không đủ vé của kỳ này; chưa trừ gì.')
    owned=owned_water(db);proof=[]
    for p in source['roulette']['prizes']:
        if p['nID']==146:
            if current['uses']+count<source['roulette']['rareAfterUses']:continue
            if not owned:proof.append(reward('tank',10000079,1))
            proof.append(reward('item',2900055,source['roulette']['duplicateFragments']*count))
        else:proof+=slot_rewards(p['nItemID'],p['iCount']*count,owned)
    # Prove capacity for every reachable drop BEFORE consuming RNG. The shared
    # proof includes duplicates, all ten draws, and fixed-pack auto-expansion.
    events._plan(db,events._rewards(proof),allowed)
    grants=[];awards=[]
    for i in range(count):
        slot=events._draw_slot(weights(current['uses']+i));p=source['roulette']['prizes'][slot]
        rows=slot_rewards(p['nItemID'],p['iCount'],owned)
        grants+=rows;owned=owned or any(r['kind']=='tank' for r in rows)
        awards.append(dict(slot=slot,sourceItemId=p['nItemID'],quantity=p['iCount'],name=source['names'][str(p['nItemID'])],rewards=public_rewards(rows,allowed)))
    value=events._plan(db,events._rewards(grants),allowed)
    db.execute('UPDATE bb_r14_bank SET tickets=tickets-?,uses=uses+? WHERE profile_id=? AND campaign=?',(count,count,ident,source['campaignId']))
    db.execute('INSERT INTO bb_r14_spins(profile_id,campaign,created_at,awards) VALUES(?,?,?,?)',(ident,source['campaignId'],stamp,events._json(awards)))
    return value,awards


def open_egg(db,item_id,allowed):
    if item_id not in (2003079,2004215):raise RewardError('egg_unknown','Trứng chưa được hỗ trợ ở bảng này.')
    if events._count(inventory.load(db),item_id)<1:raise RewardError('egg_missing','Bạn chưa có trứng này.')
    costs=[(item_id,1)];owned=owned_water(db)
    common=[reward('currency','golden',10000),reward('item',3000051,50),reward('item',3000001,50),reward('item',3000147,5),reward('item',3000148,5)]
    if item_id==2003079:
        possibilities=[[reward('item',2900055,5)],[water_reward(owned)],*[[r] for r in common]]
    else:
        common=[reward('item',4400001,1),reward('item',3800002,1),reward('item',3900002,1)]
        possibilities=[[reward('item',4441008,1)],*[[r] for r in common]]
    for rows in possibilities:events._plan(db,rows,allowed,costs)
    roll=secrets.randbelow(100)
    if item_id==2003079:
        rows=[reward('item',2900055,1+secrets.randbelow(5))] if roll<90 else [water_reward(owned)] if roll<95 else [common[secrets.randbelow(5)]]
    else:rows=[reward('item',4441008,1)] if roll<5 else [common[secrets.randbelow(3)]]
    return events._plan(db,rows,allowed,costs)


def _status(db,ident,state,stamp,allowed):
    import cloud_purchase,native_event_tools,roulette_rank
    source=catalog();current=bank(db,ident);today=daily(db,ident,stamp)
    level=character_progress.snapshot(db,state)['level'];lobby=finance_fund._lobby(state);opened=active(stamp) and lobby
    w=weights(current['uses']);total=sum(w);bags=inventory.load(db)
    prizes=[dict(slot=i,itemId=p['nItemID'],name=source['names'][str(p['nItemID'])],quantity=p['iCount'],probability=w[i]/total,
                 requiredUses=source['roulette']['rareAfterUses'] if p['nID']==146 else 0) for i,p in enumerate(source['roulette']['prizes'])]
    leaders=[dict(name=r['name'],uses=r['uses']) for r in db.execute("SELECT COALESCE(json_extract(w.state,'$.name'),'Người chơi') name,b.uses FROM bb_r14_bank b JOIN worlds w ON w.profile_id=b.profile_id WHERE b.campaign=? AND b.uses>0 ORDER BY b.uses DESC,b.profile_id LIMIT 10",(source['campaignId'],))]
    history=[dict(createdAt=r['created_at'],awards=json.loads(r['awards'])) for r in db.execute('SELECT created_at,awards FROM bb_r14_spins WHERE profile_id=? AND campaign=? ORDER BY id DESC LIMIT 3',(ident,source['campaignId']))]
    eggs=[dict(itemId=i,name=source['names'][str(i)],count=events._count(bags,i)) for i in (2003079,2004215)]
    return dict(success=True,profileId=ident,campaignId=source['campaignId'],serverNow=stamp,endsAt=source['end'],level=level,
        currency=cosmetic_shop.snapshot(db)['currency'][:3],open=opened,toolsOpen=lobby,eggRules=source['eggRules'],
        roulette=dict(**current,ticketPrice=source['roulette']['ticketPrice'],dailyBuyRemaining=source['roulette']['dailyBuyLimit']-today['bought'],
            canLogin=opened and 1<=level<=99 and not today['login'],loginClaimed=bool(today['login']),rules=source['roulette']['rules'],prizes=prizes,history=history,leaders=leaders,eggs=eggs),
        cloud=cloud_purchase.snapshot(db,ident,stamp,allowed),tools=native_event_tools.snapshot(db,ident,state,stamp,allowed),rank=roulette_rank.snapshot(db,ident,stamp,allowed),welfare=__import__('source_welfare').snapshot(db,ident,stamp,allowed),pvpDrop=__import__('pvp_drop_events').snapshot(db,ident,stamp,allowed))


def status(username):
    import cloud_purchase
    ident=characters.for_username(username)
    with storage.for_profile(ident),storage.connection(write=True) as db:
        stamp=now();changed=cloud_purchase.maintain(db,stamp,create=True)
        state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0])
        result=_status(db,ident,state,stamp,available(db))
    for target in changed:offline_mail.notify(target)
    return result


def intent(payload):
    if not isinstance(payload,dict):raise RewardError('intent_invalid','Thao tác sự kiện không hợp lệ.')
    action=payload.get('action');extra={'roulette_login':set(),'roulette_buy':{'count'},'roulette_spin':{'count'},'event_egg':{'itemId'},'tool_spin':{'itemId','count'},'tool_vip_spin':{'itemId','count'},'welfare_claim':{'eventId','rewardId'},'cloud_buy':{'count','boxId','roundId'}}
    if (not isinstance(action,str) or action not in extra or set(payload)!={'action','operationId','campaignId'}|extra[action]
        or not isinstance(payload.get('operationId'),str) or not events.ID.fullmatch(payload['operationId'])
        or not isinstance(payload.get('campaignId'),str) or not events.ID.fullmatch(payload['campaignId'])):
        raise RewardError('intent_invalid','Thao tác sự kiện không hợp lệ.')
    for key in extra[action]:
        if type(payload[key]) is not int or not 1<=payload[key]<=0x7fffffff:raise RewardError('intent_invalid','Số lượng hoặc mã sự kiện không hợp lệ.')
    if 'count' in payload and not (payload['count'] in (1,10) if action in ('roulette_spin','tool_spin','tool_vip_spin') else payload['count']<=20):raise RewardError('intent_invalid','Số lượt không hợp lệ.')
    return {k:v for k,v in payload.items() if k!='operationId'}


def perform(username,payload):
    import cloud_purchase
    value_intent=intent(payload);op=payload['operationId'];changed=set();awards=[];extra={}
    with storage.connection(write=True) as db:
        ident=characters.for_username(username,db)
        with storage.for_profile(ident):
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0]);stamp=now();source=catalog();allowed=available(db)
            old=db.execute('SELECT intent,result FROM bb_event_receipts WHERE profile_id=? AND operation_id=?',(ident,op)).fetchone()
            if old:
                if json.loads(old['intent'])!=value_intent:raise RewardError('operation_conflict','Mã giao dịch đã dùng cho thao tác khác.')
                receipt=json.loads(old['result']);packets=normal_shop._snapshot_packets(db,state)
            else:
                if value_intent['campaignId']!=source['campaignId']:raise RewardError('campaign_changed','Kỳ đã đổi; mở lại bảng sự kiện.')
                if not active(stamp) and value_intent['action'] not in ('tool_spin','tool_vip_spin','welfare_claim'):raise RewardError('campaign_closed','Ngoài thời gian của kỳ thử nghiệm.')
                if not finance_fund._lobby(state):raise RewardError('event_phase','Về sảnh để dùng sự kiện.')
                action=value_intent['action'];daily_row=daily(db,ident,stamp);count=value_intent.get('count',1);rows=[];paid=None
                if action=='cloud_buy':
                    value,extra,targets=cloud_purchase.buy(db,ident,dict(value_intent,operationId=op),stamp,allowed)
                    changed.update(targets);rows=events._rewards(value['rewards']);packets=mail_rewards.commit_plan(db,state,value)
                    paid=dict(currency='cash',quantity=extra['cost'])
                else:
                    db.execute('INSERT OR IGNORE INTO bb_r14_bank VALUES(?,?,0,0)',(ident,source['campaignId']))
                    if action=='roulette_login':
                        level=character_progress.snapshot(db,state)['level']
                        if not 1<=level<=99 or daily_row['login']:raise RewardError('login_unavailable','Vé đăng nhập đã nhận hôm nay hoặc không đủ điều kiện cấp 1–99.')
                        db.execute('INSERT INTO bb_r14_daily VALUES(?,?,?,1,0) ON CONFLICT(profile_id,campaign,day) DO UPDATE SET login=1',(ident,source['campaignId'],day_key(stamp)))
                        db.execute('UPDATE bb_r14_bank SET tickets=tickets+1 WHERE profile_id=? AND campaign=?',(ident,source['campaignId']))
                        packets=[];extra=dict(ticketsAdded=1,message='Đã nhận 1 vé của kỳ thử nghiệm.')
                    elif action=='roulette_buy':
                        if daily_row['bought']+count>source['roulette']['dailyBuyLimit']:raise RewardError('daily_limit','Đã vượt giới hạn mua vé trong ngày.')
                        wallet=cosmetic_shop.snapshot(db);cost=count*source['roulette']['ticketPrice']
                        if len(wallet['currency'])!=6 or any(type(v) is not int or not 0<=v<=0x7fffffff for v in wallet['currency']) or wallet['currency'][0]<cost:raise RewardError('cash_missing','Không đủ Xu Vàng hoặc ví chưa hợp lệ; chưa trừ gì.')
                        wallet['currency'][0]-=cost;cosmetic_shop._set(db,cosmetic_shop.PROFILE,wallet)
                        db.execute('INSERT INTO bb_r14_daily VALUES(?,?,?,0,?) ON CONFLICT(profile_id,campaign,day) DO UPDATE SET bought=bought+excluded.bought',(ident,source['campaignId'],day_key(stamp),count))
                        db.execute('UPDATE bb_r14_bank SET tickets=tickets+? WHERE profile_id=? AND campaign=?',(count,ident,source['campaignId']))
                        paid=dict(currency='cash',quantity=cost);extra=dict(ticketsAdded=count,message='Đã mua vé của kỳ thử nghiệm.');packets=normal_shop._snapshot_packets(db,state)
                    else:
                        if action=='roulette_spin':value,awards=spin(db,ident,count,allowed,stamp=stamp)
                        elif action=='welfare_claim':
                            import source_welfare
                            value=source_welfare.claim(db,ident,value_intent['eventId'],value_intent['rewardId'],stamp,allowed)
                        elif action in ('tool_spin','tool_vip_spin'):
                            import native_event_tools
                            value,awards=native_event_tools.use(db,ident,state,value_intent['itemId'],count,stamp,allowed,vip=action=='tool_vip_spin')
                        else:value=open_egg(db,value_intent['itemId'],allowed)
                        rows=events._rewards(value['rewards']);packets=mail_rewards.commit_plan(db,state,value)
                receipt=dict(operationId=op,profileId=ident,intent=value_intent,rewards=public_rewards(rows,allowed),awards=awards,paid=paid,createdAt=stamp,**extra)
                db.execute('INSERT INTO bb_event_receipts VALUES(?,?,?,?,?)',(ident,op,events._json(value_intent),events._json(receipt),stamp))
            changed.update(cloud_purchase.maintain(db,stamp,create=True))
            result=_status(db,ident,state,stamp,allowed)
    social_quests.enqueue_packets(ident,packets)
    for target in changed:offline_mail.notify(target)
    return dict(success=True,receipt=receipt,status=result)
