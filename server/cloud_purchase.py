"""Shared ten-place cloud rounds, deterministic receipts and durable mail outbox.

The winner is persisted before attempting delivery. A full mailbox never
rolls a different winner, cancels a completed purchase or loses a prize.
"""
import json
import logging
import secrets
import threading

import mail_rewards
from mail_rewards import RewardError
import netzone_events as events
import offline_mail
import source_campaigns as shared
import storage

_worker=None
_guard=threading.Lock()
_log=logging.getLogger(__name__)


def initialize(*,start_worker=True):
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_cloud_rounds(id INTEGER PRIMARY KEY AUTOINCREMENT,campaign TEXT NOT NULL,created_at INTEGER NOT NULL,ends_at INTEGER NOT NULL,terms TEXT NOT NULL,sold INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL DEFAULT \'open\',draw_index INTEGER,winner INTEGER,settled_at INTEGER,mail_id TEXT)')
        db.execute('CREATE UNIQUE INDEX IF NOT EXISTS bb_cloud_one_open ON bb_cloud_rounds(campaign) WHERE status=\'open\'')
        db.execute('CREATE TABLE IF NOT EXISTS bb_cloud_orders(profile_id INTEGER NOT NULL,operation_id TEXT NOT NULL,round_id INTEGER NOT NULL,day TEXT NOT NULL,first_position INTEGER NOT NULL,last_position INTEGER NOT NULL,box_id INTEGER NOT NULL,cost INTEGER NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(profile_id,operation_id))')
        db.execute('CREATE INDEX IF NOT EXISTS bb_cloud_daily ON bb_cloud_orders(profile_id,day)')
        db.execute('CREATE INDEX IF NOT EXISTS bb_cloud_order_round ON bb_cloud_orders(round_id,first_position)')
        if 'delivery_attempt_at' not in {r[1] for r in db.execute('PRAGMA table_info(bb_cloud_rounds)')}:
            db.execute('ALTER TABLE bb_cloud_rounds ADD COLUMN delivery_attempt_at INTEGER')
    if start_worker:
        global _worker
        with _guard:
            if _worker is None or not _worker.is_alive():
                _worker=threading.Thread(target=_maintenance,name='cloud-prize-delivery',daemon=True);_worker.start()


def _maintenance():
    sleeper=threading.Event()
    while not sleeper.wait(15):
        try:
            with storage.connection(write=True) as db:targets=maintain(db,shared.now(),create=False)
            for target in targets:offline_mail.notify(target)
            import team_competitions
            team_competitions.advance()
            import arena_events
            arena_events.advance()
        except Exception:
            _log.exception('Cloud round maintenance failed; persisted awards remain pending')


def _settle(db,row,stamp):
    if row['status']!='open':return
    if not row['sold']:
        db.execute("UPDATE bb_cloud_rounds SET status='empty',settled_at=? WHERE id=?",(stamp,row['id']));return
    terms=json.loads(row['terms']);index=secrets.randbelow(terms['capacity'])
    order=db.execute('SELECT profile_id FROM bb_cloud_orders WHERE round_id=? AND first_position<=? AND last_position>=?',(row['id'],index,index)).fetchone()
    winner=order[0] if order else None
    db.execute("UPDATE bb_cloud_rounds SET status='settled',draw_index=?,winner=?,settled_at=? WHERE id=? AND status='open'",(index,winner,stamp,row['id']))


def _deliver(db,stamp):
    changed=set()
    for row in db.execute("SELECT id,winner,terms FROM bb_cloud_rounds WHERE status='settled' AND winner IS NOT NULL AND mail_id IS NULL ORDER BY COALESCE(delivery_attempt_at,0),id LIMIT 20").fetchall():
        db.execute('UPDATE bb_cloud_rounds SET delivery_attempt_at=? WHERE id=?',(stamp,row['id']))
        terms=json.loads(row['terms']);db.execute('SAVEPOINT cloud_mail')
        try:
            # Use the immutable round prize, never a new current catalog value.
            with storage.for_profile(row['winner']):
                result=offline_mail.deliver_system(db,row['winner'],'Mua chung · Trúng đợt '+str(row['id']),
                    'Bạn trúng giải chính kỳ thử nghiệm. Phần thưởng đã được chốt một lần theo vị trí của suất đã mua.',
                    terms['mainRewards'],'cloud-main-'+str(row['id']))
            db.execute('UPDATE bb_cloud_rounds SET mail_id=? WHERE id=?',(result['mail_id'],row['id']))
            db.execute('RELEASE cloud_mail');changed.add(row['winner'])
        except RewardError as exc:
            db.execute('ROLLBACK TO cloud_mail');db.execute('RELEASE cloud_mail')
            if exc.code not in ('mailbox_full','recipient_deleted','recipient_missing'):raise
    return changed


def maintain(db,stamp,*,create):
    campaign=shared.catalog()['campaignId']
    rows=db.execute("SELECT * FROM bb_cloud_rounds WHERE status='open' AND ends_at<=?",(stamp,)).fetchall()
    for row in rows:_settle(db,row,stamp)
    changed=_deliver(db,stamp)
    import roulette_rank
    changed.update(roulette_rank.maintain(db,stamp))
    import source_welfare
    source_welfare.maintain(db,stamp)
    import pvp_drop_events
    changed.update(pvp_drop_events.maintain(db,stamp))
    import team_competitions
    changed.update(team_competitions.maintain(db,stamp))
    import firepower_events
    changed.update(firepower_events.maintain(db,stamp))
    import arena_events
    changed.update(arena_events.maintain(db,stamp))
    if create and shared.active(stamp) and not db.execute("SELECT 1 FROM bb_cloud_rounds WHERE campaign=? AND status='open'",(campaign,)).fetchone():
        config=shared.catalog()['cloud']
        terms={k:config[k] for k in ('price','capacity','durationSeconds','dailyLimit','mainRewards','boxes','rules')}
        db.execute('INSERT INTO bb_cloud_rounds(campaign,created_at,ends_at,terms) VALUES(?,?,?,?)',
                   (campaign,stamp,min(stamp+config['durationSeconds'],shared.catalog()['end']),events._json(terms)))
    return changed


def box_rewards(terms,box_id,count):
    rows=terms['boxes'].get(str(box_id))
    if not rows:raise RewardError('box_unknown','Bộ quà không thuộc kỳ mua chung.')
    if any(r['nGiveType']!=1 or r.get('iTime') for r in rows):raise RewardError('box_source','Bộ quà có nội dung chưa được hỗ trợ.')
    return events._rewards([shared.reward('item',r['nReuseA'],r['iCount']*count) for r in rows])


def daily_bought(db,ident,stamp):
    return db.execute('SELECT COALESCE(sum(last_position-first_position+1),0) FROM bb_cloud_orders WHERE profile_id=? AND day=?',(ident,shared.day_key(stamp))).fetchone()[0]


def buy(db,ident,intent,stamp,allowed):
    row=db.execute('SELECT * FROM bb_cloud_rounds WHERE id=? AND campaign=?',(intent['roundId'],shared.catalog()['campaignId'])).fetchone()
    if not row or row['status']!='open' or stamp>=row['ends_at']:raise RewardError('round_changed','Đợt này đã đóng. Tải lại Mua chung trước khi mua; chưa trừ tiền.')
    terms=json.loads(row['terms']);count=intent['count']
    if daily_bought(db,ident,stamp)+count>terms['dailyLimit']:raise RewardError('daily_limit','Mỗi ngày mua tối đa 20 suất.')
    if row['sold']+count>terms['capacity']:raise RewardError('stock_changed','Đợt không còn đủ suất. Tải lại để xem số suất; chưa trừ tiền.')
    rewards=box_rewards(terms,intent['boxId'],count);cost=terms['price']*count
    value=events._plan(db,rewards,allowed,payment=(0,cost))
    # Validate the promised mail prize before accepting any payment, even if
    # this particular purchase will not be the one that fills the round.
    mail_rewards.normalize(terms['mainRewards'],mail_rewards.catalog(db))
    db.execute('INSERT INTO bb_cloud_orders VALUES(?,?,?,?,?,?,?,?,?)',(ident,intent['operationId'],row['id'],shared.day_key(stamp),row['sold'],row['sold']+count-1,intent['boxId'],cost,stamp))
    db.execute('UPDATE bb_cloud_rounds SET sold=sold+? WHERE id=?',(count,row['id']))
    if row['sold']+count==terms['capacity']:
        current=db.execute('SELECT * FROM bb_cloud_rounds WHERE id=?',(row['id'],)).fetchone();_settle(db,current,stamp)
    changed=_deliver(db,stamp)
    return value,dict(roundId=row['id'],cost=cost,firstPosition=row['sold']+1,lastPosition=row['sold']+count,
        message='Đã mua suất và nhận quà bảo đảm. Giải chính (nếu trúng) gửi qua Hòm thư.'),changed


def snapshot(db,ident,stamp,allowed):
    campaign=shared.catalog()['campaignId']
    current=db.execute("SELECT * FROM bb_cloud_rounds WHERE campaign=? AND status='open'",(campaign,)).fetchone()
    terms=json.loads(current['terms']) if current else shared.catalog()['cloud']
    mine=db.execute('SELECT COALESCE(sum(last_position-first_position+1),0) FROM bb_cloud_orders WHERE round_id=? AND profile_id=?',(current['id'],ident)).fetchone()[0] if current else 0
    last=[]
    for row in db.execute("SELECT r.*,json_extract(w.state,'$.name') winner_name FROM bb_cloud_rounds r LEFT JOIN worlds w ON w.profile_id=r.winner WHERE r.campaign=? AND r.status='settled' ORDER BY r.id DESC LIMIT 5",(campaign,)):
        last.append(dict(id=row['id'],sold=row['sold'],capacity=json.loads(row['terms'])['capacity'],winner=row['winner_name'],mine=row['winner']==ident,
            delivered=bool(row['mail_id']),settledAt=row['settled_at'],position=row['draw_index']+1))
    # Financial terms stay frozen. Replace the historical consumer-availability
    # notice now that these two native tools have a working consumer.
    rules=terms['rules'].replace('Vé Siêu Quay và Quả cầu thần bí nhận được hiện lưu trong túi; tính năng sử dụng hai đạo cụ này chưa mở.',
        'Vé Siêu Quay và Quả cầu thần bí dùng được tại tab Dùng đạo cụ; Vé Siêu Quay cần cấp 20.')
    return dict(rules=rules,roundId=current['id'] if current else None,endsAt=current['ends_at'] if current else None,
        capacity=terms['capacity'],sold=current['sold'] if current else 0,mine=mine,price=terms['price'],
        dailyRemaining=max(0,terms['dailyLimit']-daily_bought(db,ident,stamp)),
        mainRewards=shared.public_rewards(terms['mainRewards'],allowed),
        boxes=[dict(id=int(key),name='Bộ quà '+key,rewards=shared.public_rewards(box_rewards(terms,int(key),1),allowed)) for key in terms['boxes']],history=last)
