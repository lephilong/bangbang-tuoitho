"""Two-player co-op on the project's map 201, with durable personal rewards."""
from datetime import datetime, timedelta, timezone

import character_progress
import cosmetic_shop
import mail_rewards
import storage

MAP_ID = 201
ROOM_TYPE = 3
SIZE = 2
DAILY_LIMIT = 3
MATERIAL = 3000001
# DailyBattleSettleTemplate, type 2, clears 1 through 3.
AWARDS = ((2500, 497, 50), (2000, 385, 45), (1500, 274, 40))
VN = timezone(timedelta(hours=7))


def room():
    return dict(map_id=MAP_ID, room_type=ROOM_TYPE, mode=1, camp=1,
                team_pve=True, name='PvE tổ đội · Lính đánh thuê gian ác')


def guest_spawn(geometry, camp, index, *, respawn=False):
    base=geometry.spawn(camp,0,respawn=respawn)
    spawn=geometry.spawn(camp,index,respawn=respawn)
    if spawn != base:
        return spawn
    for dx,dy in ((96,0),(0,-96),(-96,0),(0,96)):
        candidate=(base[0]+dx,base[1]+dy)
        if geometry.can_walk_step(base,candidate):
            return candidate
    return base


def day_key():
    return datetime.now(VN).date().isoformat()


def schema(db):
    db.execute('''CREATE TABLE IF NOT EXISTS team_pve_runs (
        match_uuid TEXT NOT NULL, profile_id INTEGER NOT NULL,
        day_key TEXT NOT NULL, outcome TEXT, clear_index INTEGER,
        delivered INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(match_uuid, profile_id))''')
    db.execute('CREATE INDEX IF NOT EXISTS team_pve_profile_day ON team_pve_runs(profile_id,day_key)')


def initialize():
    with storage.connection(write=True) as db:
        schema(db)


def daily_entries(db, profile, day):
    return db.execute('SELECT COUNT(*) FROM team_pve_runs WHERE profile_id=? AND day_key=?',
                      (profile, day)).fetchone()[0]


def profile_status(db, profile, day):
    """Personal read-only entry/reward preview from the existing durable runs.

    No new reward rules: this exposes the same AWARDS and DAILY_LIMIT used by
    reserve()/settle(). The HTTP owner resolves profile from its session only.
    """
    if type(profile) is not int or profile <= 0:
        raise ValueError('Nhân vật không hợp lệ.')
    entries = daily_entries(db, profile, day)
    clears = db.execute("SELECT COUNT(*) FROM team_pve_runs WHERE profile_id=? AND day_key=? AND outcome='win'",
                        (profile, day)).fetchone()[0]
    pending = db.execute("SELECT COUNT(*) FROM team_pve_runs WHERE profile_id=? AND outcome='win' AND delivered=0",
                         (profile,)).fetchone()[0]
    remaining = max(0, DAILY_LIMIT - entries)
    next_award = None
    if remaining and clears < len(AWARDS):
        silver, exp, material = AWARDS[clears]
        next_award = dict(clearIndex=clears + 1, silver=silver, experience=exp,
                          material=dict(itemId=MATERIAL, quantity=material))
    reset = datetime.fromisoformat(day).replace(tzinfo=VN) + timedelta(days=1)
    return dict(success=True, accountId=profile, day=day, resetAt=int(reset.timestamp()),
                mapId=MAP_ID, playerCount=SIZE, sharedLives=6, dailyLimit=DAILY_LIMIT,
                used=entries, remaining=remaining, clears=clears, pendingDelivery=pending,
                nextAward=next_award, provenance='local team_pve durable personal rules')


def status(username):
    import characters
    profile = characters.for_username(username)
    with storage.connection() as db:
        return profile_status(db, profile, day_key())


def handle_status(handler, store):
    session = store.session_from_cookie(handler._cookie())
    if not session:
        return handler._json(401, dict(success=False, message='Chưa đăng nhập.'))
    try:
        return handler._json(200, status(session['username']))
    except ValueError as exc:
        return handler._json(400, dict(success=False, message=str(exc)))


def reserve(db, match_uuid, states, day):
    for profile in states:
        entries = daily_entries(db, profile, day)
        if entries >= DAILY_LIMIT:
            raise ValueError(f"{states[profile]['name']} đã dùng hết {DAILY_LIMIT} lượt PvE tổ đội hôm nay.")
    db.executemany('INSERT INTO team_pve_runs(match_uuid,profile_id,day_key) VALUES(?,?,?)',
                   [(match_uuid, profile, day) for profile in states])


def cancel_unstarted(db, match_uuid):
    db.execute('DELETE FROM team_pve_runs WHERE match_uuid=? AND outcome IS NULL', (match_uuid,))


def deliver(db, state):
    """Apply pending awards once, either at settlement or on the next login."""
    profile = int(state['char_id'])
    packets = []
    for run in db.execute('''SELECT match_uuid,clear_index FROM team_pve_runs
            WHERE profile_id=? AND outcome='win' AND delivered=0 ORDER BY day_key, rowid''', (profile,)).fetchall():
        silver, exp, material = AWARDS[run['clear_index'] - 1]
        db.execute('SAVEPOINT team_pve_reward')
        try:
            with storage.for_profile(profile):
                reward = mail_rewards.plan(db, profile, [
                    dict(kind='currency', id='golden', quantity=silver),
                    dict(kind='item', id=MATERIAL, quantity=material),
                ])
                progress = character_progress.plan(db, state, exp)
                update = mail_rewards.commit_plan(db, state, reward)
                character_progress.commit(db, progress)
                update.append(character_progress.packet(db, state, progress))
            db.execute('UPDATE team_pve_runs SET delivered=1 WHERE match_uuid=? AND profile_id=?',
                       (run['match_uuid'], profile))
        except (ValueError, mail_rewards.RewardError):
            db.execute('ROLLBACK TO team_pve_reward')
            packets.append(cosmetic_shop.tip(0, 'Thưởng PvE tổ đội đang giữ. Kiểm tra chỗ trống trong túi và đăng nhập lại.'))
            break
        else:
            packets.extend(update)
        finally:
            db.execute('RELEASE team_pve_reward')
    return packets


def settle(db, match_uuid, states, left, won, day):
    for profile in left:
        db.execute("UPDATE team_pve_runs SET outcome='left' WHERE match_uuid=? AND profile_id=? AND outcome IS NULL",
                   (match_uuid, profile))
    packets, awards = {}, {}
    for profile, state in states.items():
        if profile in left:
            continue
        clears = db.execute("SELECT COUNT(*) FROM team_pve_runs WHERE profile_id=? AND day_key=? AND outcome='win'",
                            (profile, day)).fetchone()[0]
        db.execute('''UPDATE team_pve_runs SET outcome=?,clear_index=?
                      WHERE match_uuid=? AND profile_id=? AND outcome IS NULL''',
                   ('win' if won else 'loss', clears + 1 if won else None, match_uuid, profile))
        packets[profile] = deliver(db, state) if won else []
        row = db.execute('SELECT clear_index,delivered FROM team_pve_runs WHERE match_uuid=? AND profile_id=?',
                         (match_uuid, profile)).fetchone()
        if row is None:
            raise RuntimeError('Missing co-op entry receipt')
        awards[profile] = dict(zip(('silver', 'exp', 'material'), AWARDS[row['clear_index'] - 1])) if row['delivered'] else {}
    return packets, awards


def result_packets(arena, actor):
    from crystals import award_packet
    from pve_rules import settlement
    award = actor.state['battle'].get('team_award', {})
    return [award_packet([MATERIAL]*award.get('material',0), kind=14),
            settlement(arena, viewer=actor)]
