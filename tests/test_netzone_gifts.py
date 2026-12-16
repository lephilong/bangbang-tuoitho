import json
import struct
from unittest.mock import patch

from test_netzone_quests import QuestFixture
import events_welfare
import netzone_gifts as gifts
import offline_mail
import pve_stamina
import storage


class GiftTests(QuestFixture):
    def setUp(self):
        super().setUp();events_welfare.initialize();offline_mail.initialize(start_worker=False);gifts.initialize()
    def redeem(self,code='TANTHU2026',user='user1',op='gift-retry'):
        return gifts.perform(user,dict(action='giftcode_redeem',code=code,operationId=op))
    def mail_claim(self,mail_id,profile=1,action='claim'):
        with storage.for_profile(profile),storage.connection() as db:
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(profile,)).fetchone()[0])
            data=json.dumps(dict(v=1,action=action,request_id='mail-claim-test',mail_id=mail_id)).encode()
            packets,error=offline_mail.apply(state,struct.pack('<H',len(data))+data,db)
            reply=json.loads(packets[-1][1][2:]);return reply,error

    def test_redeem_lost_ack_delivers_once_and_wallet_waits_for_mail_claim(self):
        before=self.money();first=self.redeem();mail=first['receipt']['mailId']
        self.assertEqual(first['receipt'],self.redeem()['receipt']);self.assertEqual(self.money(),before)
        with storage.connection() as db:self.assertEqual(db.execute('SELECT count(*) FROM offline_mail_v1').fetchone()[0],1)
        reply,error=self.mail_claim(mail);self.assertIsNone(error);self.assertFalse(reply['already_claimed']);self.assertEqual(reply['mail']['stamina_bonus'],150)
        self.assertEqual(self.money(),[before[0]+5000,before[1]+5000,before[2]+10000])
        with storage.for_profile(1),storage.connection() as db:self.assertEqual(pve_stamina.snapshot(db)['thew'],250)
        old=self.money();reply,error=self.mail_claim(mail);self.assertIsNone(error);self.assertTrue(reply['already_claimed']);self.assertEqual(self.money(),old)

    def test_claimed_and_deleted_mail_keeps_delivery_history(self):
        mail=self.redeem()['receipt']['mailId'];self.mail_claim(mail);reply,error=self.mail_claim(mail,action='delete');self.assertIsNone(error)
        row=next(r for r in gifts.status('user1')['campaigns'] if r['code']=='TANTHU2026')
        self.assertTrue(row['mailClaimed']);self.assertTrue(row['mailRemoved'])

    def test_other_account_cannot_claim_and_same_code_is_personal(self):
        mail=self.redeem()['receipt']['mailId'];reply,error=self.mail_claim(mail,2);self.assertTrue(error)
        other=self.redeem(user='user2');self.assertNotEqual(mail,other['receipt']['mailId'])

    def test_legacy_received_code_does_not_create_a_second_mail(self):
        with storage.connection(write=True) as db:db.execute('INSERT INTO bb_giftcode_claims VALUES(?,?,?)',(1,'TANTHU2026',1))
        with self.assertRaises(ValueError):self.redeem()
        self.assertTrue(next(r for r in gifts.status('user1')['campaigns'] if r['code']=='TANTHU2026')['legacyReceived'])

    def test_legacy_endpoint_uses_delivery_and_stable_receipt(self):
        before=self.money();first=events_welfare.redeem_giftcode('user1','  tAnThu2026  ')
        again=events_welfare.redeem_giftcode('user1','TANTHU2026');self.assertEqual(first['mailId'],again['mailId']);self.assertEqual(before,self.money())

    def test_full_mailbox_preserves_code_and_transaction_failure_preserves_delivery(self):
        with storage.connection(write=True) as db:
            for n in range(30):offline_mail.deliver_system(db,1,'Protected','Unclaimed',[dict(kind='currency',id='cash',quantity=1)],'protected-mail-'+str(n))
        with self.assertRaises(ValueError):self.redeem()
        self.assertFalse(gifts.status('user1')['campaigns'][0]['claimed'])
        with storage.connection() as db:self.assertEqual(db.execute('SELECT count(*) FROM offline_mail_v1').fetchone()[0],30)
        with patch.object(offline_mail,'json_text',side_effect=RuntimeError('serialization failure')):
            with self.assertRaises(RuntimeError):self.redeem(user='user2')
        with storage.connection() as db:self.assertEqual(db.execute('SELECT count(*) FROM offline_mail_v1 WHERE profile_id=2').fetchone()[0],0)

    def test_stamina_overflow_keeps_all_rewards_in_mail(self):
        mail=self.redeem()['receipt']['mailId'];before=self.money()
        with storage.for_profile(1),storage.connection(write=True) as db:pve_stamina._save(db,dict(version=1,thew=32700,thew_buy=0,thew_vip=0))
        reply,error=self.mail_claim(mail);self.assertTrue(error);self.assertFalse(reply['ok']);self.assertEqual(before,self.money())
        with storage.connection() as db:self.assertIsNone(db.execute('SELECT claimed_at FROM offline_mail_v1 WHERE id=?',(mail,)).fetchone()[0])
