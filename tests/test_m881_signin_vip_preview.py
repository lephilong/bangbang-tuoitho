"""VIP sign-in preview uses the inspected owner's entitlement, never grants it."""
import json
import time
from unittest.mock import patch

from test_netzone_meta import MetaFixture
import netzone_meta as meta
import storage


class SigninVipPreviewTests(MetaFixture):
    def vip(self, points, expires, profile=1):
        with storage.connection(write=True) as db:
            state = json.loads(db.execute(
                'SELECT state FROM worlds WHERE profile_id=?', (profile,)).fetchone()[0])
            state.update(char_vippoint=points, char_vip_time=expires)
            db.execute('UPDATE worlds SET state=? WHERE profile_id=?',
                       (json.dumps(state), profile))

    def test_current_vip_gift_is_separate_from_monthly_signin_gift(self):
        stamp = int(time.time())
        self.vip(840, stamp + 3600)
        before, receipts = self.money(), self.receipts()
        preview = meta.status('user1')['signin']['vipGift']
        self.assertEqual((preview['level'], preview['previewLevel'], preview['itemId']),
                         (1, 1, 2001104))
        self.assertEqual([(r['kind'], r['id'], r['quantity'])
                          for r in preview['contents']], [
                              ('currency', 'golden', 5000),
                              ('item', 3000051, 40), ('item', 2600004, 1),
                              ('item', 3700003, 1), ('item', 8000006, 10)])
        self.assertEqual(self.money(), before)
        self.assertEqual(self.receipts(), receipts)
        self.assertEqual(self.count(2600004), 0)

    def test_expired_or_other_owner_never_inherits_active_vip(self):
        stamp = int(time.time())
        self.vip(1000, stamp + 3600)
        self.vip(1000, stamp, profile=2)
        with patch.object(meta.time, 'time', return_value=stamp):
            active = meta.status('user1')['signin']['vipGift']
            expired = meta.status('user2')['signin']['vipGift']
        self.assertEqual((active['level'], active['itemId']), (2, 2001105))
        self.assertEqual((expired['level'], expired['previewLevel'], expired['itemId']),
                         (0, 1, 2001104))
        self.assertTrue(expired['previewOnly'])
        self.assertEqual(self.count(8000006, profile=2), 0)

    def test_vip_preview_does_not_allow_opening_unapproved_vip_pack(self):
        self.vip(840, int(time.time()) + 3600)
        self.grant(2001104, 1)
        before, receipts = self.money(), self.receipts()
        self.assertEqual(meta.status('user1')['signin']['vipGift']['itemId'], 2001104)
        with self.assertRaises(ValueError):
            self.action('open_pack', itemId=2001104)
        self.assertEqual(self.count(2001104), 1)
        self.assertEqual(self.count(2600004), 0)
        self.assertEqual(self.money(), before)
        self.assertEqual(self.receipts(), receipts)

    def test_all_source_tiers_have_display_only_gift_contents(self):
        expires = int(time.time()) + 3600
        for tier in meta.catalog()['vipPrivileges']:
            with self.subTest(level=tier['nId']):
                self.vip(tier['nPoint'], expires)
                gift = meta.status('user1')['signin']['vipGift']
                self.assertEqual(gift['level'], tier['nId'])
                self.assertEqual(gift['itemId'], tier['nVipGift'])
                self.assertTrue(gift['contents'])
                self.assertFalse(gift['previewOnly'])
