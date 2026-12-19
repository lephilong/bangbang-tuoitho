"""Scheduled casual-PvP source entrances and disclosed local material awards.

The shared match owner freezes terms once. Only authoritative completed match
settlement can reserve an award; HTTP/status cannot report a match or progress.
"""
from datetime import datetime,timedelta
from functools import lru_cache
import json
from pathlib import Path

import character_progress
from mail_rewards import RewardError
import mail_rewards
import netzone_events as events
import offline_mail
import storage


@lru_cache(maxsize=1)
def catalog():return json.loads(Path(__file__).with_name('pvp_drop_catalog.json').read_text(encoding='utf-8'))


def initialize():
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_pvp_event_awards(profile_id INTEGER NOT NULL,match_uuid TEXT NOT NULL,event_id INTEGER NOT NULL,day TEXT NOT NULL,terms TEXT NOT NULL,rewards TEXT NOT NULL,created_at INTEGER NOT NULL,mail_id TEXT,attempted_at INTEGER,PRIMARY KEY(profile_id,match_uuid))')
        db.execute('CREATE INDEX IF NOT EXISTS bb_pvp_event_day ON bb_pvp_event_awards(profile_id,day)')


def window(stamp):
    local=datetime.fromtimestamp(stamp,events.VN);minute=local.hour*60+local.minute
    return next((w for w in catalog()['windows'] if w['startMinute']<=minute<w['startMinute']+w['durationMinutes']),None)


def maps(stamp,fallback):
    current=window(stamp)
    return tuple(n for n in fallback if n in current['sourceMaps']) if current else tuple(fallback)


def freeze(db,room,states,stamp):
    if not room.get('random_match') or any(room.get(k) for k in ('ranked','team_pve','guild_war_id','firepower','arena_event')):return None
    current=window(stamp)
    if not current or room['map_id'] not in current['sourceMaps']:return None
    participants={}
    for ident,state in states.items():
        with storage.for_profile(ident):level=character_progress.snapshot(db,state)['level']
        participants[str(ident)]=dict(camp=state['room']['camp'],eligible=level>=current['minimumLevel'])
    if {p['camp'] for p in participants.values()}!={1,2}:return None
    terms=json.loads(events._json(catalog()))
    rewards=[dict(r,quantity=r['quantity']*terms['multiplier']) for r in terms['baseRewards']]
    mail_rewards.normalize(rewards,mail_rewards.catalog(db))
    return dict(eventId=current['id'],day=datetime.fromtimestamp(stamp,events.VN).strftime('%Y-%m-%d'),startedAt=stamp,terms=terms,rewards=rewards,participants=participants)


def record(db,ident,state,arena,summary):
    context=state['battle'].get('pvp_drop')
    if not context or not arena.pk.get('finished'):return None
    # This snapshot came from BattleService, not a public request or client result.
    member=context['participants'].get(str(ident))
    if (not member or not member['eligible'] or not state['battle'].get('entered') or summary['forfeit']
            or summary['ranked'] or summary['started_at']!=context['startedAt']
            or summary['duration']<context['terms']['minimumSeconds']):return None
    old=db.execute('SELECT rewards FROM bb_pvp_event_awards WHERE profile_id=? AND match_uuid=?',(ident,summary['match_uuid'])).fetchone()
    if old:return json.loads(old['rewards'])
    count=db.execute('SELECT count(*) FROM bb_pvp_event_awards WHERE profile_id=? AND day=?',(ident,context['day'])).fetchone()[0]
    if count>=context['terms']['dailyLimit']:return None
    db.execute('INSERT INTO bb_pvp_event_awards(profile_id,match_uuid,event_id,day,terms,rewards,created_at) VALUES(?,?,?,?,?,?,?)',
        (ident,summary['match_uuid'],context['eventId'],context['day'],events._json(context['terms']),events._json(context['rewards']),summary['ended_at']))
    return context['rewards']


def maintain(db,stamp):
    changed=set()
    for row in db.execute('SELECT * FROM bb_pvp_event_awards WHERE mail_id IS NULL ORDER BY COALESCE(attempted_at,0),created_at,profile_id LIMIT 20').fetchall():
        key=(row['profile_id'],row['match_uuid']);db.execute('UPDATE bb_pvp_event_awards SET attempted_at=? WHERE profile_id=? AND match_uuid=?',(stamp,*key));db.execute('SAVEPOINT pvp_event_mail')
        try:
            with storage.for_profile(row['profile_id']):
                delivery=offline_mail.deliver_system(db,row['profile_id'],'Thưởng Tăng rơi PvP · '+row['day'],
                    'Trận ghép ngẫu nhiên đã hoàn tất đủ điều kiện. Gói vật liệu tăng gấp đôi theo cấu hình riêng của kỳ thử nghiệm, mỗi trận chỉ trao một lần.',
                    json.loads(row['rewards']),'pvp-drop-'+row['match_uuid']+'-'+str(row['profile_id']))
            db.execute('UPDATE bb_pvp_event_awards SET mail_id=? WHERE profile_id=? AND match_uuid=?',(delivery['mail_id'],*key));db.execute('RELEASE pvp_event_mail');changed.add(row['profile_id'])
        except RewardError as exc:
            db.execute('ROLLBACK TO pvp_event_mail');db.execute('RELEASE pvp_event_mail')
            if exc.code not in ('mailbox_full','recipient_deleted','recipient_missing'):raise
    return changed


def snapshot(db,ident,stamp,allowed):
    import source_campaigns as game
    c=catalog();current=window(stamp);local=datetime.fromtimestamp(stamp,events.VN);day=local.strftime('%Y-%m-%d')
    count=db.execute('SELECT count(*) FROM bb_pvp_event_awards WHERE profile_id=? AND day=?',(ident,day)).fetchone()[0]
    midnight=local.replace(hour=0,minute=0,second=0,microsecond=0)
    upcoming=[int((midnight+timedelta(days=d,minutes=w['startMinute'])).timestamp()) for d in (0,1) for w in c['windows'] if (midnight+timedelta(days=d,minutes=w['startMinute'])).timestamp()>stamp]
    history=[dict(day=r['day'],eventId=r['event_id'],createdAt=r['created_at'],delivered=bool(r['mail_id']),rewards=game.public_rewards(json.loads(r['rewards']),allowed)) for r in db.execute('SELECT * FROM bb_pvp_event_awards WHERE profile_id=? ORDER BY created_at DESC,match_uuid DESC LIMIT 10',(ident,))]
    return dict(rules=c['rules'],active=bool(current),eventId=current['id'] if current else None,nextAt=min(upcoming),day=day,dailyRemaining=max(0,c['dailyLimit']-count),
        rewards=game.public_rewards([dict(r,quantity=r['quantity']*c['multiplier']) for r in c['baseRewards']],allowed),history=history)
