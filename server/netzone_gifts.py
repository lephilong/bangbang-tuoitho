"""Giftcode redemption delivers one durable mail; claiming owns all rewards."""
import json
import re
import time

import characters
import cosmetic_shop
import events_welfare
import netzone_events as events
import offline_mail
import storage
from mail_rewards import RewardError


def initialize():
    with storage.connection(write=True) as db:
        db.execute('CREATE TABLE IF NOT EXISTS bb_giftcode_delivery(profile_id INTEGER NOT NULL,code TEXT NOT NULL,mail_id TEXT NOT NULL,PRIMARY KEY(profile_id,code))')
        db.execute('CREATE TABLE IF NOT EXISTS bb_giftcode_mail_bonus(mail_id TEXT PRIMARY KEY REFERENCES offline_mail_v1(id) ON DELETE CASCADE,profile_id INTEGER NOT NULL,thew INTEGER NOT NULL CHECK(thew BETWEEN 0 AND 32767))')


def _clean(code):
    if not isinstance(code,str) or len(code)>256:raise RewardError('code_invalid','Kiểm tra lại mã quà tặng.')
    return re.sub(r'\s+','',code).upper()


def _status(db,ident):
    claimed={r[0] for r in db.execute('SELECT code FROM bb_giftcode_claims WHERE profile_id=?',(ident,))}
    mails={r[0]:dict(mailId=r[1],mailClaimed=r[2] is not None,mailRemoved=r[3] is None) for r in db.execute('SELECT d.code,d.mail_id,COALESCE(m.claimed_at,s.claimed_at),m.id FROM bb_giftcode_delivery d LEFT JOIN offline_mail_v1 m ON m.id=d.mail_id AND m.profile_id=d.profile_id LEFT JOIN offline_mail_send_v1 s ON s.mail_id=d.mail_id AND s.profile_id=d.profile_id WHERE d.profile_id=?',(ident,))}
    return dict(success=True,profileId=ident,campaigns=[dict(code=code,title=spec['title'],description=spec['desc'],claimed=code in claimed,legacyReceived=code in claimed and code not in mails,**mails.get(code,{})) for code,spec in events_welfare.GIFTCODES.items()])


def status(username):
    ident=characters.for_username(username)
    with storage.connection() as db:return _status(db,ident)


def perform(username,payload):
    if (not isinstance(payload,dict) or set(payload)!={'action','operationId','code'} or payload.get('action')!='giftcode_redeem'
            or not isinstance(payload.get('operationId'),str) or not events.ID.fullmatch(payload['operationId'])):
        raise RewardError('intent_invalid','Nội dung đổi mã không hợp lệ.')
    code=_clean(payload['code']);spec=events_welfare.GIFTCODES.get(code)
    if not spec:raise RewardError('code_invalid','Mã Giftcode không hợp lệ hoặc đã hết hạn.')
    intent=dict(action='giftcode_redeem',code=code);op=payload['operationId']
    with storage.connection(write=True) as db:
        ident=characters.for_username(username,db)
        with storage.for_profile(ident):
            old=db.execute('SELECT intent,result FROM bb_event_receipts WHERE profile_id=? AND operation_id=?',(ident,op)).fetchone()
            if old:
                if json.loads(old['intent'])!=intent:raise RewardError('operation_conflict','Mã thao tác đã dùng cho nội dung khác.')
                receipt=json.loads(old['result'])
            else:
                state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0])
                if state.get('battle') or state.get('tank_selection'):raise RewardError('gift_phase','Về sảnh hoặc phòng chờ để đổi mã.')
                if db.execute('SELECT 1 FROM bb_giftcode_claims WHERE profile_id=? AND code=?',(ident,code)).fetchone():
                    raise RewardError('already_claimed','Bạn đã đổi mã này. Kiểm tra Hòm thư hoặc lịch sử quà đã nhận.')
                rewards=[dict(kind='currency',id=k,quantity=int(spec[k])) for k in ('cash','golden','gift') if spec[k]>0]
                delivery=offline_mail.deliver_system(db,ident,'Giftcode: '+spec['title'],
                    'Quà từ mã '+code+'. Nhận toàn bộ quà trong thư để cộng vào nhân vật. Có '+str(spec['thew'])+' Thể lực kèm theo.',rewards,'system-gift-'+str(ident)+'-'+code)
                db.execute('INSERT INTO bb_giftcode_delivery VALUES(?,?,?)',(ident,code,delivery['mail_id']))
                db.execute('INSERT INTO bb_giftcode_mail_bonus VALUES(?,?,?)',(delivery['mail_id'],ident,spec['thew']))
                db.execute('INSERT INTO bb_giftcode_claims VALUES(?,?,?)',(ident,code,int(time.time())))
                receipt=dict(operationId=op,profileId=ident,intent=intent,rewards=[],mailId=delivery['mail_id'],message='Đổi mã thành công. Quà đã gửi vào Hòm thư của nhân vật.')
                db.execute('INSERT INTO bb_event_receipts VALUES(?,?,?,?,?)',(ident,op,events._json(intent),events._json(receipt),int(time.time())))
            result=_status(db,ident)
    offline_mail.notify(ident)
    return dict(success=True,receipt=receipt,status=result)


def legacy_redeem(username,code):
    clean=_clean(code);result=perform(username,dict(action='giftcode_redeem',operationId='legacy-gift-'+clean,code=clean))
    ident=result['status']['profileId']
    with storage.for_profile(ident),storage.connection() as db:cur=cosmetic_shop.snapshot(db)['currency']
    return dict(success=True,code=clean,message=result['receipt']['message'],mailId=result['receipt']['mailId'],currency=dict(cash=cur[0],golden=cur[1],silver=cur[2]))
