"""Exercise native calendar rewards through the real event transaction seam."""
from datetime import datetime
import calendar
from unittest.mock import patch

from test_netzone_meta import MetaFixture
import netzone_events as events
import netzone_meta as meta
import character_progress
import inventory
import storage


class OriginalSignInTests(MetaFixture):
    def test_december_first_grants_native_pack_without_extra_roll_or_horns(self):
        with patch.object(meta, '_today', return_value=datetime(2026, 12, 1, tzinfo=events.VN)):
            before = self.money()
            with patch.object(meta.secrets, 'randbelow', side_effect=AssertionError('fixed gift must not roll')):
                result = self.action('signin', op='original-december-first')
            self.assertEqual(result['receipt']['rewards'][0]['id'], 2000604)
            self.assertEqual(self.count(2000604), 1)
            self.assertEqual(self.count(2600004), 0)
            self.assertEqual(self.money(), before)
            self.action('open_pack', itemId=2000604)
            self.assertEqual(self.money()[1], before[1] + 25000)
            self.assertEqual(self.count(3000148), 3)
            self.assertEqual(self.count(2600004), 0)

    def test_original_currency_enum_and_fixed_egg_in_pack(self):
        before = self.money()
        self.grant(2000602, 1)
        self.action('open_pack', itemId=2000602)
        self.assertEqual(self.money(), [before[0] + 5, before[1] + 15000, before[2]])
        self.grant(2000605, 1)
        self.action('open_pack', itemId=2000605)
        self.assertEqual(self.money()[2], before[2] + 3)
        self.grant(2000652, 1)
        with patch.object(meta.secrets, 'randbelow', side_effect=AssertionError('fixed egg must not roll')):
            self.action('open_pack', itemId=2000652)
        self.assertEqual(self.count(2003077), 2)

    def test_server_calendar_exposes_native_pack_for_each_date(self):
        with patch.object(meta, '_today', return_value=datetime(2026, 12, 1, tzinfo=events.VN)):
            sign = meta.status('user1')['signin']
        self.assertEqual(len(sign['calendar']), 31)
        self.assertEqual([r['itemId'] for r in sign['calendar'][:7]],
                         [2000604, 2000605, 2000606, 2000607, 2000601, 2000602, 2000603])
        self.assertEqual(sign['stageRewards']['21']['itemId'], 2000652)
        self.assertEqual(sign['calendar'][3]['contents'][-1]['id'], 2003077)

    def test_each_calendar_date_and_leap_day_has_one_source_template(self):
        for year in (2024, 2026):
            for month in range(1, 13):
                for day in range(1, calendar.monthrange(year, month)[1] + 1):
                    row=meta._signin_template(month, 0, day)
                    if month==2 and day==29:
                        self.assertIsNone(row)
                    else:
                        self.assertIn(row['nItemId1'], meta.SIGNIN_PACKS)
                for target in (5, 12, 21):
                    self.assertIn(meta._signin_template(month, 1, target)['nItemId1'], meta.SIGNIN_PACKS)

    def test_full_bag_keeps_claim_and_fixed_pack_available_for_retry(self):
        self.grant(2000602, 1)
        self.grant(3000001, 1)
        with storage.for_profile(1), storage.connection(write=True) as db:
            bags=inventory.load(db);item=bags['3'][0]
            bags['3']=[dict(item,slot_no=n,uuid='occupied-'+str(n)) for n in range(135)]
            inventory.save(bags,db)
        before = self.money()
        with self.assertRaises(ValueError):
            self.action('open_pack', itemId=2000602, op='full-bag-open')
        self.assertEqual(self.count(2000602), 1)
        self.assertEqual(self.money(), before)
        self.assertEqual(self.receipts(), 0)

    def test_missing_leap_day_does_not_break_month_or_invent_rewards(self):
        with patch.object(meta, '_today', return_value=datetime(2028, 2, 29, tzinfo=events.VN)):
            sign=meta.status('user1')['signin']
            self.assertEqual(len(sign['calendar']),29)
            self.assertFalse(sign['canSignIn'])
            self.assertEqual(sign['dailyRewards'],[])
            with self.assertRaises(ValueError):self.action('signin')
            self.assertEqual(self.receipts(),0)

    def test_bonfire_thresholds_follow_personal_milestones(self):
        import characters
        self.assertEqual([q['nCheckCount'] for q in meta.catalog()['bonfireMilestones']], [50, 200, 500, 1000])
        day = meta._today().strftime('%Y-%m-%d')
        with storage.connection(write=True) as db:
            db.execute('INSERT INTO bb_bonfire_days VALUES(?,?)', (day, 1000))
        # The old communal counter never opens a personal milestone.
        with self.assertRaises(ValueError):
            self.action('bonfire_claim', questId=7181)
        ident = characters.for_username('user1')
        with storage.connection(write=True) as db:
            db.execute('INSERT INTO bb_bonfire_scores VALUES(?,?)', (ident, 49))
        with self.assertRaises(ValueError):
            self.action('bonfire_claim', questId=7181)
        with storage.connection(write=True) as db:
            db.execute('UPDATE bb_bonfire_scores SET score=50 WHERE profile_id=?', (ident,))
        self.action('bonfire_claim', questId=7181)
        self.assertEqual(self.count(2001513), 1)

    def test_growth_grants_configured_exp_once_in_shared_transaction(self):
        quest = next(q for q in events.catalog()['growthQuests'] if q.get('nRewardExp'))
        with storage.for_profile(1), storage.connection() as db:
            before = character_progress.snapshot(db, {'level': 23})
        progress = dict(character=99, tank=11, pet_level=99, pet_power=1000000)
        with patch.object(events, '_growth_progress', return_value=progress), patch.object(character_progress, 'packet', return_value=(1016, b'fixture')):
            result = self.act('growth', questId=quest['nQuestId'], op='native-growth-exp')
            self.assertEqual(result['receipt'], self.act('growth', questId=quest['nQuestId'], op='native-growth-exp')['receipt'])
        with storage.for_profile(1), storage.connection() as db:
            after = character_progress.snapshot(db, {'level': 23})
        self.assertEqual(after['exp'], before['exp'] + quest['nRewardExp'])
        self.assertIn({'kind': 'experience', 'id': 'character', 'name': 'EXP nhân vật', 'quantity': quest['nRewardExp']}, result['receipt']['rewards'])
