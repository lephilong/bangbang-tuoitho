"""Source quests backed by durable PvE/ranked results, atomic native rewards."""
from datetime import datetime
from functools import lru_cache
import json
from pathlib import Path
import time

import character_progress
import characters
import cosmetic_shop
import mail_rewards
import inventory
from mail_rewards import RewardError
import netzone_events as events
import netzone_meta
import normal_shop
import pve_catalog
import pve_progress
import pve_stamina
import social_quests
import storage

LOCAL_WOOD_QUEST_ID = 9907999  # Reserved local adapter ID; absent from source catalogs.
LOCAL_WOOD_QUEST_SOURCE = 'local adapter: netzone_meta.wood_quest'


@lru_cache(maxsize=1)
def catalog():
    return json.loads(Path(__file__).with_name('netzone_quests_catalog.json').read_text(encoding='utf-8'))


def initialize():
    # The native activity list also reads the existing daily wood objective.
    # Own that dependency when this module is initialized independently.
    netzone_meta.initialize()
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_native_quest_claims(profile_id INTEGER NOT NULL,quest_id INTEGER NOT NULL,day_key TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(profile_id,quest_id,day_key))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_native_quest_matches(profile_id INTEGER NOT NULL,match_uuid TEXT NOT NULL,win INTEGER NOT NULL,takedowns INTEGER NOT NULL,PRIMARY KEY(profile_id,match_uuid))')
        if db.execute("SELECT 1 FROM sqlite_master WHERE name='match_history'").fetchone():
            for r in db.execute('SELECT profile_id,summary FROM match_history').fetchall():
                record_match(db,r[0],json.loads(r[1]))


def record_match(db,ident,summary):
    if not summary.get('ranked') or summary.get('forfeit') or not summary.get('match_uuid'):
        return
    if not db.execute("SELECT 1 FROM sqlite_master WHERE name='bb_native_quest_matches'").fetchone():return
    player=next((r for r in summary.get('roster',[]) if r.get('account_id')==ident and not r.get('bot')), {})
    takedowns=sum(max(0,int(player.get(k) or 0)) for k in ('kills','assists'))
    db.execute('INSERT OR IGNORE INTO bb_native_quest_matches VALUES(?,?,?,?)',
               (ident,summary['match_uuid'],int(summary.get('outcome')=='win'),takedowns))


def _totals(db,ident):
    rows={r[0]:bool(r[1]) for r in db.execute('SELECT match_uuid,win FROM bb_native_quest_matches WHERE profile_id=?',(ident,))}
    for r in db.execute('SELECT match_uuid,win FROM bb_lucky_matches WHERE profile_id=?',(ident,)):rows.setdefault(r[0],bool(r[1]))
    takedowns=db.execute('SELECT COALESCE(sum(takedowns),0) FROM bb_native_quest_matches WHERE profile_id=?',(ident,)).fetchone()[0]
    return {9907104:1,9907101:len(rows),9907102:sum(rows.values()),9907103:takedowns}


def _progress(q,pve,totals):
    if q['nQuestId'] in totals:return totals[q['nQuestId']]
    normal,difficulty=pve_catalog.resolve_request(q['nCheckId'])
    return int(pve_progress.map_progress(pve,normal,difficulty=difficulty)['clears'])


def _rewards(q):
    rows=[dict(kind='currency',id=k,quantity=int(q.get(f) or 0)) for k,f in [('golden','nRewardGolden'),('gift','nRewardGift'),('cash','nRewardCash')]]
    rows += [dict(kind='item',id=q['nItemId'+str(n)],quantity=q['nItemCount'+str(n)]) for n in range(1,6) if q.get('nItemId'+str(n)) and q.get('nItemCount'+str(n))]
    return events._rewards(rows)


def _public_rewards(q,available):
    rows=[events._public_reward(r,available) for r in _rewards(q)]
    for field,kind,name in [('iThew','stamina','Thể lực'),('nRewardExp','experience','EXP nhân vật')]:
        if q.get(field):rows.append(dict(kind=kind,id='character',name=name,quantity=q[field]))
    return rows


def _active(q,level,now):
    if not int(q.get('nLevelMin') or 1)<=level<=int(q.get('nLevelMax') or 255):return False
    for key,after in [('szStartTime',True),('szEndTime',False)]:
        text=q.get(key,'')
        if text and not text.startswith('0000'):
            stamp=datetime.strptime(text,'%Y-%m-%d %H:%M:%S').replace(tzinfo=events.VN).timestamp()
            if (now<stamp if after else now>stamp):return False
    return True


def _status(db,ident,state,available):
    day=events._day();now=int(time.time());pve=pve_progress.profile(db);totals=_totals(db,ident)
    claims={(r[0],r[1]) for r in db.execute('SELECT quest_id,day_key FROM bb_native_quest_claims WHERE profile_id=?',(ident,))}
    character=character_progress.snapshot(db,state);rows=[]
    for q in catalog()['quests']:
        daily=q['nQuestId']==9907104;key=day if daily else 'once'
        progress=_progress(q,pve,totals);claimed=(q['nQuestId'],key) in claims
        active=_active(q,character['level'],now)
        rewards=_public_rewards(q,available)
        rows.append(dict(id=q['nQuestId'],group=2 if q['nType']==11 else 0,name=q['szName'],description=q['szDesc'],
            checkDescription=q['szCheckDesc'],progress=progress,need=q['nCheckCount'],claimed=claimed,daily=daily,
            ready=active and not claimed and progress>=q['nCheckCount'],active=active,rewards=rewards,
            target='pve' if q.get('nCheckType')==63 else 'ranked',mapId=q.get('nCheckId') if q.get('nCheckType')==63 else None,
            weight=q.get('nHeft',0)))
    # This account-owned daily objective exposes the existing, authoritative
    # Lửa Trại wood quest through MainQuestesFrame's native activity group.
    wood_claimed=bool(db.execute(
        'SELECT 1 FROM bb_meta_daily_claims WHERE profile_id=? AND day_key=? AND kind=?',
        (ident,day,'wood_quest')).fetchone())
    wood_progress=len(events.ranked_results(db,ident,day))
    wood_reward=events._public_reward(dict(kind='item',id=3205526,quantity=10),available)
    rows.append(dict(id=LOCAL_WOOD_QUEST_ID,group=2,name='Tiếp tế Lửa trại',
        description='Hoàn thành 10 trận xếp hạng trong ngày để nhận 10 Mảnh Củi.',
        checkDescription='Hoàn thành 10 trận xếp hạng hôm nay',
        progress=wood_progress,need=10,claimed=wood_claimed,daily=True,
        ready=not wood_claimed and wood_progress>=10,active=True,
        rewards=[wood_reward],target='ranked',mapId=None,weight=0,
        provenance=LOCAL_WOOD_QUEST_SOURCE))
    growth_claims={r[0] for r in db.execute('SELECT quest_id FROM bb_growth_claims WHERE profile_id=?',(ident,))}
    growth_progress=events._growth_progress(db,state,inventory.load(db))
    for q in events.catalog()['growthQuests']:
        kind=events._growth_kind(q['nQuestId']);progress=growth_progress[kind];claimed=q['nQuestId'] in growth_claims
        active=events._growth_active(q,character['level'],now)
        rows.append(dict(id=q['nQuestId'],group=1,name=q['szName'],description=q['szDesc'],checkDescription=q['szCheckDesc'],
            progress=progress,need=q['nCheckCount'],claimed=claimed,daily=False,ready=active and not claimed and progress>=q['nCheckCount'],active=active,
            rewards=events._growth_public_rewards(q,available),target={'character':'profile','tank':'garage','pet_level':'companions','pet_power':'companions'}[kind],mapId=None,weight=q.get('nHeft',0),growth=True))
    rows.sort(key=lambda q:(0 if q['ready'] else 2 if q['claimed'] else 1,-q['weight'],q['id']))
    return dict(success=True,profileId=ident,serverNow=now,dayKey=day,quests=rows,character=character,currency=cosmetic_shop.snapshot(db)['currency'][:3])


def status(username):
    ident=characters.for_username(username)
    with storage.connection() as db:
        with storage.for_profile(ident):
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0])
            return _status(db,ident,state,events._available(db))


def perform(username,payload):
    if (not isinstance(payload,dict) or set(payload)!={'action','operationId','questId'} or payload.get('action')!='quest_claim'
            or not isinstance(payload.get('operationId'),str) or not events.ID.fullmatch(payload['operationId']) or type(payload.get('questId')) is not int):
        raise RewardError('intent_invalid','Nội dung nhận nhiệm vụ không hợp lệ.')
    intent=dict(action='quest_claim',questId=payload['questId']);operation=payload['operationId']
    if payload['questId']==LOCAL_WOOD_QUEST_ID:
        # Delegate before opening a quest transaction. The existing Lửa Trại
        # operation owns its atomic reward and idempotency receipt.
        result=netzone_meta.perform(username,dict(action='wood_quest',operationId=operation))
        result['status']=status(username)
        return result
    if any(q['nQuestId']==payload['questId'] for q in events.catalog()['growthQuests']):
        result=events.perform(username,dict(action='growth',questId=payload['questId'],operationId=operation))
        result['status']=status(username)
        return result
    q=next((r for r in catalog()['quests'] if r['nQuestId']==payload['questId']),None)
    if not q:raise RewardError('quest_unknown','Nhiệm vụ không tồn tại.')
    with storage.connection(write=True) as db:
        ident=characters.for_username(username,db)
        with storage.for_profile(ident):
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0]);available=events._available(db)
            old=db.execute('SELECT intent,result FROM bb_event_receipts WHERE profile_id=? AND operation_id=?',(ident,operation)).fetchone()
            if old:
                if json.loads(old['intent'])!=intent:raise RewardError('operation_conflict','Mã giao dịch đã dùng cho nội dung khác.')
                receipt=json.loads(old['result']);packets=normal_shop._snapshot_packets(db,state)
                packets.append(character_progress.packet(db,state,character_progress.snapshot(db,state)))
            else:
                if any(state.get(k) for k in ('battle','tank_selection','room','multiplayer_room_id','started_room')):
                    raise RewardError('quest_phase','Về sảnh để nhận nhiệm vụ.')
                snapshot=_status(db,ident,state,available);current=next(r for r in snapshot['quests'] if r['id']==q['nQuestId'])
                if not current['ready']:raise RewardError('quest_unavailable','Nhiệm vụ chưa hoàn thành, chưa mở hoặc đã nhận.')
                stamina=pve_stamina.snapshot(db);gain=int(q.get('iThew') or 0)
                if stamina['thew']>pve_stamina.MAX_THEW-gain:raise RewardError('stamina_overflow','Thể lực vượt giới hạn native; chưa nhận quà.')
                character=character_progress.plan(db,state,int(q.get('nRewardExp') or 0))
                rewards=_rewards(q)
                packets=mail_rewards.commit_plan(db,state,events._plan(db,rewards,available)) if rewards else []
                if gain:
                    stamina=dict(stamina,thew=stamina['thew']+gain);pve_stamina._save(db,stamina);packets.append(pve_stamina.notify(stamina))
                character_progress.commit(db,character);packets.append(character_progress.packet(db,state,character))
                db.execute('INSERT INTO bb_native_quest_claims VALUES(?,?,?,?)',(ident,q['nQuestId'],snapshot['dayKey'] if current['daily'] else 'once',int(time.time())))
                receipt=dict(operationId=operation,profileId=ident,intent=intent,rewards=_public_rewards(q,available),createdAt=int(time.time()))
                db.execute('INSERT INTO bb_event_receipts VALUES(?,?,?,?,?)',(ident,operation,events._json(intent),events._json(receipt),int(time.time())))
            result=_status(db,ident,state,available)
    social_quests.enqueue_packets(ident,packets)
    return dict(success=True,receipt=receipt,status=result)
