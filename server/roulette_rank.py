"""Once-per-day source roulette awards with immutable results and mail outbox.

Source tier boundaries: 1, 2, 3-5, 6-10. Missing prize tables, daily period and
tie breaking are explicitly configured local policy. Only committed type-14
spin records score; neither ticket purchases nor other tool uses score.
"""
from datetime import datetime,timedelta
import hashlib
import json

from mail_rewards import RewardError
import mail_rewards
import native_event_tools
import netzone_events as events
import offline_mail
import source_campaigns as game
import storage


def config():return native_event_tools.catalog()['rank']


def initialize():
    tiers=config()['tiers'];assert [(t['min'],t['max']) for t in tiers]==[(1,1),(2,2),(3,5),(6,10)]
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_r14_rank_days(campaign TEXT NOT NULL,day TEXT NOT NULL,closed_at INTEGER NOT NULL,terms TEXT NOT NULL,PRIMARY KEY(campaign,day))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_r14_rank_awards(campaign TEXT NOT NULL,day TEXT NOT NULL,rank INTEGER NOT NULL,profile_id INTEGER NOT NULL,name TEXT NOT NULL,score INTEGER NOT NULL,rewards TEXT NOT NULL,mail_id TEXT,attempted_at INTEGER,PRIMARY KEY(campaign,day,rank),UNIQUE(campaign,day,profile_id))')
        db.execute('CREATE INDEX IF NOT EXISTS bb_r14_rank_player ON bb_r14_rank_awards(profile_id,day)')
        db.execute('CREATE INDEX IF NOT EXISTS bb_r14_spin_period ON bb_r14_spins(campaign,created_at,profile_id)')


def bounds(day):
    start=datetime.fromisoformat(day).replace(tzinfo=events.VN)
    return int(start.timestamp()),int((start+timedelta(days=1)).timestamp())


def scores(db,day):
    start,end=bounds(day);source=game.catalog()
    return db.execute("SELECT s.profile_id,COALESCE(json_extract(w.state,'$.name'),'Người chơi') name,sum(json_array_length(s.awards)) score,max(s.id) reached_id FROM bb_r14_spins s LEFT JOIN worlds w ON w.profile_id=s.profile_id WHERE s.campaign=? AND s.created_at>=? AND s.created_at<? GROUP BY s.profile_id HAVING score>0 ORDER BY score DESC,reached_id,s.profile_id",
        (source['campaignId'],max(start,source['start']),min(end,source['end']))).fetchall()


def ensure_open(db,stamp):
    if db.execute('SELECT 1 FROM bb_r14_rank_days WHERE campaign=? AND day=?',(game.catalog()['campaignId'],game.day_key(stamp))).fetchone():
        raise RewardError('rank_day_closed','Ngày này đã chốt BXH. Chờ đồng bộ lại giờ máy chủ; chưa dùng vé.')


def maintain(db,stamp):
    source=game.catalog();campaign=source['campaignId'];today=game.day_key(stamp);cutoff=bounds(today)[0]
    days=db.execute("SELECT DISTINCT date(created_at,'unixepoch','+7 hours') day FROM bb_r14_spins WHERE campaign=? AND created_at>=? AND created_at<? ORDER BY day",(campaign,source['start'],min(cutoff,source['end']))).fetchall()
    for r in days:
        day=r['day']
        if day<config()['firstDay'] or db.execute('SELECT 1 FROM bb_r14_rank_days WHERE campaign=? AND day=?',(campaign,day)).fetchone():continue
        terms=config();allowed=mail_rewards.catalog(db)
        for tier in terms['tiers']:mail_rewards.normalize(tier['rewards'],allowed)
        db.execute('INSERT INTO bb_r14_rank_days VALUES(?,?,?,?)',(campaign,day,stamp,events._json(terms)))
        for rank,row in enumerate(scores(db,day)[:10],1):
            tier=next(t for t in terms['tiers'] if t['min']<=rank<=t['max'])
            db.execute('INSERT INTO bb_r14_rank_awards(campaign,day,rank,profile_id,name,score,rewards) VALUES(?,?,?,?,?,?,?)',
                (campaign,day,rank,row['profile_id'],row['name'],row['score'],events._json(tier['rewards'])))
    changed=set()
    pending=db.execute('SELECT * FROM bb_r14_rank_awards WHERE mail_id IS NULL ORDER BY COALESCE(attempted_at,0),day,rank LIMIT 20').fetchall()
    for row in pending:
        key=(row['campaign'],row['day'],row['rank']);db.execute('UPDATE bb_r14_rank_awards SET attempted_at=? WHERE campaign=? AND day=? AND rank=?',(stamp,*key));db.execute('SAVEPOINT rank_mail')
        try:
            receipt='r14-rank-'+hashlib.sha256(row['campaign'].encode()).hexdigest()[:12]+'-'+row['day']+'-'+str(row['rank'])
            with storage.for_profile(row['profile_id']):
                delivery=offline_mail.deliver_system(db,row['profile_id'],'BXH vòng quay · '+row['day']+' · Hạng '+str(row['rank']),
                    'Đã chốt '+str(row['score'])+' lượt quay loại 14. Quà theo cấu hình riêng của kỳ thử nghiệm, chỉ trao một lần cho ngày này.',json.loads(row['rewards']),receipt)
            db.execute('UPDATE bb_r14_rank_awards SET mail_id=? WHERE campaign=? AND day=? AND rank=?',(delivery['mail_id'],*key));db.execute('RELEASE rank_mail');changed.add(row['profile_id'])
        except RewardError as exc:
            db.execute('ROLLBACK TO rank_mail');db.execute('RELEASE rank_mail')
            if exc.code not in ('mailbox_full','recipient_deleted','recipient_missing'):raise
    return changed


def snapshot(db,ident,stamp,allowed):
    day=game.day_key(stamp);board=scores(db,day);source=game.catalog();own=next(((rank,row['score']) for rank,row in enumerate(board,1) if row['profile_id']==ident),None)
    recent=[]
    for row in db.execute('SELECT * FROM bb_r14_rank_awards WHERE profile_id=? AND campaign=? ORDER BY day DESC LIMIT 10',(ident,source['campaignId'])):
        recent.append(dict(day=row['day'],rank=row['rank'],score=row['score'],delivered=bool(row['mail_id']),rewards=game.public_rewards(json.loads(row['rewards']),allowed)))
    return dict(day=day,closesAt=min(bounds(day)[1],source['end']),rules=config()['rules'],rank=own[0] if own else None,score=own[1] if own else 0,
        leaders=[dict(rank=rank,name=row['name'],uses=row['score']) for rank,row in enumerate(board[:10],1)],
        tiers=[dict(min=t['min'],max=t['max'],rewards=game.public_rewards(t['rewards'],allowed)) for t in config()['tiers']],awards=recent)
