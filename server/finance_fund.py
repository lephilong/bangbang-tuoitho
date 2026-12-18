"""Playable source-based finance fund with explicitly configured local campaign.

Original client facts establish price, level, seven rewards and calendar-day
eligibility. Campaign dates and payment currency are disclosed local policy.
Purchases snapshot the promised rewards; all debits/claims have durable receipts.
"""
from datetime import datetime
from functools import lru_cache
import json
from pathlib import Path
import time

import character_progress
import characters
import cosmetic_shop
import mail_rewards
from mail_rewards import RewardError
import netzone_events as events
import normal_shop
import social_quests
import storage


@lru_cache(maxsize=1)
def catalog():
    value=json.loads(Path(__file__).with_name('finance_fund_catalog.json').read_text(encoding='utf-8'))
    assert value['payment']=='cash' and type(value['price']) is int and value['price']==100
    assert value['minimumLevel']==16 and value['dailyGift']==[20,10,10,10,10,10,10]
    assert events.ID.fullmatch(value['campaignId'])
    for field in ('purchaseStart','purchaseEnd','rewardEnd'):
        date=datetime.fromisoformat(value[field]);assert date.tzinfo is not None
        value[field+'At']=int(date.timestamp())
    assert value['purchaseStartAt']<value['purchaseEndAt']
    assert value['rewardEndAt']>=value['purchaseEndAt']+7*86400
    return value


def initialize():
    catalog();events.initialize()
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_finance_purchases(profile_id INTEGER NOT NULL,campaign_id TEXT NOT NULL,bought_at INTEGER NOT NULL,terms TEXT NOT NULL,PRIMARY KEY(profile_id,campaign_id))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_finance_claims(profile_id INTEGER NOT NULL,campaign_id TEXT NOT NULL,reward_day INTEGER NOT NULL CHECK(reward_day BETWEEN 1 AND 7),claimed_at INTEGER NOT NULL,PRIMARY KEY(profile_id,campaign_id,reward_day))')


def _now():return int(time.time())


def _lobby(state):
    return not any(state.get(k) for k in ('battle','tank_selection','room','multiplayer_room_id','started_room'))


def _status(db,ident,state,now):
    source=catalog();campaign=source['campaignId']
    row=db.execute('SELECT bought_at,terms FROM bb_finance_purchases WHERE profile_id=? AND campaign_id=?',(ident,campaign)).fetchone()
    terms=json.loads(row['terms']) if row else source
    bought_at=row['bought_at'] if row else None
    today=datetime.fromtimestamp(now,events.VN).date()
    elapsed=(today-datetime.fromtimestamp(bought_at,events.VN).date()).days+1 if row else 0
    claims={r[0] for r in db.execute('SELECT reward_day FROM bb_finance_claims WHERE profile_id=? AND campaign_id=?',(ident,campaign))}
    level=character_progress.snapshot(db,state)['level']
    period=source['purchaseStartAt']<=now<source['purchaseEndAt']
    reward_open=bought_at is not None and bought_at<=now<terms['rewardEndAt']
    lobby=_lobby(state)
    days=[dict(day=i+1,quantity=amount,claimed=i+1 in claims,
               due=bool(row and elapsed>=i+1),ready=bool(reward_open and elapsed>=i+1 and i+1 not in claims and lobby))
          for i,amount in enumerate(terms['dailyGift'])]
    currency=cosmetic_shop.snapshot(db)['currency'][:3]
    if row:reason='Đã mua quỹ trong kỳ này.'
    elif not lobby:reason='Về sảnh để mua quỹ.'
    elif not period:reason='Ngoài thời gian mở mua quỹ.'
    elif level<source['minimumLevel']:reason='Cần đạt cấp 16 để mua quỹ.'
    elif currency[0]<source['price']:reason='Cần đủ 100 Xu Vàng để mua quỹ.'
    else:reason='Có thể mua quỹ.'
    return dict(success=True,profileId=ident,serverNow=now,dayKey=today.isoformat(),campaignId=campaign,
        title='Quỹ đầu tư · Kỳ thử nghiệm',price=source['price'],payment=source['payment'],minimumLevel=source['minimumLevel'],
        purchaseStart=source['purchaseStartAt'],purchaseEnd=source['purchaseEndAt'],rewardEnd=terms['rewardEndAt'],
        localRules=terms['localRules'],source=source['source'],currency=currency,level=level,boughtAt=bought_at,
        canBuy=not row and lobby and period and level>=source['minimumLevel'] and currency[0]>=source['price'],
        reason=reason,days=days,totalGift=sum(terms['dailyGift']),claimedGift=sum(r['quantity'] for r in days if r['claimed']))


def status(username):
    ident=characters.for_username(username)
    with storage.for_profile(ident),storage.connection() as db:
        state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0])
        return _status(db,ident,state,_now())


def _intent(payload):
    if not isinstance(payload,dict):raise RewardError('intent_invalid','Thao tác quỹ không hợp lệ.')
    action=payload.get('action');fields={'action','operationId','campaignId'}|({'day'} if action=='fund_claim' else set())
    if (action not in ('fund_buy','fund_claim') or set(payload)!=fields
        or not isinstance(payload.get('operationId'),str) or not events.ID.fullmatch(payload['operationId'])
        or not isinstance(payload.get('campaignId'),str) or not events.ID.fullmatch(payload['campaignId'])
        or action=='fund_claim' and (type(payload.get('day')) is not int or not 1<=payload['day']<=7)):
        raise RewardError('intent_invalid','Thao tác quỹ không hợp lệ.')
    return {k:v for k,v in payload.items() if k!='operationId'}


def perform(username,payload):
    intent=_intent(payload);operation=payload['operationId'];packets=[]
    with storage.connection(write=True) as db:
        ident=characters.for_username(username,db)
        with storage.for_profile(ident):
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0])
            old=db.execute('SELECT intent,result FROM bb_event_receipts WHERE profile_id=? AND operation_id=?',(ident,operation)).fetchone()
            now=_now()
            if old:
                if json.loads(old['intent'])!=intent:raise RewardError('operation_conflict','Mã giao dịch đã được dùng cho thao tác khác.')
                receipt=json.loads(old['result']);packets=normal_shop._snapshot_packets(db,state)
            else:
                source=catalog()
                if intent['campaignId']!=source['campaignId']:raise RewardError('fund_campaign','Kỳ quỹ đã thay đổi. Hãy tải lại bảng quỹ.')
                if not _lobby(state):raise RewardError('fund_phase','Về sảnh để mua quỹ hoặc nhận quà.')
                snapshot=_status(db,ident,state,now);available=events._available(db)
                if intent['action']=='fund_buy':
                    if not snapshot['canBuy']:raise RewardError('fund_unavailable',snapshot['reason'])
                    wallet=cosmetic_shop.snapshot(db)
                    if (len(wallet.get('currency',[]))!=6 or any(type(v) is not int or not 0<=v<=0x7fffffff for v in wallet['currency'])
                            or wallet['currency'][0]<source['price']):
                        raise RewardError('fund_wallet','Ví tiền chưa hợp lệ hoặc không đủ Xu Vàng.')
                    wallet['currency'][0]-=source['price'];cosmetic_shop._set(db,cosmetic_shop.PROFILE,wallet)
                    terms={k:source[k] for k in ('dailyGift','price','payment','rewardEndAt','localRules')}
                    db.execute('INSERT INTO bb_finance_purchases VALUES(?,?,?,?)',(ident,source['campaignId'],now,events._json(terms)))
                    rewards=[]
                    packets=normal_shop._snapshot_packets(db,state)
                else:
                    day=intent['day'];reward=snapshot['days'][day-1]
                    if not reward['ready']:raise RewardError('fund_reward_unavailable','Chưa mua quỹ, quà chưa đến ngày, đã nhận hoặc đã hết hạn nhận.')
                    rewards=[dict(kind='currency',id='gift',quantity=reward['quantity'])]
                    value=events._plan(db,rewards,available)
                    db.execute('INSERT INTO bb_finance_claims VALUES(?,?,?,?)',(ident,source['campaignId'],day,now))
                    packets=mail_rewards.commit_plan(db,state,value)
                receipt=dict(operationId=operation,profileId=ident,intent=intent,rewards=[events._public_reward(r,available) for r in rewards],
                    paid=dict(currency='cash',quantity=source['price']) if intent['action']=='fund_buy' else None,
                    message='Đã mua quỹ. Nhận quà ngày 1 trong bảng quỹ.' if intent['action']=='fund_buy' else 'Đã nhận quà quỹ.',createdAt=now)
                db.execute('INSERT INTO bb_event_receipts VALUES(?,?,?,?,?)',(ident,operation,events._json(intent),events._json(receipt),now))
            snapshot=_status(db,ident,state,now)
    social_quests.enqueue_packets(ident,packets)
    return dict(success=True,receipt=receipt,status=snapshot)
