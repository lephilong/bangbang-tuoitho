"""Durable character EXP; native login and queued updates share one record."""
import json
import struct
from functools import lru_cache
from pathlib import Path

import storage
from mail_rewards import RewardError


@lru_cache(maxsize=1)
def levels():
    rows=json.loads(Path(__file__).with_name('netzone_quests_catalog.json').read_text(encoding='utf-8'))['charLevels']
    return {int(r.get('nLevel') or 0):int(r['iNeedExp']) for r in rows}


def snapshot(db,state):
    row=db.execute('SELECT value FROM settings WHERE name=?',(storage.setting_key('character_progress'),)).fetchone()
    if row:
        value=json.loads(row[0])
    else:
        # Existing worlds can have a profile-local checkpoint made before EXP
        # had a scoped settings key. Never copy the old shared key to a guest.
        exp=state.get('char_exp')
        if type(exp) is not int or not 0<=exp<=0x7fffffff:
            exp=0
            for r in db.execute('SELECT frame FROM lobby_frames ORDER BY ordinal'):
                frame=bytes(r[0])
                if len(frame)>=22 and struct.unpack_from('<H',frame,2)[0]==1016:
                    exp=max(0,struct.unpack_from('<i',frame,18)[0]);break
        value=dict(level=state['level'],exp=exp)
    if (type(value.get('level')) is not int or not 1<=value['level']<=255 or
            type(value.get('exp')) is not int or not 0<=value['exp']<=0x7fffffff):
        raise RewardError('character_invalid','Tiến trình nhân vật không hợp lệ; chưa nhận quà.')
    return value


def plan(db,state,amount):
    value=snapshot(db,state)
    if type(amount) is not int or amount<0 or value['exp']>0x7fffffff-amount:
        raise RewardError('experience_overflow','EXP vượt giới hạn native; chưa nhận quà.')
    value=dict(value,exp=value['exp']+amount)
    maximum=max(levels())
    while value['level']<maximum:
        need=levels().get(value['level'])
        if not need or value['exp']<need:break
        value['exp']-=need;value['level']+=1
    return value


def commit(db,value):
    db.execute('INSERT INTO settings VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value',
               (storage.setting_key('character_progress'),json.dumps(value,separators=(',',':'))))


def sync(db,state):
    value=snapshot(db,state);state.update(level=value['level'],char_exp=value['exp'])
    return value


def login_payload(body,state):
    if 'char_exp' not in state:return body
    data=bytearray(body);data[5]=state['level'];struct.pack_into('<i',data,10,state['char_exp'])
    return bytes(data)


def packet(db,state,value):
    """Build the full CHAR_BASIC with current appearance, stamina and rank."""
    import characters,cosmetic_shop,inventory,military_rank,pve_stamina
    from characters import pstr,read_string
    for row in db.execute('SELECT frame FROM lobby_frames ORDER BY ordinal'):
        frame=bytes(row[0])
        if len(frame)>=134 and struct.unpack_from('<H',frame,2)[0]==1016:
            body=frame[8:];_,pos=read_string(body,126);_,end=read_string(body,pos)
            data=bytearray(body[:126]);struct.pack_into('<I',data,0,state['char_id'])
            data[4:6]=bytes((state['sex'],value['level']));struct.pack_into('<i',data,10,value['exp'])
            struct.pack_into('<H',data,118,inventory.grocery_capacity(db)-45)
            from character_info import public_vip_payload
            body=public_vip_payload(db,data,state,state['char_id'])+pstr(state['name'])+pstr(state['char_uuid'])+body[end:]
            body=cosmetic_shop.login_payload(1016,body,cosmetic_shop.snapshot(db))
            body=military_rank.login_payload(body,military_rank.stars(db))
            body=pve_stamina.login_payload(body,pve_stamina.snapshot(db))
            return 1016,body
    raise RewardError('character_missing','Thiếu bản ghi nhân vật native; chưa nhận quà.')
