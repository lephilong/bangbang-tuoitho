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
        db.execute('CREATE TABLE IF NOT EXISTS bb_r14_campaign_rank(campaign TEXT PRIMARY KEY,starts_at INTEGER NOT NULL,ends_at INTEGER NOT NULL,terms TEXT NOT NULL,closed_at INTEGER)')
        db.execute('CREATE TABLE IF NOT EXISTS bb_r14_campaign_awards(campaign TEXT NOT NULL,rank INTEGER NOT NULL,profile_id INTEGER NOT NULL,name TEXT NOT NULL,score INTEGER NOT NULL,rewards TEXT NOT NULL,mail_id TEXT,attempted_at INTEGER,PRIMARY KEY(campaign,rank),UNIQUE(campaign,profile_id))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_r14_campaign_scores(campaign TEXT NOT NULL,profile_id INTEGER NOT NULL,rank INTEGER NOT NULL,name TEXT NOT NULL,score INTEGER NOT NULL,PRIMARY KEY(campaign,profile_id),UNIQUE(campaign,rank))')
        source=game.catalog()
        db.execute('INSERT OR IGNORE INTO bb_r14_campaign_rank VALUES(?,?,?,?,NULL)',(source['campaignId'],source['start'],source['end'],events._json(native_event_tools.catalog()['campaignRank'])))


def bounds(day):
    start=datetime.fromisoformat(day).replace(tzinfo=events.VN)
    return int(start.timestamp()),int((start+timedelta(days=1)).timestamp())


def scores(db,day):
    start,end=bounds(day);source=game.catalog()
    return db.execute("SELECT s.profile_id,COALESCE(json_extract(w.state,'$.name'),'Người chơi') name,sum(json_array_length(s.awards)) score,max(s.id) reached_id FROM bb_r14_spins s LEFT JOIN worlds w ON w.profile_id=s.profile_id WHERE s.campaign=? AND s.created_at>=? AND s.created_at<? GROUP BY s.profile_id HAVING score>0 ORDER BY score DESC,reached_id,s.profile_id",
        (source['campaignId'],max(start,source['start']),min(end,source['end']))).fetchall()


def ensure_open(db,stamp):
    row=db.execute('SELECT * FROM bb_r14_campaign_rank WHERE campaign=?',(game.catalog()['campaignId'],)).fetchone()
    if row and (row['closed_at'] is not None or not row['starts_at']<=stamp<row['ends_at']):
        raise RewardError('rank_campaign_closed','Ngoài kỳ BXH đã công bố; chưa dùng vé.')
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
    changed.update(maintain_campaign(db,stamp))
    return changed


def snapshot(db,ident,stamp,allowed):
    day=game.day_key(stamp);board=scores(db,day);source=game.catalog();own=next(((rank,row['score']) for rank,row in enumerate(board,1) if row['profile_id']==ident),None)
    recent=[]
    for row in db.execute('SELECT * FROM bb_r14_rank_awards WHERE profile_id=? AND campaign=? ORDER BY day DESC LIMIT 10',(ident,source['campaignId'])):
        recent.append(dict(day=row['day'],rank=row['rank'],score=row['score'],delivered=bool(row['mail_id']),rewards=game.public_rewards(json.loads(row['rewards']),allowed)))
    return dict(day=day,closesAt=min(bounds(day)[1],source['end']),rules=config()['rules'],rank=own[0] if own else None,score=own[1] if own else 0,
        leaders=[dict(rank=rank,name=row['name'],uses=row['score']) for rank,row in enumerate(board[:10],1)],
        tiers=[dict(min=t['min'],max=t['max'],rewards=game.public_rewards(t['rewards'],allowed)) for t in config()['tiers']],awards=recent,campaign=campaign_snapshot(db,ident,allowed))


def campaign_scores(db,row):
    return db.execute("SELECT s.profile_id,COALESCE(json_extract(w.state,'$.name'),'Người chơi') name,sum(json_array_length(s.awards)) score,max(s.id) reached_id FROM bb_r14_spins s LEFT JOIN worlds w ON w.profile_id=s.profile_id WHERE s.campaign=? AND s.created_at>=? AND s.created_at<? GROUP BY s.profile_id HAVING score>0 ORDER BY score DESC,reached_id,s.profile_id",(row['campaign'],row['starts_at'],row['ends_at'])).fetchall()


def maintain_campaign(db,stamp):
    for row in db.execute('SELECT * FROM bb_r14_campaign_rank WHERE closed_at IS NULL AND ends_at<=?',(stamp,)).fetchall():
        terms=json.loads(row['terms']);allowed=mail_rewards.catalog(db)
        for tier in terms['tiers']:mail_rewards.normalize(tier['rewards'],allowed)
        for rank,player in enumerate(campaign_scores(db,row),1):
            db.execute('INSERT INTO bb_r14_campaign_scores VALUES(?,?,?,?,?)',(row['campaign'],player['profile_id'],rank,player['name'],player['score']))
            if rank>10:continue
            tier=next(t for t in terms['tiers'] if t['min']<=rank<=t['max'])
            db.execute('INSERT INTO bb_r14_campaign_awards(campaign,rank,profile_id,name,score,rewards) VALUES(?,?,?,?,?,?)',(row['campaign'],rank,player['profile_id'],player['name'],player['score'],events._json(tier['rewards'])))
        db.execute('UPDATE bb_r14_campaign_rank SET closed_at=? WHERE campaign=?',(stamp,row['campaign']))
    changed=set()
    for row in db.execute('SELECT * FROM bb_r14_campaign_awards WHERE mail_id IS NULL ORDER BY COALESCE(attempted_at,0),campaign,rank LIMIT 20').fetchall():
        key=(row['campaign'],row['rank']);db.execute('UPDATE bb_r14_campaign_awards SET attempted_at=? WHERE campaign=? AND rank=?',(stamp,*key));db.execute('SAVEPOINT campaign_mail')
        try:
            receipt='r14-final-'+hashlib.sha256(row['campaign'].encode()).hexdigest()[:24]+'-'+str(row['rank'])
            with storage.for_profile(row['profile_id']):
                delivery=offline_mail.deliver_system(db,row['profile_id'],'BXH tổng kỳ · Hạng '+str(row['rank']),
                    'Đã chốt '+str(row['score'])+' lượt quay loại 14 trong kỳ. Quà tổng kỳ theo cấu hình riêng, độc lập với quà ngày và chỉ trao một lần.',json.loads(row['rewards']),receipt)
            db.execute('UPDATE bb_r14_campaign_awards SET mail_id=? WHERE campaign=? AND rank=?',(delivery['mail_id'],*key));db.execute('RELEASE campaign_mail');changed.add(row['profile_id'])
        except RewardError as exc:
            db.execute('ROLLBACK TO campaign_mail');db.execute('RELEASE campaign_mail')
            if exc.code not in ('mailbox_full','recipient_deleted','recipient_missing'):raise
    return changed


def campaign_snapshot(db,ident,allowed):
    row=db.execute('SELECT * FROM bb_r14_campaign_rank WHERE campaign=?',(game.catalog()['campaignId'],)).fetchone()
    terms=json.loads(row['terms']);closed=row['closed_at'] is not None
    board=db.execute('SELECT * FROM bb_r14_campaign_scores WHERE campaign=? ORDER BY rank',(row['campaign'],)).fetchall() if closed else campaign_scores(db,row)
    own=next(((n,p) for n,p in enumerate(board,1) if p['profile_id']==ident),None)
    award=None
    if closed and own and own[0]<=10:
        grant=db.execute('SELECT * FROM bb_r14_campaign_awards WHERE campaign=? AND profile_id=?',(row['campaign'],ident)).fetchone()
        award=dict(rank=own[0],score=own[1]['score'],delivered=bool(grant['mail_id']),rewards=game.public_rewards(json.loads(grant['rewards']),allowed))
    return dict(startsAt=row['starts_at'],closesAt=row['ends_at'],closed=closed,rules=terms['rules'],rank=own[0] if own else None,score=own[1]['score'] if own else 0,
        tiers=[dict(min=t['min'],max=t['max'],rewards=game.public_rewards(t['rewards'],allowed)) for t in terms['tiers']],
        leaders=[dict(rank=n,name=p['name'],uses=p['score']) for n,p in enumerate(board[:10],1)],award=award)
