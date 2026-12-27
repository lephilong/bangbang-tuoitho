"""M831 native lucky/growth events. Authenticated, atomic, receipt-backed grants.

Reference presentation/reward quantities come from the checked-in public catalog.
The reference's private wheel odds are unavailable: all twelve local slots have
equal weight, disclosed by status/UI. Existing welfare/normal-shop rules remain
separate. No login grant, template rewrite, or client-supplied progress/reward.
"""
from collections import Counter
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from functools import lru_cache
import json
from pathlib import Path
import re
import secrets
import time

import characters
import character_progress
import cosmetic_shop
import inventory
import mail_rewards
import normal_shop
import pve_stamina
import social_quests
import storage
from mail_rewards import RewardError

VN = timezone(timedelta(hours=7))
TICKET, VP = 3205528, 8400008
MAX_INT = 0x7fffffff
MISSIONS = (('login', 'Đăng nhập mỗi ngày', 1, 2),
            ('ranked', 'Tham gia 1 trận xếp hạng', 1, 2),
            ('wins', 'Thắng 5 trận xếp hạng', 5, 4),
            ('chat', 'Chat "Bang Bang mãi đỉnh"', 1, 2))
ID = re.compile(r'^[A-Za-z0-9_-]{8,64}$')


def _json(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


@lru_cache(maxsize=1)
def catalog():
    value = json.loads(Path(__file__).with_name('netzone_events_catalog.json').read_text(encoding='utf-8'))
    extra_path = Path(__file__).with_name('netzone_meta_catalog.json')
    if extra_path.is_file():
        extra = json.loads(extra_path.read_text(encoding='utf-8'))
        value['items'].update(extra['items'])
        value['eggInfo'].update(extra['eggInfo'])
        value['displayNames'].update(extra.get('displayNames', {}))
    quest_path=Path(__file__).with_name('netzone_quests_catalog.json')
    if quest_path.is_file():
        extra=json.loads(quest_path.read_text(encoding='utf-8'));value['items'].update(extra['items'])
    return value


def initialize():
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_event_receipts(profile_id INTEGER NOT NULL,operation_id TEXT NOT NULL,intent TEXT NOT NULL,result TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(profile_id,operation_id))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_lucky_daily(profile_id INTEGER NOT NULL,day_key TEXT NOT NULL,chat INTEGER NOT NULL DEFAULT 0,bought INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(profile_id,day_key))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_lucky_claims(profile_id INTEGER NOT NULL,day_key TEXT NOT NULL,mission TEXT NOT NULL,PRIMARY KEY(profile_id,day_key,mission))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_lucky_matches(profile_id INTEGER NOT NULL,match_uuid TEXT NOT NULL,day_key TEXT NOT NULL,win INTEGER NOT NULL,PRIMARY KEY(profile_id,match_uuid))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_growth_claims(profile_id INTEGER NOT NULL,quest_id INTEGER NOT NULL,claimed_at INTEGER NOT NULL,PRIMARY KEY(profile_id,quest_id))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_lucky_fund(id INTEGER PRIMARY KEY CHECK(id=1),amount INTEGER NOT NULL CHECK(amount BETWEEN 0 AND 2147483647))')
        db.execute('INSERT OR IGNORE INTO bb_lucky_fund VALUES(1,0)')
        db.execute('CREATE TABLE IF NOT EXISTS bb_lucky_history(id INTEGER PRIMARY KEY AUTOINCREMENT,profile_id INTEGER NOT NULL,name TEXT NOT NULL,slot INTEGER NOT NULL,amount INTEGER NOT NULL,created_at INTEGER NOT NULL)')


def _day():
    return datetime.now(VN).strftime('%Y-%m-%d')


def _count(bags, ident):
    return sum(r['count'] for rows in bags.values() for r in rows
               if r['template_id'] == ident and not r.get('life_time') and r['count'] > 0
               and type(r.get('ext_flag')) is int and r['ext_flag'] & ~17 == 0)


def _consume(bags, ident, quantity):
    if _count(bags, ident) < quantity:
        raise RewardError('insufficient_items', 'Không đủ vé hoặc vật phẩm; chưa trừ gì.')
    for key, rows in bags.items():
        for item in sorted(rows, key=lambda r: r['slot_no']):
            if item['template_id'] != ident or item.get('life_time') or item.get('ext_flag',0) & ~17:
                continue
            take = min(quantity, item['count'])
            item['count'] -= take
            quantity -= take
            if not quantity:
                break
        bags[key] = [r for r in rows if r['count'] > 0]
        if not quantity:
            return


def _available(db):
    available = mail_rewards.catalog(db)
    source = catalog()
    # Explicit, bounded event allowlist. Native item metadata is supplied by our
    # checked-in public source; no arbitrary ID from a request is ever granted.
    for key, row in source['items'].items():
        cont, maximum = int(row['nContType']), int(row['iStackMax'])
        if cont not in (2, 3):
            continue  # Other native consumers keep their existing grant guards.
        if not 1 <= maximum <= MAX_INT:
            raise RewardError('catalog_invalid', 'Vật phẩm sự kiện chưa khớp ngăn túi.')
        ident = int(key)
        available['item:' + key] = dict(key='item:' + key, kind='item', id=ident,
            name=source['displayNames'].get(key,row['szName']),
            category='event', unique=False, level=0, container=cont, stack_max=maximum, max_quantity=1_000_000)
    return available


def _reward(kind, ident, quantity):
    return dict(kind=kind, id=ident, quantity=quantity)


def _rewards(rows):
    totals = Counter()
    for row in rows:
        totals[row['kind'], row['id']] += row['quantity']
    return [_reward(k, i, q) for (k, i), q in totals.items() if q > 0]


def _growth_rewards(q):
    rows = [_reward('currency', key, int(q.get(field) or 0)) for key, field in
            [('golden', 'nRewardGolden'), ('gift', 'nRewardGift'), ('cash', 'nRewardCash')]]
    rows += [_reward('item', int(q.get('nItemId' + str(i)) or 0), int(q.get('nItemCount' + str(i)) or 0)) for i in range(1, 6)]
    return _rewards(rows)


def _growth_public_rewards(q, available):
    rewards = [_public_reward(r, available) for r in _growth_rewards(q)]
    for field, kind, name in [('nRewardExp', 'experience', 'EXP nhân vật'), ('iThew', 'stamina', 'Thể lực')]:
        if q.get(field):
            rewards.append(dict(kind=kind, id='character', name=name, quantity=q[field]))
    return rewards


def _growth_active(q, level, now):
    if not int(q.get('nLevelMin') or 1) <= level <= int(q.get('nLevelMax') or 255):
        return False
    for key, start in [('szStartTime', True), ('szEndTime', False)]:
        text = q.get(key) or ''
        if text and not text.startswith('0000'):
            stamp = datetime.strptime(text, '%Y-%m-%d %H:%M:%S').replace(tzinfo=VN).timestamp()
            if (now < stamp if start else now > stamp):
                return False
    return True


def _growth_progress(db, state, bags):
    import boosters,character_progress
    tanks = [json.loads(r[0]) for r in db.execute('SELECT data FROM garage WHERE profile_id=?', (storage.profile_id(),))]
    pets = [p for p in bags.get('5', []) if p.get('count', 0) > 0 and (not p.get('life_time') or p['life_time'] > time.time())]
    return {'character': character_progress.snapshot(db,state)['level'],
            'tank': max((int(t.get('level', 1)) for t in tanks if not t.get('cont_type')), default=0),
            'pet_level': max((int(p['level']) for p in pets), default=0),
            'pet_power': max((boosters.attributes(p)['score'] for p in pets), default=0)}


def _growth_kind(quest_id):
    if 9907215 <= quest_id <= 9907240:
        return 'character'
    if 9907302 <= quest_id <= 9907306:
        return 'tank'
    if 9907430 <= quest_id <= 9907465:
        return 'pet_level'
    if 9907801 <= quest_id <= 9907819:
        return 'pet_power'
    raise RewardError('quest_unknown', 'Mốc quà không tồn tại.')


def ranked_results(db, ident, today):
    start = datetime.fromisoformat(today).replace(tzinfo=VN)
    lower, upper = int(start.timestamp() * 1000), int((start + timedelta(days=1)).timestamp() * 1000)
    matches = {}
    if db.execute("SELECT 1 FROM sqlite_master WHERE name='match_history'").fetchone():
        for row in db.execute('SELECT match_uuid,summary FROM match_history WHERE profile_id=? AND ranked=1 AND ended_ms>=? AND ended_ms<?', (ident, lower, upper)):
            summary = json.loads(row['summary'])
            if not summary.get('forfeit'):
                matches[row['match_uuid']] = summary.get('outcome') == 'win'
    for row in db.execute('SELECT match_uuid,win FROM bb_lucky_matches WHERE profile_id=? AND day_key=?', (ident, today)):
        matches[row['match_uuid']] = bool(row['win'])
    return matches


def _missions(db, ident, today):
    matches = ranked_results(db,ident,today)
    daily = db.execute('SELECT chat,bought FROM bb_lucky_daily WHERE profile_id=? AND day_key=?', (ident, today)).fetchone()
    claims = {r[0] for r in db.execute('SELECT mission FROM bb_lucky_claims WHERE profile_id=? AND day_key=?', (ident, today))}
    progress = dict(login=1, ranked=len(matches), wins=sum(matches.values()), chat=int(daily['chat']) if daily else 0)
    return [dict(id=k, name=name, need=need, reward=reward, progress=min(need, progress[k]), claimed=k in claims) for k, name, need, reward in MISSIONS], int(daily['bought']) if daily else 0


def _public_reward(row, available):
    descriptor = available[row['kind'] + ':' + str(row['id'])]
    name = {'cash':'Xu Vàng','golden':'Bạc','gift':'Xu Khóa'}.get(row['id'],descriptor['name']) if row['kind']=='currency' else descriptor['name']
    return dict(row, name=name)


def _status(db, ident, state, available):
    source, today, bags = catalog(), _day(), inventory.load(db)
    missions, bought = _missions(db, ident, today)
    claimed = {r[0] for r in db.execute('SELECT quest_id FROM bb_growth_claims WHERE profile_id=?', (ident,))}
    progress = _growth_progress(db, state, bags)
    growth = []
    for q in source['growthQuests']:
        kind, need = _growth_kind(q['nQuestId']), q['nCheckCount']
        growth.append(dict(id=q['nQuestId'], name=q['szName'], description=q['szDesc'], kind=kind,
            need=need, progress=min(need, progress[kind]), claimed=q['nQuestId'] in claimed,
            active=_growth_active(q,progress['character'],time.time()), rewards=_growth_public_rewards(q,available)))
    weights=_prize_weights(source['prizes'])
    prizes = [dict(r, probability=w/sum(weights)) for r,w in zip(source['prizes'],weights)]
    history = [dict(r) for r in db.execute('SELECT name,slot,amount,created_at FROM bb_lucky_history ORDER BY id DESC LIMIT 20')]
    owned = {int(r[0]) for r in db.execute('SELECT tank_id FROM garage WHERE profile_id=? AND json_extract(data,\'$.cont_type\')=0', (ident,))}
    return dict(success=True, profileId=ident, dayKey=today, tickets=_count(bags, TICKET), vp=_count(bags, VP),
        currency=cosmetic_shop.snapshot(db)['currency'][:3], fund=db.execute('SELECT amount FROM bb_lucky_fund WHERE id=1').fetchone()[0],
        missions=missions, bought=bought, ticketPrice=source['ticketPrice'], ticketLimit=source['ticketLimit'], exchangePrice=source['exchangePrice'],
        eggs=[dict(itemId=i, name=source['items'][str(i)]['szName'], **source['eggInfo'][str(i)]) for i in source['eggIds']],
        prizes=prizes, history=history, growth=growth,
        bag=[dict(itemId=int(k), name='Vé Vòng Quay' if int(k)==TICKET else 'Vé VP' if int(k)==VP else row['szName'], count=_count(bags, int(k))) for k,row in source['items'].items() if int(k) in (TICKET, VP, 2005023, 2005024,2010007) or k in source['eggInfo'] or int(k) in {e['fragmentId'] for e in source['eggInfo'].values()}],
        ownedTanks=sorted(owned), rules=dict(wheel='Mỗi lượt quay dùng 1 Vé Vòng Quay và cộng 50 Xu Khóa vào quỹ toàn máy chủ. Trúng ô Thưởng Xu Khóa sẽ nhận toàn bộ quỹ. Tỷ lệ từng ô theo trọng số máy chủ cục bộ, hiển thị bên dưới.',
            egg='90% nhận ngẫu nhiên 1–5 Mảnh của Tank tương ứng, 5% nhận trực tiếp Tank tương ứng LV1, 5% nhận ngẫu nhiên: 10.000 Xu Bạc, 50 Topaz, 50 Mảnh Sắt, 5 Thủy Tinh Moonlight hoặc 5 Thạch Anh Mặt Trời. Nếu đã có Tank vĩnh viễn, nhánh Tank nhận 5 mảnh thay vì Tank. Các lựa chọn trong mỗi nhóm có xác suất bằng nhau.',
            craft='100 mảnh đổi Tank vĩnh viễn theo cấp của thẻ trong công thức. Không trừ mảnh nếu đã sở hữu.'))


def status(username):
    with storage.connection(write=True) as db:
        ident = characters.for_username(username, db)
        with storage.for_profile(ident):
            state = json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?', (ident,)).fetchone()[0])
            return _status(db, ident, state, _available(db))


def record_chat(profile_id, text, channel):
    # Called only after the normal chat scope/recipient validation accepts it.
    if channel != 'world' or ' '.join(text.split()).casefold() != 'bang bang mãi đỉnh':
        return
    with storage.connection(write=True) as db:
        if not db.execute("SELECT 1 FROM sqlite_master WHERE name='bb_lucky_daily'").fetchone():
            return  # Optional event module is initialized by app startup.
        db.execute('INSERT INTO bb_lucky_daily(profile_id,day_key,chat) VALUES(?,?,1) ON CONFLICT(profile_id,day_key) DO UPDATE SET chat=1', (profile_id, _day()))


def record_match(db, ident, summary):
    """Authoritative settlement hook, in its existing transaction; survives history trimming."""
    if not summary.get('ranked') or summary.get('forfeit'):
        return
    if not db.execute("SELECT 1 FROM sqlite_master WHERE name='bb_lucky_matches'").fetchone():
        return
    day = datetime.fromtimestamp(summary['ended_at'], VN).strftime('%Y-%m-%d')
    db.execute('INSERT OR IGNORE INTO bb_lucky_matches VALUES(?,?,?,?)', (ident,summary['match_uuid'],day,int(summary['outcome']=='win')))


def _intent(payload):
    if not isinstance(payload, dict) or not isinstance(payload.get('operationId'), str) or not ID.fullmatch(payload['operationId']):
        raise RewardError('operation_invalid', 'Mã giao dịch không hợp lệ.')
    action = payload.get('action')
    fields = {'spin': {'count'}, 'buy': {'count', 'payment'}, 'exchange': {'count', 'itemId'},
              'mission': {'missionId'}, 'growth': {'questId'}, 'open': {'itemId'}, 'craft': {'itemId'}}
    if not isinstance(action,str) or action not in fields or set(payload) != {'operationId', 'action'} | fields[action]:
        raise RewardError('intent_invalid', 'Thao tác sự kiện không hợp lệ.')
    value = {k:v for k,v in payload.items() if k != 'operationId'}
    if 'count' in value and (type(value['count']) is not int or not 1 <= value['count'] <= (10 if action == 'spin' else 100 if action == 'buy' else 255) or action == 'spin' and value['count'] not in (1,10)):
        raise RewardError('quantity_invalid', 'Số lượng không hợp lệ.')
    if any(k in value and (type(value[k]) is not int or value[k] <= 0) for k in ('itemId','questId')):
        raise RewardError('id_invalid', 'Mã quà không hợp lệ.')
    if action == 'buy' and value['payment'] not in ('cash', 'gift'):
        raise RewardError('payment_invalid', 'Chọn Xu Vàng hoặc Xu Khóa.')
    return value


def _plan(db, rewards, available, costs=(), payment=None):
    # Simulate the grant on private copies. Consumption and rewards commit once.
    value = mail_rewards.plan(db, storage.profile_id(), rewards, available)
    for ident, quantity in costs:
        _consume(value['containers'], ident, quantity)
    if payment:
        index, cost = payment
        if value['wallet']['currency'][index] < cost:
            raise RewardError('insufficient_funds', 'Không đủ tiền; chưa mua vé.')
        value['wallet']['currency'][index] -= cost
    return value


def _slot_reward(prize, fund):
    kind = prize['kind']
    return _reward('currency' if kind in ('xu','coin','crystal','jackpot') else 'item',
        {'xu':'cash','coin':'golden','crystal':'gift','jackpot':'gift'}.get(kind, prize['itemId']),
        fund if kind == 'jackpot' else prize['quantity'])


def _prize_weights(prizes):
    weights=[p.get('weight') for p in prizes]
    if (len(prizes)!=12 or any(p.get('slot')!=i for i,p in enumerate(prizes))
            or any(type(w) is not int or w<0 for w in weights)
            or not 0<sum(weights)<=MAX_INT):
        raise RewardError('wheel_config','Cấu hình trọng số vòng quay không hợp lệ; vé được giữ nguyên.')
    return weights


def _draw_slot(weights):
    roll=secrets.randbelow(sum(weights))
    for slot,weight in enumerate(weights):
        if roll<weight:return slot
        roll-=weight
    raise RewardError('wheel_config','Không chọn được ô thưởng; vé được giữ nguyên.')


def _spin(db, count, available):
    source, bags = catalog(), inventory.load(db)
    weights=_prize_weights(source['prizes'])
    if _count(bags, TICKET) < count:
        raise RewardError('insufficient_tickets', 'Không đủ Vé Vòng Quay. Nhận vé từ nhiệm vụ hoặc mua vé trước.')
    fund = db.execute('SELECT amount FROM bb_lucky_fund WHERE id=1').fetchone()[0]
    if fund + count * 50 > MAX_INT:
        raise RewardError('fund_overflow', 'Quỹ đã đạt giới hạn; vé được giữ nguyên.')
    # Conservative capacity proof BEFORE drawing: enough room/wallet headroom
    # for every slot repeated count times. A full bag cannot reroll rare drops.
    reachable=[p for p,w in zip(source['prizes'],weights) if w]
    worst = [_slot_reward(p, fund + count * 50) for p in reachable]
    worst = [dict(r, quantity=r['quantity'] * (1 if p['kind']=='jackpot' else count)) for r,p in zip(worst,reachable)]
    _plan(db, _rewards(worst), available, [(TICKET, count)])
    awards, grants = [], []
    for _ in range(count):
        fund += 50
        slot = _draw_slot(weights)
        prize = source['prizes'][slot]
        reward = _slot_reward(prize, fund)
        grants.append(reward)
        awards.append(dict(slot=slot, amount=reward['quantity'], name=prize['name']))
        if prize['kind']=='jackpot':
            fund = 0
    value = _plan(db, _rewards(grants), available, [(TICKET, count)])
    db.execute('UPDATE bb_lucky_fund SET amount=? WHERE id=1', (fund,))
    return value, awards


def _open(db, item_id, available):
    source, bags = catalog(), inventory.load(db)
    if _count(bags, item_id) < 1:
        raise RewardError('insufficient_items', 'Bạn chưa có trứng này.')
    if item_id in (2005023, 2005024,2010007):
        import shop_boxes
        box = normal_shop.catalog()['boxes'][str(item_id)]
        item = next(i for i in bags['2'] if i['template_id']==item_id and not i.get('life_time'))
        ref = dict(container=2, slot_no=item['slot_no'], uuid=item['uuid'], template_id=item_id, count=item['count'])
        values = shop_boxes.plans(db, box, ref, available)
        chosen = shop_boxes.select(values)
        return chosen['value'], chosen['outcome']
    info = source['eggInfo'].get(str(item_id))
    if not info:
        raise RewardError('egg_unknown', 'Trứng chưa được hỗ trợ.')
    owned = db.execute('SELECT 1 FROM garage WHERE profile_id=? AND tank_id=? AND COALESCE(json_extract(data,\'$.cont_type\'),0)=0', (storage.profile_id(), info['tankId'])).fetchone()
    common = [_reward('currency','golden',10000), _reward('item',3000051,50), _reward('item',3000001,50), _reward('item',3000147,5), _reward('item',3000148,5)]
    main = _reward('item',info['fragmentId'],5) if owned else _reward('tank',info['tankId'],1)
    # All branch preflights use the same immutable snapshot and precede RNG.
    _plan(db, [_reward('item',info['fragmentId'],5), *common], available, [(item_id,1)])
    _plan(db, [main], available, [(item_id,1)])
    roll = secrets.randbelow(100)
    reward = _reward('item',info['fragmentId'],1+secrets.randbelow(5)) if roll < 90 else main if roll < 95 else common[secrets.randbelow(len(common))]
    return _plan(db, [reward], available, [(item_id,1)]), 'fragment' if roll<90 else 'owned_fragment' if roll<95 and owned else 'tank' if roll<95 else 'material'


def perform(username, payload):
    intent, packets = _intent(payload), []
    operation = payload['operationId']
    with storage.connection(write=True) as db:
        ident = characters.for_username(username, db)
        with storage.for_profile(ident):
            state = json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?', (ident,)).fetchone()[0])
            available = _available(db)
            old = db.execute('SELECT intent,result FROM bb_event_receipts WHERE profile_id=? AND operation_id=?', (ident,operation)).fetchone()
            if old:
                if json.loads(old['intent']) != intent:
                    raise RewardError('operation_conflict', 'Mã giao dịch đã dùng cho nội dung khác.')
                receipt = json.loads(old['result'])
                # Lost ack/reconnect: resend CURRENT snapshots, never an old wallet.
                packets = normal_shop._snapshot_packets(db, state)
                if any(r['kind']=='experience' for r in receipt['rewards']):
                    packets.append(character_progress.packet(db,state,character_progress.snapshot(db,state)))
                if any(r['kind']=='stamina' for r in receipt['rewards']):
                    packets.append(pve_stamina.notify(pve_stamina.snapshot(db)))
            else:
                if any(state.get(k) for k in ('battle','tank_selection','room','multiplayer_room_id','started_room')):
                    raise RewardError('event_phase', 'Về sảnh để nhận hoặc đổi quà.')
                today, action, source = _day(), intent['action'], catalog()
                awards, outcome = [], None
                growth_character, growth_stamina = None, None
                if action == 'spin':
                    value, awards = _spin(db, intent['count'], available)
                elif action == 'buy':
                    _, bought = _missions(db, ident, today)
                    if bought + intent['count'] > source['ticketLimit']:
                        raise RewardError('daily_limit', 'Vượt giới hạn mua 100 vé/ngày; chưa trừ tiền.')
                    value = _plan(db, [_reward('item',TICKET,intent['count'])], available, payment=(0 if intent['payment']=='cash' else 2, source['ticketPrice']*intent['count']))
                    db.execute('INSERT INTO bb_lucky_daily(profile_id,day_key,bought) VALUES(?,?,?) ON CONFLICT(profile_id,day_key) DO UPDATE SET bought=bought+excluded.bought', (ident,today,intent['count']))
                elif action == 'exchange':
                    if intent['itemId'] not in source['eggIds']:
                        raise RewardError('egg_unknown', f'Trứng không có trong danh mục {len(source["eggIds"])} trứng.')
                    value = _plan(db, [_reward('item',intent['itemId'],intent['count'])], available, [(VP,source['exchangePrice']*intent['count'])])
                elif action == 'mission':
                    missions, _ = _missions(db,ident,today)
                    mission = next((r for r in missions if r['id']==intent['missionId']),None)
                    if not mission or mission['claimed'] or mission['progress'] < mission['need']:
                        raise RewardError('mission_unavailable', 'Nhiệm vụ chưa xong hoặc đã nhận vé hôm nay.')
                    value = _plan(db, [_reward('item',TICKET,mission['reward'])], available)
                    db.execute('INSERT INTO bb_lucky_claims VALUES(?,?,?)', (ident,today,mission['id']))
                elif action == 'growth':
                    q = next((r for r in source['growthQuests'] if r['nQuestId']==intent['questId']),None)
                    if q is None:
                        raise RewardError('quest_unknown', 'Mốc quà không tồn tại.')
                    if db.execute('SELECT 1 FROM bb_growth_claims WHERE profile_id=? AND quest_id=?', (ident,q['nQuestId'])).fetchone():
                        raise RewardError('already_claimed', 'Bạn đã nhận mốc này rồi.')
                    progress=_growth_progress(db,state,inventory.load(db))
                    if not _growth_active(q,progress['character'],time.time()):
                        raise RewardError('quest_unavailable', 'Mốc quà chưa mở, đã hết hạn hoặc ngoài cấp nhận.')
                    if progress[_growth_kind(q['nQuestId'])] < q['nCheckCount']:
                        raise RewardError('quest_incomplete', 'Chưa đạt điều kiện nhận quà.')
                    if q.get('nRewardExp'):
                        growth_character=character_progress.plan(db,state,int(q['nRewardExp']))
                    if q.get('iThew'):
                        stamina=pve_stamina.snapshot(db);gain=int(q['iThew'])
                        if gain<0 or stamina['thew']>pve_stamina.MAX_THEW-gain:
                            raise RewardError('stamina_overflow', 'Thể lực vượt giới hạn native; chưa nhận quà.')
                        growth_stamina=dict(stamina,thew=stamina['thew']+gain)
                    value = _plan(db, _growth_rewards(q), available)
                    db.execute('INSERT INTO bb_growth_claims VALUES(?,?,?)', (ident,q['nQuestId'],int(time.time())))
                elif action == 'open':
                    value, outcome = _open(db,intent['itemId'],available)
                elif action == 'craft':
                    info = source['eggInfo'].get(str(intent['itemId']))
                    if not info:
                        raise RewardError('egg_unknown','Tank không thuộc danh mục đổi mảnh.')
                    import netzone_meta
                    recipe=next((r for r in netzone_meta.catalog()['conversions'] if r.get('nTankId')==info['tankId'] and r.get('nItemId1')==info['fragmentId'] and r.get('iCount1')==100),None)
                    value=netzone_meta._conversion_plan(db,recipe,1,available) if recipe else _plan(db,[_reward('tank',info['tankId'],1)],available,[(info['fragmentId'],100)])
                packets = mail_rewards.commit_plan(db,state,value)
                if growth_stamina:
                    pve_stamina._save(db,growth_stamina);packets.append(pve_stamina.notify(growth_stamina))
                if growth_character:
                    character_progress.commit(db,growth_character);packets.append(character_progress.packet(db,state,growth_character))
                receipt = dict(operationId=operation,profileId=ident,intent=intent,awards=awards,outcome=outcome,
                    rewards=_growth_public_rewards(q,available) if action=='growth' else [_public_reward(r,available) for r in value['rewards']],createdAt=int(time.time()))
                db.execute('INSERT INTO bb_event_receipts VALUES(?,?,?,?,?)', (ident,operation,_json(intent),_json(receipt),int(time.time())))
                for award in awards:
                    db.execute('INSERT INTO bb_lucky_history(profile_id,name,slot,amount,created_at) VALUES(?,?,?,?,?)', (ident,state['name'],award['slot'],award['amount'],int(time.time())))
                if awards:
                    db.execute('DELETE FROM bb_lucky_history WHERE id NOT IN (SELECT id FROM bb_lucky_history ORDER BY id DESC LIMIT 100)')
            snapshot = _status(db,ident,state,available)
    social_quests.enqueue_packets(ident,packets)
    return dict(success=True,receipt=receipt,status=snapshot)
