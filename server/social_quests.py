"""Bang Bang Private — Live Chat, Inventory Sort, Daily Quests & Friends API."""
from __future__ import annotations

from collections import deque
from datetime import datetime, timezone, timedelta
import json
import struct
import threading
import time

import cosmetic_shop
import inventory
import offline_mail
import pve_stamina
import storage
import account_lifecycle
import characters

VN_TZ = timezone(timedelta(hours=7))

_chat_lock = threading.Lock()
_chat_channels: dict[str, deque] = {}
_chat_seq = 0

_pkt_lock = threading.Lock()
_pending_packets: dict[int, list[tuple[int, bytes]]] = {}

QUESTS = [
    {
        "id": "daily_checkin",
        "title": "Điểm danh hàng ngày",
        "desc": "Đăng nhập vào sảnh game hôm nay để nhận tiếp tế mỗi ngày.",
        "daily": True,
        "rewards": {"cash": 500, "gift": 1000, "golden": 1000, "thew": 100},
    },
    {
        "id": "starter_gift",
        "title": "Quà Tân Thủ đặc biệt",
        "desc": "Quà khởi nghiệp giúp nâng cấp Tank, quay Tinh thể và mua sắm.",
        "daily": False,
        "rewards": {"cash": 5000, "gift": 5000, "golden": 5000, "thew": 100},
    },
    {
        "id": "tank_collector",
        "title": "Nhà sưu tầm Chiến Xa",
        "desc": "Sở hữu ít nhất 3 Tank trong kho hoặc nâng cấp Tank.",
        "daily": False,
        "rewards": {"cash": 1000, "gift": 1000, "golden": 2000, "thew": 0},
    },
    {
        "id": "crystal_builder",
        "title": "Nghệ nhân Tinh Thể",
        "desc": "Lắp ít nhất 1 viên Tinh thể vào Bảng tinh thể và lưu bảng.",
        "daily": False,
        "rewards": {"cash": 600, "gift": 2000, "golden": 500, "thew": 0},
    },
    {
        "id": "pve_explorer",
        "title": "Chinh phục Phụ Bản PvE",
        "desc": "Hoàn thành ít nhất 1 ải PvE đơn trong hôm nay để nhận thưởng.",
        "daily": True,
        "rewards": {"cash": 800, "gift": 1500, "golden": 500, "thew": 50},
    },
    {
        "id": "arena_boss",
        "title": "Chiến binh Đấu Trường & Boss",
        "desc": "Hoàn thành 1 trận PK/Xếp hạng hoặc gây sát thương Boss Thế Giới trong hôm nay.",
        "daily": True,
        "rewards": {"cash": 1200, "gift": 1000, "golden": 1500, "thew": 50},
    },
]


def _vn_day_key() -> str:
    return datetime.now(VN_TZ).strftime("%Y-%m-%d")


def initialize() -> None:
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_relation_blocks(profile_id INTEGER NOT NULL,blocked_id INTEGER NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(profile_id,blocked_id))')
        db.execute(
            "CREATE TABLE IF NOT EXISTS bb_quest_claims ("
            "profile_id INTEGER NOT NULL,"
            "quest_id TEXT NOT NULL,"
            "day_key TEXT NOT NULL,"
            "claimed_at INTEGER NOT NULL,"
            "PRIMARY KEY (profile_id, quest_id, day_key))"
        )
        db.execute(
            "CREATE TABLE IF NOT EXISTS bb_friends ("
            "profile_id INTEGER NOT NULL,"
            "friend_id INTEGER NOT NULL,"
            "created_at INTEGER NOT NULL,"
            "PRIMARY KEY (profile_id, friend_id))"
        )


def enqueue_packets(profile_id: int, packets: list[tuple[int, bytes]]) -> None:
    if not packets:
        return
    with _pkt_lock:
        _pending_packets.setdefault(int(profile_id), []).extend(packets)
    offline_mail.notify(int(profile_id))


def drain_packets(profile_id: int) -> list[tuple[int, bytes]]:
    with _pkt_lock:
        return _pending_packets.pop(int(profile_id), [])


def _chat_scope(profile_id, channel, room_id):
    if channel == 'world':
        return 'world'
    if channel == 'guild':
        import guilds
        with storage.connection() as db:
            mine = guilds.member(db, profile_id)
        if mine is None:
            raise ValueError('Bạn chưa tham gia Guild.')
        return f"guild:{mine['guild']}"
    if channel not in ('room', 'team'):
        raise ValueError('Kênh chat không hợp lệ.')
    from multiplayer_rooms import HUB
    context = HUB.chat_context(profile_id)
    if context is None:
        with storage.connection() as db:
            row = db.execute('SELECT state FROM worlds WHERE profile_id=?', (profile_id,)).fetchone()
        room = (json.loads(row[0]).get('room') if row else None)
        if not room or room.get('multiplayer'):
            raise ValueError('Bạn không ở trong phòng này.')
        own_room = room.get('room_id')
        camp = room.get('camp')
        # Solo/native room IDs are shared by accounts. Scope their chat by owner.
        key = f'solo:{profile_id}:{own_room}'
    else:
        own_room, camp = context
        key = f'room:{own_room}'
    if type(room_id) is not int or room_id != own_room:
        raise ValueError('Bạn không ở trong phòng này.')
    return key if channel == 'room' else f'{key}:team:{camp}'


def _private_peer(profile_id: int, recipient_id: int) -> dict:
    if type(recipient_id) is not int or not 0 < recipient_id <= 0xffffffff or recipient_id == profile_id:
        raise ValueError('Hãy chọn người nhận tin nhắn riêng.')
    with storage.connection() as db:
        if _blocked(db,profile_id,recipient_id):
            raise ValueError('Không thể chat riêng giữa hai tài khoản đang chặn nhau.')
        row = db.execute('SELECT c.username,w.state FROM characters c LEFT JOIN worlds w ON w.profile_id=c.profile_id WHERE c.profile_id=?', (recipient_id,)).fetchone()
        if row is None or account_lifecycle.blocked(db, row[0]):
            raise ValueError('Người chơi không tồn tại.')
        state = json.loads(row[1]) if row[1] else {}
    return {'id': recipient_id, 'name': state.get('name') or row[0]}


def _private_scope(profile_id: int, recipient_id: int) -> str:
    a, b = sorted((profile_id, recipient_id))
    return f'private:{a}:{b}'


def _blocked(db,first,second):
    if not db.execute("SELECT 1 FROM sqlite_master WHERE name='bb_relation_blocks'").fetchone():return False
    return bool(db.execute('SELECT 1 FROM bb_relation_blocks WHERE (profile_id=? AND blocked_id=?) OR (profile_id=? AND blocked_id=?)',(first,second,second,first)).fetchone())


def _hidden_peers(profile_id,mutual=False):
    with storage.connection() as db:
        if not db.execute("SELECT 1 FROM sqlite_master WHERE name='bb_relation_blocks'").fetchone():return set()
        rows={r[0] for r in db.execute('SELECT blocked_id FROM bb_relation_blocks WHERE profile_id=?',(profile_id,))}
        if mutual:rows.update(r[0] for r in db.execute('SELECT profile_id FROM bb_relation_blocks WHERE blocked_id=?',(profile_id,)))
        return rows


def post_chat(profile_id: int, sender_name: str, channel: str, text: str, room_id: int | None = None, *, recipient_id: int | None = None) -> dict:
    global _chat_seq
    clean = " ".join(str(text or "").split()).strip()
    if not clean:
        raise ValueError("Nội dung chat không được để trống.")
    if len(clean) > 200:
        clean = clean[:200]
    peer = _private_peer(profile_id, recipient_id) if channel == 'private' else None
    key = _private_scope(profile_id, peer['id']) if peer else _chat_scope(profile_id, channel, room_id)
    import netzone_events
    netzone_events.record_chat(profile_id, clean, channel)
    with _chat_lock:
        _chat_seq += 1
        msg = {
            "id": _chat_seq,
            "channel": channel,
            "senderId": int(profile_id),
            "sender": str(sender_name or f"Player {profile_id}"),
            "text": clean,
            "ts": int(time.time()),
        }
        if peer:
            msg.update(recipientId=peer['id'], recipient=peer['name'])
        buf = _chat_channels.setdefault(key, deque(maxlen=100))
        buf.append(msg)
        if peer:
            for participant in (profile_id, peer['id']):
                _chat_channels.setdefault(f'private-inbox:{participant}', deque(maxlen=100)).append(msg)
    return msg


def get_chat(channel: str = "world", room_id: int | None = None, since: int = 0, *, profile_id: int, recipient_id: int | None = None) -> dict:
    if channel == 'private':
        peer = _private_peer(profile_id, recipient_id) if recipient_id is not None else None
        key = _private_scope(profile_id, peer['id']) if peer else f'private-inbox:{profile_id}'
    else:
        key = _chat_scope(profile_id, channel, room_id)
    with _chat_lock:
        msgs = [m for m in _chat_channels.get(key, ()) if m["id"] > since]
        last_id = msgs[-1]["id"] if msgs else since
    hidden=_hidden_peers(profile_id,channel=='private')
    if hidden:msgs=[m for m in msgs if m['senderId'] not in hidden and (channel!='private' or m.get('recipientId') not in hidden)]
    return {"success": True, "messages": msgs[-50:], "lastId": last_id,
            **({'selfId': profile_id} if channel == 'private' else {})}


def sort_inventory(username: str, container_type: int) -> dict:
    ident = characters.for_username(username)
    ctype = int(container_type)
    if ctype not in (2, 3, 4, 5, 6, 7, 10):
        raise ValueError("Ngăn túi không hỗ trợ sắp xếp.")
    with storage.for_profile(ident), storage.connection(write=True) as db:
        containers = inventory.load(db)
        key = str(ctype)
        raw_items = [row for row in containers.get(key, []) if int(row.get("count", 0)) > 0]
        raw_items.sort(key=lambda r: (int(r.get("template_id", 0)), -int(r.get("level", 0)), -int(r.get("count", 0)), str(r.get("uuid", ""))))
        for idx, item in enumerate(raw_items):
            item["slot_no"] = idx
        containers[key] = raw_items
        inventory.save(containers, db)
    enqueue_packets(ident, [(1100, inventory.list_payload(ctype, raw_items, 1))])
    return {"success": True, "count": len(raw_items), "message": f"Đã sắp xếp {len(raw_items)} vật phẩm."}


def _quest_progress(db, ident: int, *, day_key=None) -> dict[str, tuple[bool, str]]:
    tanks = [json.loads(row[0]) for row in db.execute('SELECT data FROM garage WHERE profile_id=?', (ident,))]
    tanks_count = len(tanks)
    upgraded = any(int(tank.get('stth_level', 0)) > 0 or int(tank.get('level', 1)) > 1 for tank in tanks)
    day_key = day_key or _vn_day_key()
    day_start = datetime.fromisoformat(day_key).replace(tzinfo=VN_TZ)
    start_ms = int(day_start.timestamp() * 1000)
    end_ms = int((day_start + timedelta(days=1)).timestamp() * 1000)
    crystal_row = db.execute("SELECT value FROM settings WHERE name=?", (storage.setting_key("crystal_profile", ident),)).fetchone()
    has_crystal = False
    if crystal_row:
        try:
            cp = json.loads(crystal_row[0])
            for b in (cp.get("boards") or {}).values():
                if any(int(x) > 0 for x in (b.get("items") or [])):
                    has_crystal = True
                    break
        except Exception:
            pass
    pve_row = db.execute("SELECT value FROM settings WHERE name=?", (storage.setting_key("pve_progress", ident),)).fetchone()
    has_pve = False
    if pve_row:
        try:
            pp = json.loads(pve_row[0])
            clears = int(pp.get('clears', 0)) + sum(int(row.get('clears', 0))
                for group in ('maps', 'hard_maps') for row in (pp.get(group) or {}).values())
            has_pve = clears > 0 and pp.get('last_clear_day') == day_key
        except Exception:
            pass
    boss_day = db.execute('SELECT value FROM settings WHERE name=?', (f'quest_boss_day:{ident}',)).fetchone()
    wb_dmg = bool(boss_day and json.loads(boss_day[0]) == day_key)
    played_matches = 0
    try:
        mh_row = db.execute("SELECT COUNT(*) FROM match_history WHERE profile_id=? AND ended_ms>=? AND ended_ms<?", (ident, start_ms, end_ms)).fetchone()
        played_matches = int(mh_row[0] or 0) if mh_row else 0
    except Exception:
        played_matches = 0
    return {
        "daily_checkin": (True, "1/1"),
        "starter_gift": (True, "1/1"),
        "tank_collector": (tanks_count >= 3 or upgraded > 0, f"{tanks_count} Tank"),
        "crystal_builder": (has_crystal, "1/1" if has_crystal else "0/1"),
        "pve_explorer": (has_pve, "1/1" if has_pve else "0/1"),
        "arena_boss": (played_matches > 0 or wb_dmg > 0, "1/1" if (played_matches > 0 or wb_dmg > 0) else "0/1"),
    }


def get_quests(username: str) -> dict:
    ident = characters.for_username(username)
    day_key = _vn_day_key()
    with storage.connection() as db:
        claims = {
            (row[0], row[1])
            for row in db.execute(
                "SELECT quest_id, day_key FROM bb_quest_claims WHERE profile_id=?", (ident,)
            ).fetchall()
        }
        prog = _quest_progress(db, ident, day_key=day_key)
    rows = []
    for q in QUESTS:
        qid = q["id"]
        dk = day_key if q["daily"] else "once"
        claimed = (qid, dk) in claims
        ready, prog_text = prog.get(qid, (False, "0/1"))
        rows.append({**q, "claimed": claimed, "ready": ready and not claimed, "progress": prog_text})
    return {"success": True, "dayKey": day_key, "quests": rows}


def claim_quest(username: str, quest_id: str) -> dict:
    q = next((x for x in QUESTS if x["id"] == quest_id), None)
    if q is None:
        raise ValueError("Nhiệm vụ không tồn tại.")
    ident = characters.for_username(username)
    today = _vn_day_key()
    day_key = today if q["daily"] else "once"
    with storage.for_profile(ident), storage.connection(write=True) as db:
        exists = db.execute(
            "SELECT 1 FROM bb_quest_claims WHERE profile_id=? AND quest_id=? AND day_key=?",
            (ident, quest_id, day_key),
        ).fetchone()
        if exists:
            db.rollback()
            raise ValueError("Bạn đã nhận thưởng nhiệm vụ này rồi.")
        ready, _ = _quest_progress(db, ident, day_key=today).get(quest_id, (False, "0/1"))
        if not ready:
            db.rollback()
            raise ValueError("Chưa hoàn thành điều kiện nhiệm vụ.")
        db.execute(
            "INSERT INTO bb_quest_claims VALUES (?,?,?,?)",
            (ident, quest_id, day_key, int(time.time())),
        )
        rw = q["rewards"]
        wallet = cosmetic_shop.snapshot(db)
        cur = list(wallet.get("currency") or [0, 0, 0, 0, 0, 0])
        while len(cur) < 6:
            cur.append(0)
        cur[0] = min(0x7fffffff, int(cur[0]) + int(rw.get("cash", 0)))
        cur[1] = min(0x7fffffff, int(cur[1]) + int(rw.get("golden", 0)))
        cur[2] = min(0x7fffffff, int(cur[2]) + int(rw.get("gift", 0)))
        wallet["currency"] = cur
        cosmetic_shop._set(db, cosmetic_shop.PROFILE, wallet)
        packets: list[tuple[int, bytes]] = [(1039, struct.pack("<HH6i", 2, 0, *cur))]
        thew_gain = int(rw.get("thew", 0))
        if thew_gain > 0:
            st = pve_stamina._load(db)
            st["thew"] = min(pve_stamina.MAX_THEW, int(st["thew"]) + thew_gain)
            pve_stamina._save(db, st)
            packets.append(pve_stamina.notify(st))
    enqueue_packets(ident, packets)
    return {
        "success": True,
        "message": f"Nhận thành công: +{rw['cash']} Xu, +{rw['gift']} Xu khóa, +{rw['golden']} Bạc"
        + (f", +{rw['thew']} Thể lực" if rw.get("thew") else "") + ".",
        "currency": {"cash": cur[0], "golden": cur[1], "silver": cur[2]},
    }


def list_friends(username: str) -> dict:
    ident = characters.for_username(username)
    with storage.connection() as db:
        rows = db.execute(
            "SELECT f.friend_id, c.username, w.state "
            "FROM bb_friends f "
            "JOIN characters c ON c.profile_id=f.friend_id "
            "JOIN worlds w ON w.profile_id=f.friend_id "
            "WHERE f.profile_id=? ORDER BY f.created_at DESC",
            (ident,),
        ).fetchall()
        friends = []
        for fid, uname, wstate in rows:
            if account_lifecycle.blocked(db, uname):
                continue
            state_obj = json.loads(wstate)
            online = characters.profile_is_online(int(fid))
            friends.append({
                "id": int(fid),
                "username": uname,
                "name": state_obj.get("name") or uname,
                "online": online,
                "status": "Đang online" if online else "Offline",
            })
    return {"success": True, "friends": friends}


def search_players(username: str, query: str = "", *, exact: bool = False) -> dict:
    ident = characters.for_username(username)
    q = query.strip().casefold()
    # The native Friends input adds a display name, rather than choosing a
    # substring result. This opt-in adapter must never fall back to an ID or
    # login name. Keep multiple same-name results so the caller can refuse an
    # ambiguous target instead of silently selecting the newest character.
    if exact and not 1 <= len(query.strip()) <= 32:
        return {"success": True, "players": [], "profileId": ident}
    with storage.connection() as db:
        friend_ids = {
            int(r[0]) for r in db.execute("SELECT friend_id FROM bb_friends WHERE profile_id=?", (ident,)).fetchall()
        }
        blocked_ids = {
            int(r[0]) for r in db.execute("SELECT blocked_id FROM bb_relation_blocks WHERE profile_id=?", (ident,))
        }
        rows = db.execute(
            "SELECT c.profile_id, c.username, w.state FROM characters c "
            "JOIN worlds w ON w.profile_id=c.profile_id ORDER BY c.profile_id DESC"
        )
        results = []
        for pid, uname, wstate in rows:
            if int(pid) == ident or account_lifecycle.blocked(db, uname):
                continue
            name = json.loads(wstate).get("name") or uname
            if exact and q != name.casefold():
                continue
            if not exact and q and q not in str(pid).casefold() and q not in uname.casefold() and q not in name.casefold():
                continue
            online = characters.profile_is_online(int(pid))
            results.append({
                "id": int(pid),
                "username": uname,
                "name": name,
                "online": online,
                "isFriend": int(pid) in friend_ids,
                "blocked": int(pid) in blocked_ids,
            })
            if len(results) >= 25:
                break
    return {"success": True, "players": results, "profileId": ident}


def add_friend(username: str, friend_id: int) -> dict:
    ident = characters.for_username(username)
    fid = int(friend_id)
    if fid == ident:
        raise ValueError("Không thể kết bạn với chính mình.")
    with storage.connection(write=True) as db:
        row = db.execute("SELECT username FROM characters WHERE profile_id=?", (fid,)).fetchone()
        if not row or account_lifecycle.blocked(db, row[0]):
            raise ValueError("Người chơi không tồn tại.")
        if _blocked(db,ident,fid):raise ValueError('Bỏ chặn trước khi thêm bạn.')
        db.execute("INSERT OR IGNORE INTO bb_friends VALUES (?,?,?)", (ident, fid, int(time.time())))
    return {"success": True, "message": "Đã thêm vào danh sách bạn bè."}


def remove_friend(username: str, friend_id: int) -> dict:
    ident = characters.for_username(username)
    with storage.connection(write=True) as db:
        db.execute("DELETE FROM bb_friends WHERE profile_id=? AND friend_id=?", (ident, int(friend_id)))
    return {"success": True, "message": "Đã xóa khỏi danh sách bạn bè."}

HALO_UNLOCK_PRICE = 2000


def unlock_halo(username: str, item_id: int) -> dict:
    import tank_halos
    iid = int(item_id)
    if iid not in tank_halos.SUPPORTED:
        raise ValueError("Vòng sáng này chưa được hỗ trợ mở khóa.")
    ident = characters.for_username(username)
    now_ts = int(time.time())
    with storage.for_profile(ident), storage.connection(write=True) as db:
        containers = inventory.load(db)
        items = containers.setdefault("9", [])
        existing = [row for row in items if int(row.get("template_id", 0)) == iid and int(row.get("count", 0)) > 0]
        if any(int(row.get("life_time", 0)) == 0 for row in existing):
            wallet = cosmetic_shop.snapshot(db)
            cur = list(wallet.get("currency") or [0, 0, 0, 0, 0, 0])
            return {
                "success": True,
                "alreadyOwned": True,
                "itemId": iid,
                "message": "Bạn đã sở hữu vòng sáng này.",
                "currency": {"cash": cur[0], "golden": cur[1], "silver": cur[2]},
            }
        wallet = cosmetic_shop.snapshot(db)
        cur = list(wallet.get("currency") or [0, 0, 0, 0, 0, 0])
        while len(cur) < 6:
            cur.append(0)
        if int(cur[1]) < HALO_UNLOCK_PRICE:
            raise ValueError(f"Cần {HALO_UNLOCK_PRICE:,} Xu Bạc để mở khóa vòng sáng.")
        cur[1] = int(cur[1]) - HALO_UNLOCK_PRICE
        wallet["currency"] = cur
        cosmetic_shop._set(db, cosmetic_shop.PROFILE, wallet)
        occupied = {int(row.get("slot_no", 0)) for row in items}
        slot = 0
        while slot in occupied:
            slot += 1
        new_item = {k: 0 for k in inventory.FIELDS}
        new_item.update(
            uuid=f"offline-halo-{iid}-{now_ts}",
            template_id=iid,
            life_time=0,
            ext_flag=0,
            count=1,
            create_time=now_ts,
            slot_no=slot,
        )
        items.append(new_item)
        inventory.save(containers, db)
        payload_items = list(items)
    enqueue_packets(ident, [
        (1100, inventory.list_payload(9, payload_items, 1)),
        (1039, struct.pack("<HH6i", 2, 0, *cur)),
    ])
    return {
        "success": True,
        "alreadyOwned": False,
        "itemId": iid,
        "item": {
            "uuid": new_item["uuid"],
            "templateId": iid,
            "lifeTime": 0,
            "count": 1,
            "slotNo": slot,
        },
        "message": "Đã mở khóa vòng sáng vĩnh viễn! Nhấn Sử dụng để trang bị ngay.",
        "currency": {"cash": cur[0], "golden": cur[1], "silver": cur[2]},
    }
