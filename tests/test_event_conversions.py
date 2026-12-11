from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch
from test_foundation import FoundationFixture
import cosmetic_shop
import events_welfare as events
import pve_stamina
import storage


class EventConversionTests(FoundationFixture):
    def setUp(self):
        super().setUp()
        events.initialize()
        with storage.connection(write=True) as db:
            db.execute("CREATE TABLE lobby_frames(ordinal INTEGER,frame BLOB)")
        self.enqueue = patch.object(events.social_quests, 'enqueue_packets')
        self.enqueue.start()
        self.addCleanup(self.enqueue.stop)
        for ident in (1, 2):
            with storage.for_profile(ident), storage.connection(write=True) as db:
                cosmetic_shop._set(db, cosmetic_shop.PROFILE, dict(currency=[10000] * 6))
                pve_stamina._save(db, dict(version=1, thew=100, thew_buy=0, thew_vip=0))

    def wallet(self, ident=1):
        with storage.for_profile(ident), storage.connection() as db:
            return cosmetic_shop.snapshot(db)['currency'][:3]

    def receipts(self):
        with storage.connection() as db:
            return db.execute('SELECT count(*) FROM bb_conversion_receipts').fetchone()[0]

    def test_concurrent_retry_charges_once_and_returns_same_receipt(self):
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(lambda _: events.convert_item('user1', 'silver_to_cash', 'test-operation-1'), range(2)))
        self.assertEqual(results[0], results[1])
        self.assertEqual(self.wallet(), [11000, 8000, 10000])
        self.assertEqual(self.receipts(), 1)

    def test_receipt_cannot_be_reused_for_different_recipe(self):
        events.convert_item('user1', 'silver_to_cash', 'test-operation-1')
        with self.assertRaises(ValueError):
            events.convert_item('user1', 'supply_bundle', 'test-operation-1')
        self.assertEqual(self.wallet(), [11000, 8000, 10000])

    def test_same_operation_is_scoped_to_account(self):
        for user in ('user1', 'user2'):
            events.convert_item(user, 'silver_to_cash', 'test-operation-1')
        self.assertEqual(self.wallet(1), self.wallet(2))
        self.assertEqual(self.receipts(), 2)

    def test_insufficient_funds_does_not_commit_receipt(self):
        with storage.for_profile(1), storage.connection(write=True) as db:
            cosmetic_shop._set(db, cosmetic_shop.PROFILE, dict(currency=[0] * 6))
        with self.assertRaises(ValueError):
            events.convert_item('user1', 'silver_to_cash', 'test-operation-1')
        self.assertEqual(self.wallet(), [0, 0, 0])
        self.assertEqual(self.receipts(), 0)

    def test_reward_failure_rolls_back_money_and_receipt(self):
        with patch.object(pve_stamina, '_save', side_effect=RuntimeError('test failure')):
            with self.assertRaises(RuntimeError):
                events.convert_item('user1', 'supply_bundle', 'test-operation-1')
        self.assertEqual(self.wallet(), [10000] * 3)
        self.assertEqual(self.receipts(), 0)

    def test_legacy_garage_without_operation_remains_supported(self):
        self.assertTrue(events.convert_item('user1', 'silver_to_cash')['success'])
        self.assertEqual(self.wallet(), [11000, 8000, 10000])

    def test_invalid_operation_cannot_charge(self):
        for operation in ('', 'short', {}, 'x' * 65):
            with self.assertRaises(ValueError):
                events.convert_item('user1', 'silver_to_cash', operation)
        self.assertEqual(self.wallet(), [10000] * 3)

    def test_status_reports_actual_weighted_odds(self):
        status = events.get_status('user1')
        self.assertEqual(status['profileId'], 1)
        self.assertAlmostEqual(sum(s['probability'] for s in status['wheel']['slots']), 1)
        self.assertEqual(status['wheel']['slots'][7]['probability'], .03)
