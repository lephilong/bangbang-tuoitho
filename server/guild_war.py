"""Viet Da Guild War. SQLite owns rosters/results; RoomHub owns live seats.

The battle worker settles territory and individual receipts in its existing
checkpoint transaction before broadcasting the result. Economic prizes remain
unconfigured until the operator approves them.
"""
import json
import threading
import time
import uuid
from urllib.parse import urlparse

import guilds
import storage

_lock = threading.RLock()
TEAM_SIZE = 5
TERRITORY = 'viet-da'
DDL = (
    '''CREATE TABLE IF NOT EXISTS guild_war_territories (
       id TEXT PRIMARY KEY,owner_guild INTEGER,updated_at INTEGER NOT NULL)''',
    '''CREATE TABLE IF NOT EXISTS guild_war_enrollments (
       guild_id INTEGER PRIMARY KEY,team_id INTEGER NOT NULL,roster TEXT NOT NULL,
       ready INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL)''',
    '''CREATE TABLE IF NOT EXISTS guild_war_matches (
       id TEXT PRIMARY KEY,room_id INTEGER UNIQUE,phase TEXT NOT NULL,
       guild_a INTEGER NOT NULL,guild_b INTEGER NOT NULL,
       team_a INTEGER NOT NULL,team_b INTEGER NOT NULL,roster TEXT NOT NULL,
       winner INTEGER,scores TEXT,created_at INTEGER NOT NULL,ended_at INTEGER)''',
    '''CREATE TABLE IF NOT EXISTS guild_war_receipts (
       match_id TEXT NOT NULL REFERENCES guild_war_matches(id),profile_id INTEGER NOT NULL,
       guild_id INTEGER NOT NULL,outcome TEXT NOT NULL,claimed_at INTEGER,
       PRIMARY KEY(match_id,profile_id))''',
    'CREATE INDEX IF NOT EXISTS guild_war_receipts_profile ON guild_war_receipts(profile_id,match_id)',
)


def initialize(*, recover=True):
    with storage.connection(write=True) as db:
        for sql in DDL:
            db.execute(sql)
        db.execute('INSERT OR IGNORE INTO guild_war_territories VALUES (?,NULL,0)', (TERRITORY,))
        # A process restart cannot restore RoomHub's authenticated live sockets.
        if recover:
            db.execute("UPDATE guild_war_matches SET phase='cancelled',ended_at=? WHERE phase='active'", (int(time.time()),))
            db.execute('DELETE FROM guild_war_enrollments')


def active_match(db, profile):
    for row in db.execute("SELECT * FROM guild_war_matches WHERE phase='active'"):
        if str(profile) in json.loads(row['roster']):
            return row
    return None


def require_mutable(db, profile):
    if active_match(db, profile):
        raise ValueError('Đội hình Chiến Guild đã khóa. Hãy chờ trận kết thúc hoặc bị hủy.')


def cancel(db, ident):
    """Use the caller's battle transaction; a completed result stays final."""
    db.execute("UPDATE guild_war_matches SET phase='cancelled',ended_at=? WHERE id=? AND phase='active'",
               (int(time.time()), ident))


def _member(db, profile):
    mine = guilds.member(db, profile)
    if mine is None:
        raise ValueError('Bạn cần tham gia Guild trước khi đăng ký Chiến Guild.')
    return mine


def _captain(db, profile, enrollment):
    guild = guilds.guild(db, enrollment['guild_id'])
    team = guilds.team(db, enrollment['team_id'])
    if not guild or not team or profile not in (guild['leader'], guild['vice'], team['leader']):
        raise ValueError('Chủ hội, phó hội hoặc đội trưởng mới được chốt đội hình.')


def _check_roster(db, enrollment):
    roster = json.loads(enrollment['roster'])
    if len(roster) != TEAM_SIZE or len(set(roster)) != TEAM_SIZE:
        raise ValueError('Đội cần đủ 5 thành viên để tìm đối thủ.')
    for profile in roster:
        mine = guilds.member(db, profile)
        if not mine or mine['guild'] != enrollment['guild_id'] or mine['team'] != enrollment['team_id']:
            raise ValueError('Thành viên đã đổi Guild/đội. Hãy đăng ký lại đội hình.')
        require_mutable(db, profile)
    return roster


def _reconcile(db, hub):
    for row in db.execute("SELECT id,room_id FROM guild_war_matches WHERE phase='active'").fetchall():
        if hub.room_data(row['room_id']) is None:
            db.execute("UPDATE guild_war_matches SET phase='cancelled',ended_at=? WHERE id=?",
                       (int(time.time()), row['id']))
    for row in db.execute('SELECT * FROM guild_war_enrollments WHERE ready=1').fetchall():
        try:
            roster = _check_roster(db, row)
            valid = all(hub.available(profile) for profile in roster)
        except ValueError:
            valid = False
        if not valid:
            db.execute('UPDATE guild_war_enrollments SET ready=0 WHERE guild_id=?', (row['guild_id'],))


def _match(db, hub):
    if db.execute("SELECT 1 FROM guild_war_matches WHERE phase='active'").fetchone():
        return None
    waiting = list(db.execute('SELECT * FROM guild_war_enrollments WHERE ready=1 ORDER BY created_at,guild_id'))
    if len(waiting) < 2:
        return None
    first, second = waiting[:2]
    left, right = _check_roster(db, first), _check_roster(db, second)
    ident = 'gw-' + uuid.uuid4().hex
    roster = {str(profile): dict(guild_id=row['guild_id'], team_id=row['team_id'], camp=camp)
              for row, players, camp in ((first, left, 1), (second, right, 2)) for profile in players}
    # Validate and acquire every authenticated peer under RoomHub's one lock.
    room = hub.create_guild_war(ident, left, right)
    try:
        db.execute('INSERT INTO guild_war_matches VALUES (?,?,?,?,?,?,?,?,?,?,?,NULL)',
                   (ident, room['room_id'], 'active', first['guild_id'], second['guild_id'],
                    first['team_id'], second['team_id'], json.dumps(roster), None, None, int(time.time())))
        db.execute('DELETE FROM guild_war_enrollments WHERE guild_id IN (?,?)',
                   (first['guild_id'], second['guild_id']))
    except BaseException:
        hub.close_room(room['room_id'], reason='guild_war_cancelled')
        raise
    return room['room_id']


def action(profile, value, *, hub=None):
    from multiplayer_rooms import HUB
    hub = HUB if hub is None else hub
    if not isinstance(value, dict) or set(value) - {'action', 'match_id'}:
        raise ValueError('Yêu cầu Chiến Guild không hợp lệ.')
    operation = value.get('action')
    if operation not in ('join', 'leave', 'ready', 'cancel', 'claim'):
        raise ValueError('Thao tác Chiến Guild không hợp lệ.')
    with _lock, storage.connection(write=True) as db:
        _reconcile(db, hub)
        if operation == 'claim':
            ident = value.get('match_id')
            if not isinstance(ident, str) or len(ident) > 64:
                raise ValueError('Mã trận không hợp lệ.')
            row = db.execute('SELECT 1 FROM guild_war_receipts WHERE match_id=? AND profile_id=?',
                             (ident, profile)).fetchone()
            if not row:
                raise ValueError('Bạn chưa có kết quả trong trận này.')
            db.execute('UPDATE guild_war_receipts SET claimed_at=COALESCE(claimed_at,?) WHERE match_id=? AND profile_id=?',
                       (int(time.time()), ident, profile))
        else:
            mine = _member(db, profile)
            require_mutable(db, profile)
            enrollment = db.execute('SELECT * FROM guild_war_enrollments WHERE guild_id=?', (mine['guild'],)).fetchone()
            if operation == 'join':
                if not hub.available(profile):
                    raise ValueError('Hãy vào sảnh và hủy hàng chờ/phòng khác trước khi đăng ký.')
                if enrollment and enrollment['team_id'] != mine['team']:
                    raise ValueError('Guild đã đăng ký đội khác. Hãy liên hệ chủ hội.')
                roster = json.loads(enrollment['roster']) if enrollment else []
                if profile not in roster:
                    if enrollment and enrollment['ready'] or len(roster) >= TEAM_SIZE:
                        raise ValueError('Đội đã chốt hoặc đủ 5 người.')
                    roster.append(profile)
                db.execute('INSERT INTO guild_war_enrollments VALUES (?,?,?,0,?) '
                           'ON CONFLICT(guild_id) DO UPDATE SET roster=excluded.roster',
                           (mine['guild'], mine['team'], json.dumps(roster), int(time.time())))
            elif not enrollment:
                raise ValueError('Guild chưa đăng ký đội hình.')
            elif operation == 'leave':
                roster = json.loads(enrollment['roster'])
                if profile not in roster:
                    raise ValueError('Bạn chưa đăng ký trong đội hình này.')
                roster.remove(profile)
                if roster:
                    db.execute('UPDATE guild_war_enrollments SET roster=?,ready=0 WHERE guild_id=?',
                               (json.dumps(roster), mine['guild']))
                else:
                    db.execute('DELETE FROM guild_war_enrollments WHERE guild_id=?', (mine['guild'],))
            else:
                _captain(db, profile, enrollment)
                if operation == 'cancel':
                    db.execute('DELETE FROM guild_war_enrollments WHERE guild_id=?', (mine['guild'],))
                else:
                    roster = _check_roster(db, enrollment)
                    if not all(hub.available(p) for p in roster):
                        raise ValueError('Cả 5 thành viên phải online ở sảnh và sẵn sàng.')
                    db.execute('UPDATE guild_war_enrollments SET ready=1 WHERE guild_id=?', (mine['guild'],))
    return status(profile, hub=hub)


def advance(hub):
    """Publish a selection only after its complete roster committed to SQLite."""
    room_id = None
    with _lock:
        try:
            with storage.connection(write=True) as db:
                _reconcile(db, hub)
                room_id = _match(db, hub)
            if room_id:
                hub.activate_guild_war(room_id)
        except BaseException:
            if room_id:
                hub.close_room(room_id, reason='guild_war_cancelled')
            raise


def status(profile, *, hub=None):
    from multiplayer_rooms import HUB
    hub = HUB if hub is None else hub
    advance(hub)
    with _lock, storage.connection() as db:
        mine = guilds.member(db, profile)
        enrollment = db.execute('SELECT * FROM guild_war_enrollments WHERE guild_id=?',
                                (mine['guild'],)).fetchone() if mine else None
        team = None
        if enrollment:
            team = dict(enrollment)
            team['roster'] = [dict(profile_id=p, name=guilds.state_for(db, p)['name'], online=hub.available(p))
                              for p in json.loads(team['roster'])]
            guild = guilds.guild(db, mine['guild'])
            native_team = guilds.team(db, enrollment['team_id'])
            team['can_ready'] = profile in (guild['leader'], guild['vice'], native_team['leader'])
        territory = dict(db.execute('SELECT * FROM guild_war_territories WHERE id=?', (TERRITORY,)).fetchone())
        owner = guilds.guild(db, territory['owner_guild']) if territory['owner_guild'] else None
        territory['owner_name'] = owner['name'] if owner else 'Chưa có chủ sở hữu'
        active = active_match(db, profile)
        history = [dict(row) for row in db.execute('''SELECT m.id,m.phase,m.guild_a,m.guild_b,m.winner,m.scores,
                   m.created_at,m.ended_at,r.outcome,r.claimed_at FROM guild_war_receipts r
                   JOIN guild_war_matches m ON m.id=r.match_id WHERE r.profile_id=?
                   ORDER BY m.ended_at DESC LIMIT 20''', (profile,))]
        recent = [dict(row) for row in db.execute('''SELECT id,phase,winner,scores,ended_at
                  FROM guild_war_matches ORDER BY created_at DESC,id DESC LIMIT 10''')]
        return dict(success=True, territory=territory, team=team, history=history, recent=recent,
                    guild_id=mine['guild'] if mine else None,
                    active=dict(id=active['id'],room_id=active['room_id']) if active else None,
                    rules=dict(team_size=TEAM_SIZE,map_id=7,target_score=1000,minutes=10,
                               schedule='Mở cả ngày để thử nghiệm',reward='Phần thưởng tiền/vật phẩm đang chờ duyệt'))


def validate_start(db, ident, states):
    row = db.execute("SELECT * FROM guild_war_matches WHERE id=? AND phase='active'", (ident,)).fetchone()
    if not row:
        raise ValueError('Lượt Chiến Guild đã bị hủy.')
    roster = json.loads(row['roster'])
    if set(map(int, roster)) != set(states):
        raise ValueError('Đội hình Chiến Guild đã thay đổi.')
    for profile, record in roster.items():
        mine = guilds.member(db, int(profile))
        state = states[int(profile)]
        if (not mine or mine['guild'] != record['guild_id'] or mine['team'] != record['team_id']
                or state['room']['camp'] != record['camp']):
            raise ValueError('Thành viên Chiến Guild đã đổi đội hoặc Guild.')


def settle(db, ident, states, arena):
    row = db.execute('SELECT * FROM guild_war_matches WHERE id=?', (ident,)).fetchone()
    if not row or row['phase'] == 'completed':
        return
    if row['phase'] != 'active' or not arena.pk['finished']:
        raise ValueError('Trận Chiến Guild chưa có kết quả hợp lệ.')
    roster = json.loads(row['roster'])
    if set(map(int, roster)) != set(states):
        raise ValueError('Kết quả không khớp đội hình Chiến Guild.')
    winner = arena.pk['winner']
    guild = row['guild_a'] if winner == 1 else row['guild_b'] if winner == 2 else None
    ended = int(time.time())
    db.execute("UPDATE guild_war_matches SET phase='completed',winner=?,scores=?,ended_at=? WHERE id=?",
               (guild, json.dumps(arena.pk['scores']), ended, ident))
    if guild is not None:
        db.execute('UPDATE guild_war_territories SET owner_guild=?,updated_at=? WHERE id=?', (guild, ended, TERRITORY))
    for profile, record in roster.items():
        outcome = 'draw' if not winner else 'win' if winner == record['camp'] else 'loss'
        db.execute('INSERT OR IGNORE INTO guild_war_receipts VALUES (?,?,?,?,NULL)',
                   (ident, int(profile), record['guild_id'], outcome))


def team_results(db, team_id):
    rows = list(db.execute("SELECT team_a,team_b,winner,guild_a,guild_b FROM guild_war_matches WHERE phase='completed' AND (team_a=? OR team_b=?)",
                           (team_id, team_id)))
    wins = sum(r['winner'] == (r['guild_a'] if r['team_a'] == team_id else r['guild_b']) for r in rows)
    losses = sum(r['winner'] is not None and r['winner'] != (r['guild_a'] if r['team_a'] == team_id else r['guild_b']) for r in rows)
    return dict(score=3*wins+len(rows)-wins-losses,wins=wins,loses=losses)


def handle(handler, store):
    session = store.session_from_cookie(handler._cookie())
    if not session:
        return handler._json(401, dict(success=False,message='Vui lòng đăng nhập.'))
    try:
        import characters
        profile = characters.for_username(session['username'])
        if handler.command == 'POST':
            origin = handler.headers.get('Origin')
            if origin and urlparse(origin).netloc != handler.headers.get('Host'):
                return handler._json(403, dict(success=False,message='Nguồn yêu cầu không hợp lệ.'))
            value = action(profile, handler._read_json())
        else:
            value = status(profile)
        return handler._json(200, value)
    except (ValueError, KeyError) as exc:
        return handler._json(400, dict(success=False,message=str(exc)))
