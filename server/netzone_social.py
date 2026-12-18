"""Profile-owned friend/block lists with account-scoped retry receipts."""
import json
import time

import account_lifecycle
import characters
import netzone_events as events
from mail_rewards import RewardError
import social_quests
import storage


def _status(db,ident):
    friends={r[0] for r in db.execute('SELECT friend_id FROM bb_friends WHERE profile_id=?',(ident,))}
    blocked={r[0] for r in db.execute('SELECT blocked_id FROM bb_relation_blocks WHERE profile_id=?',(ident,))}
    # Resolve the requesting character's own guild only. The client intersects
    # these IDs with the live room roster, never with guessed display names.
    guild_ids=[r[0] for r in db.execute('''SELECT peer.profile FROM guild_members mine
        JOIN guild_members peer ON peer.guild=mine.guild AND peer.profile<>mine.profile
        WHERE mine.profile=? AND NOT EXISTS (
            SELECT 1 FROM bb_relation_blocks b WHERE
              (b.profile_id=mine.profile AND b.blocked_id=peer.profile) OR
              (b.profile_id=peer.profile AND b.blocked_id=mine.profile))
        ORDER BY peer.profile''',(ident,))]
    rows=[]
    for pid,username,raw in db.execute('''SELECT c.profile_id,c.username,w.state FROM characters c
            JOIN worlds w ON w.profile_id=c.profile_id WHERE c.profile_id IN (
                SELECT friend_id FROM bb_friends WHERE profile_id=?
                UNION SELECT blocked_id FROM bb_relation_blocks WHERE profile_id=?)''',(ident,ident)):
        if account_lifecycle.blocked(db,username):continue
        state=json.loads(raw);rows.append(dict(id=pid,name=state.get('name') or username,level=state.get('level',1),online=characters.profile_is_online(pid),isFriend=pid in friends,blocked=pid in blocked))
    rows.sort(key=lambda r:(not r['online'],r['name'].casefold(),r['id']))
    return dict(success=True,profileId=ident,guildMemberIds=guild_ids,friends=[r for r in rows if r['isFriend'] and not r['blocked']],blocked=[r for r in rows if r['blocked']])


def status(username):
    ident=characters.for_username(username)
    with storage.connection() as db:return _status(db,ident)


def perform(username,payload):
    actions={'relation_add_friend','relation_remove_friend','relation_block','relation_unblock'}
    if (not isinstance(payload,dict) or set(payload)!={'action','operationId','targetId'} or not isinstance(payload.get('action'),str)
            or payload['action'] not in actions or not isinstance(payload.get('operationId'),str) or not events.ID.fullmatch(payload['operationId'])
            or type(payload.get('targetId')) is not int or not 0<payload['targetId']<=0xffffffff):
        raise RewardError('intent_invalid','Thao tác danh sách bạn bè không hợp lệ.')
    intent={k:v for k,v in payload.items() if k!='operationId'};op=payload['operationId'];target=payload['targetId'];action=payload['action']
    with storage.connection(write=True) as db:
        ident=characters.for_username(username,db)
        if target==ident:raise RewardError('self_relation','Không thể thêm hoặc chặn chính mình.')
        old=db.execute('SELECT intent,result FROM bb_event_receipts WHERE profile_id=? AND operation_id=?',(ident,op)).fetchone()
        if old:
            if json.loads(old['intent'])!=intent:raise RewardError('operation_conflict','Mã thao tác đã dùng cho nội dung khác.')
            receipt=json.loads(old['result'])
        else:
            row=db.execute('SELECT username FROM characters WHERE profile_id=?',(target,)).fetchone()
            if not row or account_lifecycle.blocked(db,row[0]):raise RewardError('player_missing','Người chơi không tồn tại.')
            if action=='relation_add_friend':
                if social_quests._blocked(db,ident,target):raise RewardError('player_blocked','Bỏ chặn trước khi thêm bạn.')
                db.execute('INSERT OR IGNORE INTO bb_friends VALUES(?,?,?)',(ident,target,int(time.time())))
            elif action=='relation_remove_friend':db.execute('DELETE FROM bb_friends WHERE profile_id=? AND friend_id=?',(ident,target))
            elif action=='relation_block':
                db.execute('INSERT OR IGNORE INTO bb_relation_blocks VALUES(?,?,?)',(ident,target,int(time.time())))
                db.execute('DELETE FROM bb_friends WHERE profile_id=? AND friend_id=?',(ident,target))
            else:db.execute('DELETE FROM bb_relation_blocks WHERE profile_id=? AND blocked_id=?',(ident,target))
            receipt=dict(operationId=op,profileId=ident,intent=intent,rewards=[],message={'relation_add_friend':'Đã thêm bạn.','relation_remove_friend':'Đã xóa bạn.','relation_block':'Đã chặn người chơi.','relation_unblock':'Đã bỏ chặn người chơi.'}[action])
            db.execute('INSERT INTO bb_event_receipts VALUES(?,?,?,?,?)',(ident,op,events._json(intent),events._json(receipt),int(time.time())))
        result=_status(db,ident)
    return dict(success=True,receipt=receipt,status=result)
