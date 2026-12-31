"""M832: monthly sign-in, bonfire, rotating stock, source conversions.
M868: bonfire milestones use a lifetime personal wood score (spec section 6).

The authenticated account owns one atomic transaction and idempotent receipt.
All price/progress/stock/reward decisions are server-owned. Presentation comes
from the published Netzone client; private rotation odds are not inferred.
"""
from collections import Counter
from datetime import datetime, timezone, timedelta
from functools import lru_cache
import calendar
import json
from pathlib import Path
import secrets
import time

import characters
import character_progress
import cosmetic_shop
import inventory
import mail_rewards
import netzone_events as events
import normal_shop
import social_quests
import storage
from mail_rewards import RewardError

WOOD, SHARD = 3205525, 3205526
SIGNIN_PACKS = frozenset((*range(2000601, 2000608), 2000650, 2000651, 2000652))
# TankLib: sixcube.protocol.BulkDataEnum.COIN_TYPE, not display order.
NATIVE_COINS = {1: 'cash', 2: 'golden', 3: 'gift'}


@lru_cache(maxsize=1)
def catalog():
    return json.loads(Path(__file__).with_name('netzone_meta_catalog.json').read_text(encoding='utf-8'))


def initialize():
    events.initialize()
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_month_signin(profile_id INTEGER NOT NULL,month_key TEXT NOT NULL,day INTEGER NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(profile_id,month_key,day))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_signin_stages(profile_id INTEGER NOT NULL,month_key TEXT NOT NULL,target INTEGER NOT NULL,PRIMARY KEY(profile_id,month_key,target))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_bonfire_days(day_key TEXT PRIMARY KEY,total INTEGER NOT NULL DEFAULT 0 CHECK(total>=0))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_bonfire_players(profile_id INTEGER NOT NULL,day_key TEXT NOT NULL,feeds INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(profile_id,day_key))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_bonfire_claims(profile_id INTEGER NOT NULL,day_key TEXT NOT NULL,quest_id INTEGER NOT NULL,PRIMARY KEY(profile_id,day_key,quest_id))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_mystery_periods(period INTEGER PRIMARY KEY,offers TEXT NOT NULL)')
        db.execute('CREATE TABLE IF NOT EXISTS bb_mystery_purchases(profile_id INTEGER NOT NULL,period INTEGER NOT NULL,slot INTEGER NOT NULL,PRIMARY KEY(profile_id,period,slot))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_meta_daily_claims(profile_id INTEGER NOT NULL,day_key TEXT NOT NULL,kind TEXT NOT NULL,PRIMARY KEY(profile_id,day_key,kind))')
        # M868: lifetime personal score and one-time milestone claims per account.
        db.execute('CREATE TABLE IF NOT EXISTS bb_bonfire_scores(profile_id INTEGER PRIMARY KEY,score INTEGER NOT NULL DEFAULT 0 CHECK(score>=0))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_bonfire_milestones(profile_id INTEGER NOT NULL,milestone INTEGER NOT NULL,PRIMARY KEY(profile_id,milestone))')
        # Every recorded feed counted for its player, so the score starts there.
        db.execute('INSERT INTO bb_bonfire_scores(profile_id,score) SELECT profile_id,SUM(feeds) FROM bb_bonfire_players WHERE true GROUP BY profile_id ON CONFLICT(profile_id) DO NOTHING')
        # Preserve already collected legacy daily claims; never grant again.
        if db.execute("SELECT 1 FROM sqlite_master WHERE name='bb_checkin_days'").fetchone():
            db.execute("INSERT OR IGNORE INTO bb_month_signin SELECT profile_id,substr(day_key,1,7),CAST(substr(day_key,9,2) AS INTEGER),claimed_at FROM bb_checkin_days WHERE day_key GLOB '????-??-??'")


def _today():
    return datetime.now(events.VN)


def _reward(kind, ident, count):
    return dict(kind=kind,id=ident,quantity=count)


def _display(rows, available):
    return [events._public_reward(row,available) for row in events._rewards(rows)]


def _item_reward(ident, count):
    row = catalog()['items'].get(str(ident), {})
    if row.get('nType') == 46:
        if count != 1:
            raise RewardError('unique_quantity', 'Chỉ đổi một Tank vĩnh viễn mỗi giao dịch.')
        return _reward('tank',int(row['iReuseA']),1)
    return _reward('item',ident,count)


def _fixed_rewards(ident):
    # Only reviewed fixed bonfire/sign-in packs are consumed here. Preview
    # pools and unrelated native presents never become grantable implicitly.
    if ident not in SIGNIN_PACKS | {q['nItemId1'] for q in catalog()['bonfireQuests']}:
        raise RewardError('pack_unsupported','Gói quà này chưa có consumer được hỗ trợ.')
    rewards = []
    for row in catalog()['presents'][str(ident)]:
        if row['nGiveType'] == 1:
            rewards.append(_item_reward(row['nReuseA'],row['iCount']))
        elif row['nGiveType'] == 2 and row['nReuseA'] in NATIVE_COINS:
            rewards.append(_reward('currency',NATIVE_COINS[row['nReuseA']],row['iCount']))
        else:
            raise RewardError('pack_unsupported','Gói quà có loại thưởng chưa được xác nhận.')
    return events._rewards(rewards)


def _signin_template(month, kind, condition):
    # SignInData.getTemplet(month, type, condition): exact source key. Never
    # derive rewards from weekday/modulo, the browser date, or another event.
    matches = [row for row in catalog()['signInTemplates']
               if row['nMonth'] == month and row.get('nType', 0) == kind
               and row['nCond'] == condition]
    if not matches:
        return None  # E.g. February 29 is absent in this 401-row source version.
    if len(matches) != 1 or matches[0]['nItemId1'] not in SIGNIN_PACKS:
        raise RewardError('signin_source_missing', 'Thiếu cấu hình quà điểm danh gốc cho ngày này.')
    return matches[0]


def _signin_gift(month, kind, condition, available):
    row = _signin_template(month, kind, condition)
    if row is None:
        return dict(itemId=0, rewards=[], contents=[], randomEggs=0, available=False)
    ident = row['nItemId1']
    return dict(itemId=ident, rewards=_display([_item_reward(ident, 1)], available),
                contents=_display(_fixed_rewards(ident), available), randomEggs=0, available=True)


def _signin_vip_gift(db, ident, state, available, now):
    """Read-only native VIP-gift preview, separate from the monthly reward.

    Dark SigninAwardFrame previews the active tier's nVipGift and falls back
    to VIP1 artwork for non-VIP characters. This never makes a VIP present
    consumable: _fixed_rewards retains its explicit sign-in/bonfire allowlist.
    """
    from character_info import public_vip_fields
    vip = public_vip_fields(db, state, ident)
    tiers = catalog()['vipPrivileges']
    active = [row for row in tiers if vip['char_vip_time'] > now
              and vip['char_vippoint'] >= row['nPoint']]
    current = active[-1] if active else None
    tier = current or tiers[0]
    item_id = int(tier['nVipGift'])
    contents = []
    for row in catalog()['presents'].get(str(item_id), []):
        if row['nGiveType'] == 1:
            contents.append(_item_reward(row['nReuseA'], row['iCount']))
        elif row['nGiveType'] == 2 and row['nReuseA'] in NATIVE_COINS:
            contents.append(_reward('currency', NATIVE_COINS[row['nReuseA']], row['iCount']))
    return dict(level=current['nId'] if current else 0,
                previewLevel=tier['nId'], previewOnly=current is None,
                itemId=item_id, contents=_display(contents, available))


def _month(db,ident,today):
    key=today.strftime('%Y-%m')
    signed={r[0] for r in db.execute('SELECT day FROM bb_month_signin WHERE profile_id=? AND month_key=?',(ident,key))}
    stages={r[0] for r in db.execute('SELECT target FROM bb_signin_stages WHERE profile_id=? AND month_key=?',(ident,key))}
    return key,signed,stages


def _bonfire(db,ident,day):
    total=db.execute('SELECT total FROM bb_bonfire_days WHERE day_key=?',(day,)).fetchone()
    player=db.execute('SELECT feeds FROM bb_bonfire_players WHERE profile_id=? AND day_key=?',(ident,day)).fetchone()
    claimed={r[0] for r in db.execute('SELECT quest_id FROM bb_bonfire_claims WHERE profile_id=? AND day_key=?',(ident,day))}
    return int(total[0]) if total else 0,int(player[0]) if player else 0,claimed


def _bonfire_score(db,ident):
    """M868: lifetime personal wood score and the milestone ids already claimed."""
    row=db.execute('SELECT score FROM bb_bonfire_scores WHERE profile_id=?',(ident,)).fetchone()
    return int(row[0]) if row else 0,{r[0] for r in db.execute('SELECT milestone FROM bb_bonfire_milestones WHERE profile_id=?',(ident,))}


def _mystery(db, now):
    config=catalog()['mystery'];period=now//config['periodSeconds']
    stored=db.execute('SELECT offers FROM bb_mystery_periods WHERE period=?',(period,)).fetchone()
    if stored:
        return period,json.loads(stored[0])
    # Source-priced observed bundles. Rotations are stable once persisted,
    # shared by all accounts and not influenced by who opens the panel first.
    pools=[dict(item=int(i),count=5,kind='egg') for i in catalog()['eggInfo']]
    pools += [dict(item=r['fragmentId'],count=10,kind='fragment') for r in catalog()['eggInfo'].values()]
    pools += [dict(item=i,count=100,kind='material') for i in (3000001,3000051,3000052,3000053,3000054,3000006)]
    pools += [dict(item=i,count=10,kind='material') for i in (3000261,3001017)]
    chosen=secrets.SystemRandom().sample(pools,config['slots'])
    offers=[dict(row,price=config['price'],stock=config['stock']) for row in chosen]
    db.execute('INSERT INTO bb_mystery_periods VALUES(?,?)',(period,events._json(offers)))
    return period,offers


def _recipe_rewards(recipe):
    return [_item_reward(recipe['nNewItemId'],recipe['nNewItemCount'])]


def _conversion_plan(db,recipe,quantity,available):
    rewards=[dict(r,quantity=r['quantity']*quantity) for r in _recipe_rewards(recipe)]
    value=events._plan(db,rewards,available,_recipe_costs(recipe,quantity),_recipe_payment(recipe,quantity))
    card=catalog()['items'][str(recipe['nNewItemId'])]
    if card['nType']==46:
        from tank_skins import base_external
        from storage_import import tank_instance_payload
        level=max(1,int(card.get('iReuseB') or 1))
        if not 1<=level<=11:raise RewardError('card_level','Cấp trong thẻ Tank chưa được hỗ trợ.')
        for _,tank in value['new_tanks']:
            tank['level']=level;tank['external_id']=base_external(tank,db);tank_instance_payload(tank)
    return value


def _recipe_costs(recipe, quantity):
    return [(recipe['nItemId'+str(n)],recipe['iCount'+str(n)]*quantity) for n in range(1,6)
            if recipe.get('nItemId'+str(n),0)>0 and recipe.get('iCount'+str(n),0)>0]


def _recipe_payment(recipe, quantity):
    price=int(recipe.get('iPrice') or 0)*quantity;kind=int(recipe.get('nCoinType') or 0)
    if not price:
        return None
    if kind not in (1,2,3) or price>events.MAX_INT:
        raise RewardError('recipe_invalid','Giá đổi chưa được hỗ trợ.')
    return kind-1,price


def _status(db,ident,state,available):
    today=_today();day=today.strftime('%Y-%m-%d');now=int(time.time());source=catalog();bags=inventory.load(db)
    level=character_progress.snapshot(db,state)['level']
    month,signed,stages=_month(db,ident,today)
    total,feeds,claimed=_bonfire(db,ident,day)
    score,done=_bonfire_score(db,ident)
    period,offers=_mystery(db,now)
    bought={r[0] for r in db.execute('SELECT slot FROM bb_mystery_purchases WHERE profile_id=? AND period=?',(ident,period))}
    sales={r[0]:r[1] for r in db.execute('SELECT slot,count(*) FROM bb_mystery_purchases WHERE period=? GROUP BY slot',(period,))}
    slots=[dict(row,slot=i,bought=i in bought,left=max(0,row['stock']-sales.get(i,0)),name=available['item:'+str(row['item'])]['name']) for i,row in enumerate(offers)]
    recipes=[]
    for recipe in source['conversions']:
        rewards=_recipe_rewards(recipe)
        supported=all(r['kind']+':'+str(r['id']) in available for r in rewards)
        costs=_recipe_costs(recipe,1);maximum=min([events._count(bags,i)//q for i,q in costs]+[99])
        payment=_recipe_payment(recipe,1)
        if payment:maximum=min(maximum,cosmetic_shop.snapshot(db)['currency'][payment[0]]//payment[1])
        owned=False
        if rewards[0]['kind']=='tank':
            owned=bool(db.execute("SELECT 1 FROM garage WHERE profile_id=? AND tank_id=? AND COALESCE(json_extract(data,'$.cont_type'),0)=0",(ident,rewards[0]['id'])).fetchone())
            maximum=0 if owned else min(maximum,1)
        output=catalog()['items'][str(recipe['nNewItemId'])]
        recipes.append(dict(id=recipe['nId'],type=recipe['nType'],supported=supported,alreadyOwned=owned,tankLevel=max(1,int(output.get('iReuseB') or 1)) if output['nType']==46 else None,
            rewards=_display(rewards,available) if supported else [],
            costs=[dict(itemId=i,quantity=q,owned=events._count(bags,i),name=available.get('item:'+str(i),{}).get('name',str(i))) for i,q in costs],
            payment=dict(index=payment[0],amount=payment[1]) if payment else None,maxQuantity=maximum))
    days=calendar.monthrange(today.year,today.month)[1]
    calendar_gifts=[dict(day=n, **_signin_gift(today.month,0,n,available)) for n in range(1,days+1)]
    daily=calendar_gifts[today.day-1]
    return dict(success=True,profileId=ident,serverNow=now,dayKey=day,currency=cosmetic_shop.snapshot(db)['currency'][:3],
        signin=dict(year=today.year,month=today.month,day=today.day,daysInMonth=days,calendar=calendar_gifts,
            signed=sorted(signed),count=len(signed),stages=sorted(stages),canSignIn=daily['available'] and today.day not in signed,dailyRewards=daily['rewards'],dailyContents=daily['contents'],
            randomEggs=0,vipGift=_signin_vip_gift(db,ident,state,available,now),
            stageRewards={str(n):_signin_gift(today.month,1,n,available) for n in source['signIn']['stageTargets']}),
        bonfire=dict(total=total,feeds=feeds,score=score,wood=events._count(bags,WOOD),shards=events._count(bags,SHARD),
            stages=[dict(id=q['nQuestId'],need=q['nCheckCount'],itemId=q['nItemId1'],claimed=q['nQuestId'] in done,active=events._growth_active(q,level,now),rewards=_display(_fixed_rewards(q['nItemId1']),available)) for q in source['bonfireMilestones']],
            eggs=[dict(itemId=i,name=available['item:'+str(i)]['name']) for i in source['bonfireEggs']],
            questClaimed=bool(db.execute('SELECT 1 FROM bb_meta_daily_claims WHERE profile_id=? AND day_key=? AND kind=?',(ident,day,'wood_quest')).fetchone()),
            rankedCompleted=len(events.ranked_results(db,ident,day))),
        mystery=dict(period=period,next=(period+1)*source['mystery']['periodSeconds'],now=now,slots=slots),
        conversions=recipes,fixedPacks=[dict(itemId=i,group='signin' if i in SIGNIN_PACKS else 'bonfire',count=events._count(bags,i),rewards=_display(_fixed_rewards(i),available))
            for i in sorted(SIGNIN_PACKS | {q['nItemId1'] for q in source['bonfireQuests']})
        ],
        vipRules='Thưởng VIP theo 15 cấp, mốc điểm VIP từ 10 đến 10.000.000. Mỗi cấp đạt được cộng thêm Xu/Bạc/EXP, vật liệu phụ bản, thể lực, lượt hồi sinh, càn quét và nhận 1 quà VIP theo bảng. VIP hết hạn hiển thị cấp 0; hiệu lực phụ thuộc thời hạn VIP của nhân vật. Vòng Quay VIP cần VIP từ cấp 3 còn hạn, mỗi lượt dùng 10 Quả cầu, giữ nguyên 10 ô và trọng số nguồn, chỉ nhận một ô ngoài; không cộng điểm BXH loại 14. Chưa xác minh từ nguồn: cách tích điểm VIP; điều kiện mở khóa Khiên Chiến và Vòng Quay VIP (bảng cấp chưa có dữ liệu); gói VIP mua bằng tiền mặt của site gốc không áp dụng tại đây.')


def status(username):
    with storage.connection(write=True) as db:
        ident=characters.for_username(username,db)
        with storage.for_profile(ident):
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0])
            return _status(db,ident,state,events._available(db))


def _intent(payload):
    if not isinstance(payload,dict) or not isinstance(payload.get('operationId'),str) or not events.ID.fullmatch(payload['operationId']):
        raise RewardError('operation_invalid','Mã giao dịch không hợp lệ.')
    action=payload.get('action');fields={'signin':set(),'signin_stage':{'target'},'bonfire_convert':{'recipeId'},'bonfire_feed':set(),'bonfire_claim':{'questId'},'mystery_buy':{'period','slot'},'convert':{'recipeId','quantity'},'open_pack':{'itemId'},'wood_quest':set()}
    if not isinstance(action,str) or action not in fields or set(payload)!=fields[action]|{'action','operationId'}:
        raise RewardError('intent_invalid','Nội dung giao dịch không hợp lệ.')
    value={k:v for k,v in payload.items() if k!='operationId'}
    for key in fields[action]:
        if type(value[key]) is not int or value[key]<0 or value[key]>events.MAX_INT:
            raise RewardError('quantity_invalid','Mã hoặc số lượng không hợp lệ.')
    if action=='convert' and not 1<=value['quantity']<=99:
        raise RewardError('quantity_invalid','Chỉ đổi 1–99 lần mỗi giao dịch.')
    return value


def perform(username,payload):
    intent=_intent(payload);operation=payload['operationId'];packets=[]
    with storage.connection(write=True) as db:
        ident=characters.for_username(username,db)
        with storage.for_profile(ident):
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0]);available=events._available(db)
            old=db.execute('SELECT intent,result FROM bb_event_receipts WHERE profile_id=? AND operation_id=?',(ident,operation)).fetchone()
            if old:
                if json.loads(old['intent'])!=intent:raise RewardError('operation_conflict','Mã giao dịch đã dùng cho nội dung khác.')
                receipt=json.loads(old['result']);packets=normal_shop._snapshot_packets(db,state)
            else:
                if any(state.get(k) for k in ('battle','tank_selection','room','multiplayer_room_id','started_room')):raise RewardError('event_phase','Về sảnh để dùng sự kiện.')
                today=_today();day=today.strftime('%Y-%m-%d');source=catalog();action=intent['action']
                if action in ('signin','signin_stage'):
                    month,signed,stages=_month(db,ident,today)
                    if action=='signin':
                        if today.day in signed:raise RewardError('already_claimed','Bạn đã điểm danh hôm nay.')
                        row=_signin_template(today.month,0,today.day)
                        if row is None:raise RewardError('signin_source_missing','Bảng gốc chưa cấu hình quà cho ngày này.')
                        value=events._plan(db,[_item_reward(row['nItemId1'],1)],available)
                        db.execute('INSERT INTO bb_month_signin VALUES(?,?,?,?)',(ident,month,today.day,int(time.time())))
                    else:
                        target=intent['target'];next_target=next((n for n in source['signIn']['stageTargets'] if n not in stages),None)
                        if target!=next_target or len(signed)<target:raise RewardError('stage_unavailable','Mốc điểm danh chưa đủ ngày hoặc đã nhận. Nhận lần lượt 5, 12, 21 ngày.')
                        row=_signin_template(today.month,1,target)
                        if row is None:raise RewardError('signin_source_missing','Bảng gốc chưa cấu hình quà cho mốc này.')
                        value=events._plan(db,[_item_reward(row['nItemId1'],1)],available)
                        db.execute('INSERT INTO bb_signin_stages VALUES(?,?,?)',(ident,month,target))
                elif action in ('bonfire_convert','convert'):
                    recipe=next((r for r in source['conversions'] if r['nId']==intent['recipeId']),None)
                    if not recipe or action=='bonfire_convert' and recipe['nType']!=28:raise RewardError('recipe_unknown','Công thức không tồn tại.')
                    value=_conversion_plan(db,recipe,intent.get('quantity',1),available)
                elif action=='bonfire_feed':
                    bags=inventory.load(db)
                    if events._count(bags,WOOD)<1:raise RewardError('wood_missing','Chưa có Củi. Đổi Mảnh Củi trước khi tiếp lửa.')
                    for egg in source['bonfireEggs']:events._plan(db,[_item_reward(egg,1)],available,[(WOOD,1)])
                    egg=source['bonfireEggs'][secrets.randbelow(len(source['bonfireEggs']))]
                    value=events._plan(db,[_item_reward(egg,1)],available,[(WOOD,1)])
                    db.execute('INSERT INTO bb_bonfire_days VALUES(?,1) ON CONFLICT(day_key) DO UPDATE SET total=total+1',(day,))
                    db.execute('INSERT INTO bb_bonfire_players VALUES(?,?,1) ON CONFLICT(profile_id,day_key) DO UPDATE SET feeds=feeds+1',(ident,day))
                    db.execute('INSERT INTO bb_bonfire_scores VALUES(?,1) ON CONFLICT(profile_id) DO UPDATE SET score=score+1',(ident,))
                elif action=='bonfire_claim':
                    score,done=_bonfire_score(db,ident);q=next((q for q in source['bonfireMilestones'] if q['nQuestId']==intent['questId']),None)
                    if not q or q['nQuestId'] in done or score<q['nCheckCount']:raise RewardError('stage_unavailable','Mốc Điểm Củi chưa đủ hoặc đã nhận.')
                    if not events._growth_active(q,character_progress.snapshot(db,state)['level'],time.time()):
                        raise RewardError('stage_unavailable','Mốc Điểm Củi chưa mở, đã hết hạn hoặc ngoài cấp nhận.')
                    value=events._plan(db,[_item_reward(q['nItemId1'],q['nItemCount1'])],available)
                    db.execute('INSERT INTO bb_bonfire_milestones VALUES(?,?)',(ident,q['nQuestId']))
                elif action=='mystery_buy':
                    period,offers=_mystery(db,int(time.time()));slot=intent['slot']
                    if intent['period']!=period or not 0<=slot<len(offers):raise RewardError('period_changed','Cửa hàng đã sang kỳ mới. Làm mới rồi chọn lại.')
                    if db.execute('SELECT 1 FROM bb_mystery_purchases WHERE profile_id=? AND period=? AND slot=?',(ident,period,slot)).fetchone():raise RewardError('already_bought','Bạn đã mua ô này trong kỳ hiện tại.')
                    row=offers[slot];sales=db.execute('SELECT count(*) FROM bb_mystery_purchases WHERE period=? AND slot=?',(period,slot)).fetchone()[0]
                    if sales>=row['stock']:raise RewardError('sold_out','Ô hàng đã hết lượt mua của kỳ này.')
                    value=events._plan(db,[_item_reward(row['item'],row['count'])],available,payment=(0,row['price']))
                    db.execute('INSERT INTO bb_mystery_purchases VALUES(?,?,?)',(ident,period,slot))
                elif action=='open_pack':
                    value=events._plan(db,_fixed_rewards(intent['itemId']),available,[(intent['itemId'],1)])
                elif action=='wood_quest':
                    matches=len(events.ranked_results(db,ident,day))
                    if matches<10:raise RewardError('quest_incomplete','Cần hoàn tất 10 trận xếp hạng hôm nay để nhận 10 Mảnh Củi.')
                    if db.execute('SELECT 1 FROM bb_meta_daily_claims WHERE profile_id=? AND day_key=? AND kind=?',(ident,day,'wood_quest')).fetchone():raise RewardError('already_claimed','Bạn đã nhận Mảnh Củi hôm nay.')
                    value=events._plan(db,[_item_reward(SHARD,10)],available)
                    db.execute('INSERT INTO bb_meta_daily_claims VALUES(?,?,?)',(ident,day,'wood_quest'))
                packets=mail_rewards.commit_plan(db,state,value)
                receipt=dict(operationId=operation,profileId=ident,intent=intent,rewards=_display(value['rewards'],available),createdAt=int(time.time()))
                db.execute('INSERT INTO bb_event_receipts VALUES(?,?,?,?,?)',(ident,operation,events._json(intent),events._json(receipt),int(time.time())))
            snapshot=_status(db,ident,state,available)
    social_quests.enqueue_packets(ident,packets)
    return dict(success=True,receipt=receipt,status=snapshot)
