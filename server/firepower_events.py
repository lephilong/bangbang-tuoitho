"""Source firepower modifiers, authenticated 5v5 queue and durable trial awards.

No public action submits scores, participants, tank ownership or rewards.
Queue membership is volatile and scoped to the current native connection.
"""
from collections import OrderedDict
from datetime import datetime
from functools import lru_cache
import json
from pathlib import Path
import re
import threading
import weakref
from urllib.parse import urlparse

import character_progress
import mail_rewards
from mail_rewards import RewardError
import netzone_events as events
import offline_mail
import storage

_lock = threading.RLock()
_queues = weakref.WeakKeyDictionary()  # Isolated RoomHub instances never share or retain QA players.


@lru_cache(maxsize=1)
def catalog():
    return json.loads(Path(__file__).with_name('firepower_catalog.json').read_text(encoding='utf-8'))


def now():
    import source_campaigns
    return source_campaigns.now()


def initialize():
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_fire_requests(profile_id INTEGER NOT NULL,operation_id TEXT NOT NULL,request TEXT NOT NULL,receipt TEXT NOT NULL,PRIMARY KEY(profile_id,operation_id))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_fire_awards(profile_id INTEGER NOT NULL,match_uuid TEXT NOT NULL,event_id INTEGER NOT NULL,day TEXT NOT NULL,rewards TEXT NOT NULL,terms TEXT NOT NULL,created_at INTEGER NOT NULL,mail_id TEXT,attempted_at INTEGER,PRIMARY KEY(profile_id,match_uuid))')
        db.execute('CREATE INDEX IF NOT EXISTS bb_fire_awards_day ON bb_fire_awards(profile_id,day)')


def window(stamp):
    local = datetime.fromtimestamp(stamp, events.VN)
    # AS3 bit zero is Sunday, Python weekday zero is Monday.
    if not catalog()['dayMask'] & (1 << ((local.weekday() + 1) % 7)):
        return None
    minute = local.hour * 60 + local.minute
    return next((w for w in catalog()['windows'] if w['startMinute'] <= minute < w['startMinute'] + 60), None)


def _owned(db, ident):
    from bot_setup import AI_TANKS
    return {r['tank_id']: r for row in db.execute('SELECT data FROM garage WHERE profile_id=? ORDER BY ordinal', (ident,))
            if (r := json.loads(row[0])).get('cont_type', 0) == 0 and r['tank_id'] in AI_TANKS}


def _eligible(db, ident):
    row = db.execute('SELECT state FROM worlds WHERE profile_id=?', (ident,)).fetchone()
    if not row:
        raise ValueError('Không tìm thấy nhân vật.')
    with storage.for_profile(ident):
        level = character_progress.snapshot(db, json.loads(row[0]))['level']
    tanks = _owned(db, ident)
    if level < 8:
        raise ValueError('Hỏa lực yêu cầu nhân vật cấp 8.')
    if len(tanks) < 5:
        raise ValueError('Hỏa lực cần ít nhất 5 tank vĩnh viễn khác nhau.')
    return tanks


def _queue(hub, stamp):
    queue = _queues.setdefault(hub, OrderedDict())
    current = window(stamp)
    for ident, entry in list(queue.items()):
        token = hub.firepower_candidate(ident)
        if (not current or entry['event'] != current['id'] or stamp - entry['at'] >= catalog()['queueSeconds']
                or not token or token['generation'] != entry['generation']):
            queue.pop(ident, None)
    return queue


def _match(db, hub, queue, stamp):
    # Re-read ownership/level before acquiring seats. A changed profile is
    # removed without preventing nine valid players from continuing to wait.
    candidates = []
    for ident in list(queue):
        try:
            tanks = _eligible(db, ident)
        except ValueError:
            queue.pop(ident, None)
            continue
        candidates.append((ident, tanks))
        if len(candidates) == 10:
            break
    if len(candidates) < 10:
        return None
    initial, used = {}, {1: set(), 2: set()}
    for index, (ident, tanks) in enumerate(candidates):
        camp = 1 if index < 5 else 2
        peer = hub.firepower_candidate(ident)
        if not peer:
            queue.pop(ident, None)
            return None
        preferred = peer['tank_id']
        tank = next(t for t in sorted(tanks, key=lambda t: (t != preferred, t)) if t not in used[camp])
        initial[str(ident)] = tank
        used[camp].add(tank)
    profiles = [ident for ident, _ in candidates]
    # Keep UI/provenance text out of all ten per-player battle checkpoints.
    terms = json.loads(events._json({k: catalog()[k] for k in
        ('mapId', 'minimumSeconds', 'dailyLimit', 'rewards', 'modifiers')}))
    config = dict(map_id=terms['mapId'], mode=1, room_type=2, firepower=dict(
        eventId=window(stamp)['id'], terms=terms, initialTanks=initial), name='Hỏa lực · 5v5')
    room = hub.create_firepower([(i, queue[i]['generation']) for i in profiles], config)
    try:
        hub.activate_firepower(room['room_id'])
    except BaseException:
        hub.close_room(room['room_id'], reason='firepower_start_failed')
        raise
    for ident in profiles:
        queue.pop(ident, None)
    return room['room_id']


def action(profile, request, *, hub=None):
    from multiplayer_rooms import HUB
    hub = HUB if hub is None else hub
    if not isinstance(request, dict) or set(request) != {'action', 'operationId'} or request['action'] not in ('join', 'cancel'):
        raise ValueError('Thao tác Hỏa lực không hợp lệ.')
    operation = request['operationId']
    if not isinstance(operation, str) or not re.fullmatch(r'[A-Za-z0-9_-]{8,100}', operation):
        raise ValueError('Mã thao tác không hợp lệ.')
    encoded = events._json(request)
    with _lock, storage.connection(write=True) as db:
        old = db.execute('SELECT request,receipt FROM bb_fire_requests WHERE profile_id=? AND operation_id=?', (profile, operation)).fetchone()
        if old:
            if old['request'] != encoded:
                raise ValueError('Mã thao tác đã dùng cho yêu cầu khác.')
            receipt = json.loads(old['receipt'])
        else:
            stamp = now()
            queue = _queue(hub, stamp)
            if request['action'] == 'cancel':
                queue.pop(profile, None)
                message = 'Đã hủy tìm trận Hỏa lực. Trận đã ghép cần rời trong màn hình chọn tank.'
            else:
                if not window(stamp):
                    raise ValueError('Hỏa lực mở Thứ Ba/Năm/Bảy, 12–13h và 17–18h (VN).')
                _eligible(db, profile)
                peer = hub.firepower_candidate(profile)
                if not peer:
                    raise ValueError('Cần kết nối game và đứng ở sảnh; hãy hủy tìm rank/phòng khác trước.')
                queue.setdefault(profile, dict(generation=peer['generation'], at=stamp, event=window(stamp)['id']))
                _match(db, hub, queue, stamp)
                message = 'Đã đăng ký Hỏa lực. Đủ 10 người thật sẽ mở chọn tank, không ghép bot.'
            receipt = dict(operationId=operation, message=message, rewards=[], awards=[])
            db.execute('INSERT INTO bb_fire_requests VALUES(?,?,?,?)', (profile, operation, encoded, events._json(receipt)))
    return dict(success=True, receipt=receipt, status=status(profile, hub=hub))


def validate_start(db, room, states, stamp):
    """Called by the arena owner too, never trust only HTTP/selection validation."""
    context = room.get('firepower')
    if not context:
        return None
    current = window(stamp)
    if not current or context['eventId'] != current['id'] or len(states) != 10:
        raise ValueError('Phiên Hỏa lực đã đóng hoặc đội hình chưa đủ 10 người.')
    camps = {1: set(), 2: set()}
    counts = {1: 0, 2: 0}
    for ident, state in states.items():
        tanks = _eligible(db, ident)
        camp, tank = state['room']['camp'], state['tank_id']
        if camp not in camps or tank not in tanks or tank in camps[camp]:
            raise ValueError('Đồng đội Hỏa lực phải chọn tank vĩnh viễn khác nhau.')
        camps[camp].add(tank)
        counts[camp] += 1
    if counts != {1: 5, 2: 5} or room.get('map_id') != context['terms']['mapId']:
        raise ValueError('Cấu hình trận Hỏa lực không hợp lệ.')
    return dict(eventId=current['id'], terms=context['terms'], startedAt=stamp,
                day=datetime.fromtimestamp(stamp, events.VN).strftime('%Y-%m-%d'),
                participants=sorted(states))


def record(db, profile, state, arena, summary):
    context = state['battle'].get('firepower')
    if (not context or profile not in context['participants'] or not arena.pk['finished'] or summary['forfeit']
            or not state['battle'].get('entered') or summary['duration'] < context['terms']['minimumSeconds']
            or summary['started_at'] != context['startedAt']):
        return
    # A quitter/non-loader cannot help the other nine farm an event reward.
    for peer in arena.human_states.values():
        if not peer['battle'].get('entered') or peer['battle'].get('forfeit') or peer.get('multiplayer_left'):
            return
    count = db.execute('SELECT count(*) FROM bb_fire_awards WHERE profile_id=? AND day=?', (profile, context['day'])).fetchone()[0]
    if count >= context['terms']['dailyLimit']:
        return
    rewards = context['terms']['rewards']
    mail_rewards.normalize(rewards, mail_rewards.catalog(db))
    db.execute('INSERT OR IGNORE INTO bb_fire_awards(profile_id,match_uuid,event_id,day,rewards,terms,created_at) VALUES(?,?,?,?,?,?,?)',
               (profile, summary['match_uuid'], context['eventId'], context['day'], events._json(rewards), events._json(context['terms']), summary['ended_at']))


def maintain(db, stamp):
    changed = set()
    for row in db.execute('SELECT * FROM bb_fire_awards WHERE mail_id IS NULL ORDER BY COALESCE(attempted_at,0),created_at,profile_id LIMIT 20').fetchall():
        key = (row['profile_id'], row['match_uuid'])
        db.execute('UPDATE bb_fire_awards SET attempted_at=? WHERE profile_id=? AND match_uuid=?', (stamp, *key))
        db.execute('SAVEPOINT fire_mail')
        try:
            with storage.for_profile(row['profile_id']):
                result = offline_mail.deliver_system(db, row['profile_id'], 'Hỏa lực · ' + row['day'],
                    'Quà cố định theo cấu hình riêng kỳ thử nghiệm. Trận 5v5 đủ điều kiện, không đổi điểm rank.',
                    json.loads(row['rewards']), 'fire-' + row['match_uuid'] + '-' + str(row['profile_id']))
            db.execute('UPDATE bb_fire_awards SET mail_id=? WHERE profile_id=? AND match_uuid=?', (result['mail_id'], *key))
            db.execute('RELEASE fire_mail')
            changed.add(row['profile_id'])
        except RewardError as exc:
            db.execute('ROLLBACK TO fire_mail')
            db.execute('RELEASE fire_mail')
            if exc.code not in ('mailbox_full', 'recipient_deleted', 'recipient_missing'):
                raise
    return changed


def status(profile, *, hub=None):
    from multiplayer_rooms import HUB
    import source_campaigns as game
    hub = HUB if hub is None else hub
    stamp, c = now(), catalog()
    with _lock, storage.connection() as db:
        queue = _queue(hub, stamp)
        entry = queue.get(profile)
        try:
            tanks = _eligible(db, profile)
            eligible, reason = True, ''
        except ValueError as exc:
            tanks, eligible, reason = {}, False, str(exc)
        allowed = game.available(db)
        rows = list(db.execute('SELECT * FROM bb_fire_awards WHERE profile_id=? ORDER BY created_at DESC,match_uuid DESC LIMIT 15', (profile,)))
        day = datetime.fromtimestamp(stamp, events.VN).strftime('%Y-%m-%d')
        count = db.execute('SELECT count(*) FROM bb_fire_awards WHERE profile_id=? AND day=?', (profile, day)).fetchone()[0]
        return dict(success=True, profileId=profile, serverNow=stamp, active=bool(window(stamp)), eligible=eligible, reason=reason,
            connected=hub.firepower_candidate(profile) is not None, permanentTanks=len(tanks),
            queued=entry is not None, queueCount=len(queue), required=10, expiresAt=entry['at'] + c['queueSeconds'] if entry else None,
            dailyRemaining=max(0, c['dailyLimit'] - count), rules=c['rules'], source=c['source'], local=c['local'],
            rewards=game.public_rewards(c['rewards'], allowed),
            history=[dict(day=r['day'], eventId=r['event_id'], delivered=bool(r['mail_id']), rewards=game.public_rewards(json.loads(r['rewards']), allowed)) for r in rows])


def handle(handler, store):
    session = store.session_from_cookie(handler._cookie())
    if not session:
        return handler._json(401, dict(success=False, message='Vui lòng đăng nhập.'))
    try:
        import characters
        profile = characters.for_username(session['username'])
        if handler.command == 'POST':
            origin = handler.headers.get('Origin')
            if origin and urlparse(origin).netloc != handler.headers.get('Host'):
                return handler._json(403, dict(success=False, message='Nguồn yêu cầu không hợp lệ.'))
            result = action(profile, handler._read_json())
        else:
            result = status(profile)
        return handler._json(200, result)
    except ValueError as exc:
        return handler._json(400, dict(success=False, message=str(exc)))
