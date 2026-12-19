"""Scheduled individual-score / fireball matches with explicit trial policies.

Only authenticated native peers are acquired. HTTP never supplies a roster,
outcome, score, award, tank entitlement, weekly selection or battle coefficients.
"""
from collections import OrderedDict
from datetime import datetime, timedelta
from functools import lru_cache
import json
from pathlib import Path
import random
import re
import threading
from urllib.parse import parse_qs, urlparse
import weakref

import character_progress
import mail_rewards
from mail_rewards import RewardError
import netzone_events as events
import offline_mail
import storage

_lock = threading.RLock()
_queues = weakref.WeakKeyDictionary()


@lru_cache(maxsize=1)
def catalog():
    return json.loads(Path(__file__).with_name('arena_events_catalog.json').read_text(encoding='utf-8'))


@lru_cache(maxsize=1)
def tank_pool():
    # Copied verbatim from the existing native TankActParam table, then
    # restricted to handlers already implemented by this server.
    return json.loads(Path(__file__).with_name('arena_fireball_tanks.json').read_text(encoding='utf-8'))


def now():
    import source_campaigns
    return source_campaigns.now()


def initialize():
    with storage.connection(write=True) as db:
        for sql in (
            'CREATE TABLE IF NOT EXISTS bb_arena_requests(profile_id INTEGER NOT NULL,operation_id TEXT NOT NULL,request TEXT NOT NULL,receipt TEXT NOT NULL,PRIMARY KEY(profile_id,operation_id))',
            'CREATE TABLE IF NOT EXISTS bb_arena_weeks(week TEXT PRIMARY KEY,tanks TEXT NOT NULL,created_at INTEGER NOT NULL)',
            'CREATE TABLE IF NOT EXISTS bb_arena_awards(profile_id INTEGER NOT NULL,match_uuid TEXT NOT NULL,mode TEXT NOT NULL,event_id INTEGER NOT NULL,day TEXT NOT NULL,rank INTEGER NOT NULL,points INTEGER NOT NULL,rewards TEXT NOT NULL,exp INTEGER NOT NULL,terms TEXT NOT NULL,created_at INTEGER NOT NULL,mail_id TEXT,attempted_at INTEGER,PRIMARY KEY(profile_id,match_uuid))',
            'CREATE INDEX IF NOT EXISTS bb_arena_awards_day ON bb_arena_awards(profile_id,mode,day)',
            'CREATE TABLE IF NOT EXISTS bb_comp_mail_exp(mail_id TEXT PRIMARY KEY,profile_id INTEGER NOT NULL,amount INTEGER NOT NULL)',
        ):
            db.execute(sql)


def week_key(stamp):
    local = datetime.fromtimestamp(stamp, events.VN)
    return (local - timedelta(days=local.weekday())).strftime('%Y-%m-%d')


def weekly_tanks(db, stamp, *, rng=None):
    key = week_key(stamp)
    old = db.execute('SELECT tanks FROM bb_arena_weeks WHERE week=?', (key,)).fetchone()
    if old:
        return json.loads(old[0])
    rng = rng or random.SystemRandom()
    from bot_setup import AI_TANKS
    selected = []
    for kind, count in catalog()['fireball']['weeklyKindCounts'].items():
        pool = [r for r in tank_pool() if r['kind'] == int(kind) and r['tank'] in AI_TANKS and r['weight'] > 0]
        if len(pool) < count:
            raise ValueError('Thiếu loại tank trong bảng chọn Bóng lửa.')
        for _ in range(count):
            draw = rng.randrange(sum(r['weight'] for r in pool))
            for row in pool:
                draw -= row['weight']
                if draw < 0:
                    selected.append(row['tank'])
                    pool.remove(row)
                    break
    if len(selected) != 8 or len(set(selected)) != 8:
        raise ValueError('Danh sách tuần không đủ 8 tank riêng biệt.')
    db.execute('INSERT INTO bb_arena_weeks VALUES(?,?,?)', (key, events._json(selected), stamp))
    return selected


def window(mode, stamp):
    local = datetime.fromtimestamp(stamp, events.VN)
    minute, day = local.hour * 60 + local.minute, 1 << ((local.weekday() + 1) % 7)
    return next((w for w in catalog()[mode]['windows'] if w['dayMask'] & day and w['startMinute'] <= minute < w['startMinute'] + 60), None)


def _owned(db, profile):
    import firepower_events
    return firepower_events._owned(db, profile)


def eligible(db, profile, mode, stamp, *, roster=None):
    row = db.execute('SELECT state FROM worlds WHERE profile_id=?', (profile,)).fetchone()
    if not row:
        raise ValueError('Không tìm thấy nhân vật.')
    with storage.for_profile(profile):
        level = character_progress.snapshot(db, json.loads(row[0]))['level']
    if level < catalog()[mode]['minimumLevel']:
        raise ValueError('Cần nhân vật cấp ' + str(catalog()[mode]['minimumLevel']) + '.')
    owned = _owned(db, profile)
    allowed = set(roster if roster is not None else weekly_tanks(db, stamp)) if mode == 'fireball' else set(owned)
    owned = {k: r for k, r in owned.items() if k in allowed}
    if not owned:
        raise ValueError('Cần sở hữu vĩnh viễn ít nhất một tank trong danh sách Bóng lửa tuần này.' if mode == 'fireball' else 'Cần một tank vĩnh viễn đã hỗ trợ.')
    return owned


def _queue(hub, mode, stamp):
    all_modes = _queues.setdefault(hub, {})
    queue = all_modes.setdefault(mode, OrderedDict())
    current, cfg = window(mode, stamp), catalog()[mode]
    for profile, entry in list(queue.items()):
        peer = hub.firepower_candidate(profile)
        if (not current or current['id'] != entry['event'] or stamp - entry['at'] >= cfg['queueSeconds']
                or not peer or peer['generation'] != entry['generation']):
            queue.pop(profile, None)
    return queue


def choose_happy_map():
    pool=catalog()['happy']['mapPool']
    return random.SystemRandom().choices(pool,weights=[r['weight'] for r in pool],k=1)[0]


def _match(db, hub, mode, stamp):
    queue, cfg = _queue(hub, mode, stamp), catalog()[mode]
    if len(queue) < cfg['minimumPlayers']:
        return
    if len(queue) < cfg['maximumPlayers'] and stamp - next(iter(queue.values()))['at'] < cfg['matchWaitSeconds']:
        return
    selected_map=choose_happy_map() if mode=='happy' else None
    maximum=selected_map['maximumPlayers'] if selected_map else cfg['maximumPlayers']
    roster = weekly_tanks(db, stamp) if mode == 'fireball' else []
    initial, candidates = {}, []
    for profile in list(queue):
        try:
            owned = eligible(db, profile, mode, stamp, roster=roster)
        except ValueError:
            queue.pop(profile, None)
            continue
        peer = hub.firepower_candidate(profile)
        if not peer:
            queue.pop(profile, None)
            continue
        preferred = peer['tank_id']
        initial[str(profile)] = preferred if preferred in owned else min(owned)
        candidates.append((profile, queue[profile]['generation']))
        if len(candidates) == maximum:
            break
    if len(candidates) < cfg['minimumPlayers']:
        return
    excluded = {'rules', 'source', 'local', 'windows', 'minimumLevel', 'queueSeconds', 'matchWaitSeconds'}
    terms = json.loads(events._json({k: v for k, v in cfg.items() if k not in excluded}))
    if selected_map:terms.update(mapId=selected_map['id'],maximumPlayers=maximum)
    context = dict(mode=mode, eventId=window(mode, stamp)['id'], terms=terms,
                   initialTanks=initial, weeklyTanks=roster, week=week_key(stamp))
    config = dict(map_id=terms['mapId'], mode=1, room_type=2, arena_event=context,
                  name='Vui vẻ · Cá nhân' if mode == 'happy' else 'Bóng lửa · Arena thử nghiệm')
    room = hub.create_arena_event(candidates, config)
    try:
        hub.activate_arena_event(room['room_id'])
    except BaseException:
        hub.close_room(room['room_id'], reason='arena_event_start_failed')
        raise
    for profile, _ in candidates:
        queue.pop(profile, None)


def advance(hub=None):
    from multiplayer_rooms import HUB
    hub = HUB if hub is None else hub
    with _lock, storage.connection(write=True) as db:
        stamp = now()
        for mode in ('happy', 'fireball'):
            _match(db, hub, mode, stamp)


def action(profile, request, *, hub=None):
    from multiplayer_rooms import HUB
    hub = HUB if hub is None else hub
    if (not isinstance(request, dict) or set(request) != {'action', 'mode', 'operationId'}
            or request['mode'] not in ('happy', 'fireball') or request['action'] not in ('join', 'cancel')):
        raise ValueError('Thao tác sự kiện đấu trường không hợp lệ.')
    operation, mode = request['operationId'], request['mode']
    if not isinstance(operation, str) or not re.fullmatch(r'[A-Za-z0-9_-]{8,100}', operation):
        raise ValueError('Mã thao tác không hợp lệ.')
    encoded = events._json(request)
    with _lock, storage.connection(write=True) as db:
        old = db.execute('SELECT request,receipt FROM bb_arena_requests WHERE profile_id=? AND operation_id=?', (profile, operation)).fetchone()
        if old:
            if old['request'] != encoded:
                raise ValueError('Mã thao tác đã dùng cho yêu cầu khác.')
            receipt = json.loads(old['receipt'])
        else:
            stamp = now()
            queue = _queue(hub, mode, stamp)
            if request['action'] == 'cancel':
                queue.pop(profile, None)
                message = 'Đã hủy tìm trận. Phòng đã ghép cần rời trong màn hình chọn tank.'
            else:
                if not window(mode, stamp):
                    raise ValueError('Sự kiện đang ngoài giờ mở (giờ Việt Nam).')
                eligible(db, profile, mode, stamp)
                peer = hub.firepower_candidate(profile)
                if not peer:
                    raise ValueError('Cần có kết nối game và đứng ở sảnh; hủy tìm rank hoặc rời phòng khác trước.')
                other = 'happy' if mode == 'fireball' else 'fireball'
                _queue(hub, other, stamp).pop(profile, None)
                queue.setdefault(profile, dict(at=stamp, event=window(mode, stamp)['id'], generation=peer['generation']))
                _match(db, hub, mode, stamp)
                message = 'Đã tìm trận. Đủ ít nhất 2 người, máy chủ chờ gom người rồi mở chọn tank; không ghép bot.'
            receipt = dict(operationId=operation, message=message, rewards=[], awards=[])
            db.execute('INSERT INTO bb_arena_requests VALUES(?,?,?,?)', (profile, operation, encoded, events._json(receipt)))
    return dict(success=True, receipt=receipt, status=status(profile, mode, hub=hub))


def validate_start(db, room, states, stamp):
    context = room.get('arena_event')
    if not context:
        return None
    mode, terms = context['mode'], context['terms']
    current = window(mode, stamp)
    if (not current or context['eventId'] != current['id'] or room['map_id'] != terms['mapId']
            or not terms['minimumPlayers'] <= len(states) <= terms['maximumPlayers']):
        raise ValueError('Phiên sự kiện đã đóng hoặc đội hình không hợp lệ.')
    camps = {1: 0, 2: 0}
    for profile, state in states.items():
        tanks = eligible(db, profile, mode, stamp, roster=context['weeklyTanks'])
        camp = state['room']['camp']
        if camp not in camps or state['tank_id'] not in tanks:
            raise ValueError('Tank hoặc vị trí không thuộc đội hình đã xác thực.')
        camps[camp] += 1
    if not all(1 <= n <= 5 for n in camps.values()):
        raise ValueError('Đội hình cần có người ở cả hai nhóm vận chuyển.')
    return dict(mode=mode, eventId=current['id'], terms=terms, startedAt=stamp,
                participants={str(p): s['multiplayer_object_id'] for p, s in states.items()},
                day=datetime.fromtimestamp(stamp, events.VN).strftime('%Y-%m-%d'))


def record(db, states, arena):
    context = arena.state['battle'].get('arena_event')
    if not context or not arena.pk['finished'] or arena.pk.get('elapsed', 0) < context['terms']['minimumSeconds']:
        return
    if set(map(int, context['participants'])) != set(states):
        raise ValueError('Quyết toán không khớp đội hình sự kiện.')
    if any(not s['battle'].get('entered') or s['battle'].get('forfeit') or s.get('multiplayer_left') for s in states.values()):
        return
    mode, terms = context['mode'], context['terms']
    from arena_mode_rules import score_order
    order = score_order(arena) if mode == 'happy' else []
    for profile, state in states.items():
        ident = state['battle']['match_uuid']
        if db.execute('SELECT 1 FROM bb_arena_awards WHERE profile_id=? AND match_uuid=?', (profile, ident)).fetchone():
            continue
        count = db.execute('SELECT count(*) FROM bb_arena_awards WHERE profile_id=? AND mode=? AND day=?', (profile, mode, context['day'])).fetchone()[0]
        if count >= terms['dailyLimit']:
            continue
        actor = arena.actors[context['participants'][str(profile)]]
        points = arena.pk['arena_event']['points'][actor.id] if mode == 'happy' else 0
        rank = order.index(actor.id) + 1 if mode == 'happy' and points>0 else 0
        quantity = terms['rankQuantities'][min(rank-1,3) if rank else 3] if mode == 'happy' else 20
        rewards = [dict(kind='item', id=3000052, quantity=quantity), dict(kind='item', id=3000001, quantity=quantity)]
        exp = terms['dailyExp'][count] if mode == 'happy' else 0
        if mode == 'happy':
            rewards.append(dict(kind='currency', id='golden', quantity=terms['dailySilver'][count]))
        mail_rewards.normalize(rewards, mail_rewards.catalog(db))
        db.execute('INSERT INTO bb_arena_awards(profile_id,match_uuid,mode,event_id,day,rank,points,rewards,exp,terms,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
                   (profile, ident, mode, context['eventId'], context['day'], rank, points, events._json(rewards), exp, events._json(terms), now()))


def maintain(db, stamp):
    changed = set()
    for row in db.execute('SELECT * FROM bb_arena_awards WHERE mail_id IS NULL ORDER BY COALESCE(attempted_at,0),created_at,profile_id LIMIT 20').fetchall():
        key = row['profile_id'], row['match_uuid']
        db.execute('UPDATE bb_arena_awards SET attempted_at=? WHERE profile_id=? AND match_uuid=?', (stamp, *key))
        db.execute('SAVEPOINT arena_mail')
        try:
            title = ('Vui vẻ · ' + ('Hạng '+str(row['rank']) if row['rank'] else 'Không hạng')) if row['mode'] == 'happy' else 'Bóng lửa · Arena thử nghiệm'
            with storage.for_profile(row['profile_id']):
                delivered = offline_mail.deliver_system(db, row['profile_id'], title,
                    'Trận đủ điều kiện đã hoàn tất. Phần quà và luật riêng được công bố tại bảng sự kiện; EXP (nếu có) nhận cùng thư.',
                    json.loads(row['rewards']), 'ae-' + row['match_uuid'] + '-' + str(row['profile_id']))
            if row['exp']:
                db.execute('INSERT OR IGNORE INTO bb_comp_mail_exp VALUES(?,?,?)', (delivered['mail_id'], row['profile_id'], row['exp']))
            db.execute('UPDATE bb_arena_awards SET mail_id=? WHERE profile_id=? AND match_uuid=?', (delivered['mail_id'], *key))
            db.execute('RELEASE arena_mail')
            changed.add(row['profile_id'])
        except RewardError as exc:
            db.execute('ROLLBACK TO arena_mail')
            db.execute('RELEASE arena_mail')
            if exc.code not in ('mailbox_full', 'recipient_deleted', 'recipient_missing'):
                raise
    return changed


def status(profile, mode='happy', *, hub=None):
    from multiplayer_rooms import HUB
    import source_campaigns as game
    from bot_setup import AI_TANKS
    if mode not in ('happy', 'fireball'):
        raise ValueError('Chế độ không hợp lệ.')
    hub = HUB if hub is None else hub
    advance(hub)
    with _lock, storage.connection(write=True) as db:
        stamp, cfg = now(), catalog()[mode]
        queue = _queue(hub, mode, stamp)
        try:
            owned = eligible(db, profile, mode, stamp)
            ok, reason = True, ''
        except ValueError as exc:
            owned, ok, reason = {}, False, str(exc)
        allowed = game.available(db)
        day = datetime.fromtimestamp(stamp, events.VN).strftime('%Y-%m-%d')
        count = db.execute('SELECT count(*) FROM bb_arena_awards WHERE profile_id=? AND mode=? AND day=?', (profile, mode, day)).fetchone()[0]
        weekly = weekly_tanks(db, stamp) if mode == 'fireball' else []
        history = []
        for row in db.execute('SELECT * FROM bb_arena_awards WHERE profile_id=? AND mode=? ORDER BY created_at DESC,match_uuid DESC LIMIT 15', (profile, mode)):
            history.append(dict(day=row['day'], rank=row['rank'], points=row['points'], exp=row['exp'], delivered=bool(row['mail_id']), rewards=game.public_rewards(json.loads(row['rewards']), allowed)))
        preview = [dict(rank=i+1, rewards=game.public_rewards([dict(kind='item',id=3000052,quantity=q),dict(kind='item',id=3000001,quantity=q)],allowed)) for i,q in enumerate(cfg['rankQuantities'])] if mode == 'happy' else []
        return dict(success=True, profileId=profile, mode=mode, serverNow=stamp, active=bool(window(mode,stamp)),
            eligible=ok, reason=reason, connected=hub.firepower_candidate(profile) is not None,
            queued=profile in queue, queueCount=len(queue), minimumPlayers=cfg['minimumPlayers'], maximumPlayers=cfg['maximumPlayers'],
            queueExpiresAt=queue[profile]['at']+cfg['queueSeconds'] if profile in queue else None,
            rules=cfg['rules'], source=cfg['source'], local=cfg['local'], dailyRemaining=max(0,cfg['dailyLimit']-count), history=history, rankRewards=preview,
            weeklyTanks=[dict(id=i,name=AI_TANKS[i],owned=i in owned) for i in weekly], week=week_key(stamp),
            dailyBonus=[dict(silver=silver,exp=exp) for silver,exp in zip(cfg.get('dailySilver',[]),cfg.get('dailyExp',[]))])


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
            query = parse_qs(urlparse(handler.path).query)
            result = status(profile, query.get('mode', ['happy'])[0])
        return handler._json(200, result)
    except ValueError as exc:
        return handler._json(400, dict(success=False, message=str(exc)))
