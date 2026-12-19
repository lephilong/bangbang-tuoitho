"""Source welfare entry points with explicitly local missing schedules/prizes.

Only authenticated native connections and committed ranked outcomes progress.
No historical absence or client-reported online time is fabricated on rollout.
"""
from functools import lru_cache
from datetime import datetime
import json
from pathlib import Path

import characters
from mail_rewards import RewardError
import netzone_events as events
import source_campaigns as game
import storage


@lru_cache(maxsize=1)
def catalog():return json.loads(Path(__file__).with_name('source_welfare_catalog.json').read_text(encoding='utf-8'))


def initialize():
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_source_presence(profile_id INTEGER PRIMARY KEY,last_seen INTEGER NOT NULL,return_start INTEGER,return_end INTEGER)')
        db.execute('CREATE TABLE IF NOT EXISTS bb_source_online(profile_id INTEGER NOT NULL,day TEXT NOT NULL,seconds INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(profile_id,day))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_source_welfare_rewards(id INTEGER PRIMARY KEY AUTOINCREMENT,profile_id INTEGER NOT NULL,event_id INTEGER NOT NULL,period TEXT NOT NULL,slot TEXT NOT NULL,label TEXT NOT NULL,rewards TEXT NOT NULL,earned_at INTEGER NOT NULL,claimed_at INTEGER,UNIQUE(profile_id,event_id,period,slot))')
        db.execute('CREATE INDEX IF NOT EXISTS bb_source_welfare_player ON bb_source_welfare_rewards(profile_id,event_id,claimed_at,id)')
        db.execute('CREATE TABLE IF NOT EXISTS bb_source_return_wins(profile_id INTEGER NOT NULL,match_uuid TEXT NOT NULL,PRIMARY KEY(profile_id,match_uuid))')


def earn(db,ident,event_id,period,slot,label,rewards,stamp):
    db.execute('INSERT OR IGNORE INTO bb_source_welfare_rewards(profile_id,event_id,period,slot,label,rewards,earned_at) VALUES(?,?,?,?,?,?,?)',
        (ident,event_id,period,str(slot),label,events._json(rewards),stamp))


def observe(db,ident,stamp):
    c=catalog();day=game.day_key(stamp)
    row=db.execute('SELECT * FROM bb_source_presence WHERE profile_id=?',(ident,)).fetchone()
    if row and stamp<=row['last_seen']:return
    start=row['return_start'] if row else None;end=row['return_end'] if row else None
    if row and stamp-row['last_seen']>=c['returnAfterDays']*86400 and (end is None or stamp>=end):
        start=stamp;end=stamp+c['returnWindowDays']*86400
        earn(db,ident,99007,str(start),'welcome','Quà chào mừng quay lại',c['returnRewards']['welcome'],stamp)
    db.execute('INSERT INTO bb_source_presence VALUES(?,?,?,?) ON CONFLICT(profile_id) DO UPDATE SET last_seen=excluded.last_seen,return_start=excluded.return_start,return_end=excluded.return_end',(ident,stamp,start,end))
    if end and stamp<end:
        earn(db,ident,99007,str(start),'login-'+day,'Đăng nhập · '+day,c['returnRewards']['login'],stamp)
    if not row or stamp-row['last_seen']>c['gapSeconds']:return
    midnight=int(datetime.fromisoformat(day).replace(tzinfo=events.VN).timestamp())
    seconds=stamp-max(midnight,row['last_seen'])
    db.execute('INSERT INTO bb_source_online VALUES(?,?,?) ON CONFLICT(profile_id,day) DO UPDATE SET seconds=seconds+excluded.seconds',(ident,day,seconds))
    total=db.execute('SELECT seconds FROM bb_source_online WHERE profile_id=? AND day=?',(ident,day)).fetchone()[0]
    for threshold,rewards in c['onlineRewards'].items():
        if total>=int(threshold):earn(db,ident,99042,day,threshold,str(int(threshold)//60)+' phút · '+day,rewards,stamp)
    for minute in c['peakMinutes']:
        due=midnight+minute*60
        if row['last_seen']<due<=stamp:
            earn(db,ident,99016,day,str(minute),f'{minute//60:02}:{minute%60:02} · '+day,c['peakRewards'],stamp)


def maintain(db,stamp):
    for ident in characters.online_profiles():
        if db.execute('SELECT 1 FROM characters WHERE profile_id=?',(ident,)).fetchone():observe(db,ident,stamp)


def record_match(db,ident,summary):
    if not summary.get('ranked') or summary.get('forfeit') or summary.get('outcome')!='win' or not summary.get('match_uuid'):return
    if not db.execute("SELECT 1 FROM sqlite_master WHERE name='bb_source_presence'").fetchone():return
    stamp=game.now();row=db.execute('SELECT * FROM bb_source_presence WHERE profile_id=?',(ident,)).fetchone()
    if not row or not row['return_start'] or not row['return_start']<=stamp<row['return_end']:return
    inserted=db.execute('INSERT OR IGNORE INTO bb_source_return_wins VALUES(?,?)',(ident,summary['match_uuid'])).rowcount
    if inserted:earn(db,ident,99007,str(row['return_start']),'win-'+game.day_key(stamp),'Thắng xếp hạng · '+game.day_key(stamp),catalog()['returnRewards']['win'],stamp)


def claim(db,ident,event_id,reward_id,stamp,allowed):
    row=db.execute('SELECT * FROM bb_source_welfare_rewards WHERE id=? AND profile_id=? AND event_id=?',(reward_id,ident,event_id)).fetchone()
    if not row or row['claimed_at'] is not None:raise RewardError('welfare_unavailable','Quà chưa đủ điều kiện hoặc đã nhận; chưa thay đổi túi.')
    plan=events._plan(db,json.loads(row['rewards']),allowed)
    db.execute('UPDATE bb_source_welfare_rewards SET claimed_at=? WHERE id=?',(stamp,reward_id))
    return plan


def snapshot(db,ident,stamp,allowed):
    row=db.execute('SELECT * FROM bb_source_presence WHERE profile_id=?',(ident,)).fetchone()
    online=db.execute('SELECT seconds FROM bb_source_online WHERE profile_id=? AND day=?',(ident,game.day_key(stamp))).fetchone()
    result=[]
    for key,config in catalog()['events'].items():
        rewards=[dict(id=r['id'],label=r['label'],claimed=r['claimed_at'] is not None,rewards=game.public_rewards(json.loads(r['rewards']),allowed)) for r in db.execute('SELECT * FROM bb_source_welfare_rewards WHERE profile_id=? AND event_id=? ORDER BY claimed_at IS NOT NULL,id DESC LIMIT 50',(ident,int(key)))]
        result.append(dict(id=int(key),**config,rewards=rewards))
    return dict(day=game.day_key(stamp),onlineSeconds=online[0] if online else 0,tracked=bool(row),returnEndsAt=row['return_end'] if row else None,events=result,
        returnPrizes={name:game.public_rewards(rows,allowed) for name,rows in catalog()['returnRewards'].items()},
        onlineMilestones=[dict(seconds=int(n),rewards=game.public_rewards(v,allowed)) for n,v in catalog()['onlineRewards'].items()])
