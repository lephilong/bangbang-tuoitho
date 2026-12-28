from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import json
from unittest.mock import patch

import test_netzone_events as event_fixtures
import netzone_meta as meta
import netzone_events as events
import mail_rewards
import storage


class MetaFixture(event_fixtures.NativeEventTests):
    """Use the real transaction fixture, without rerunning its inherited cases."""
    def setUp(self):
        super().setUp();meta.initialize()
    def action(self,action,user='user1',op=None,**fields):
        self.sequence+=1
        return meta.perform(user,dict(action=action,operationId=op or f'meta-test-{self.sequence:04}',**fields))


class MetaTests(MetaFixture):
    def test_monthly_signin_once_retry_and_other_account(self):
        first=self.action('signin',op='signin-retry')
        self.assertEqual(first['receipt'],self.action('signin',op='signin-retry')['receipt'])
        with self.assertRaises(ValueError):self.action('signin')
        self.assertTrue(self.action('signin',user='user2')['success'])
        self.assertEqual(first['status']['signin']['count'],1)

    def test_signin_month_rollover_and_server_day(self):
        for date in [datetime(2026,11,30,23,59,tzinfo=events.VN),datetime(2026,12,1,0,0,tzinfo=events.VN)]:
            with patch.object(meta,'_today',return_value=date):
                self.assertEqual(self.action('signin')['status']['signin']['count'],1)

    def test_signin_stage_needs_count_and_claim_order(self):
        with self.assertRaises(ValueError):self.action('signin_stage',target=5)
        month=meta._today().strftime('%Y-%m')
        with storage.connection(write=True) as db:
            for d in range(1,13):db.execute('INSERT INTO bb_month_signin VALUES(?,?,?,?)',(1,month,d,0))
        with self.assertRaises(ValueError):self.action('signin_stage',target=12)
        self.action('signin_stage',target=5)
        self.action('signin_stage',target=12)
        with self.assertRaises(ValueError):self.action('signin_stage',target=12)
        self.assertEqual(meta.status('user1')['signin']['stages'],[5,12])

    def test_legacy_checkin_claims_migrate_without_extra_rewards(self):
        with storage.connection(write=True) as db:
            db.execute('CREATE TABLE bb_checkin_days(profile_id INTEGER,day_no INTEGER,day_key TEXT,claimed_at INTEGER)')
            db.execute('INSERT INTO bb_checkin_days VALUES(?,?,?,?)',(1,1,meta._today().strftime('%Y-%m-%d'),10))
        before=self.money();meta.initialize();meta.initialize()
        with self.assertRaises(ValueError):self.action('signin')
        self.assertEqual(self.money(),before)

    def test_bonfire_exchange_feed_personal_score_and_receipt(self):
        self.grant(meta.SHARD,5)
        self.action('bonfire_convert',recipeId=990041)
        self.assertEqual(self.count(meta.WOOD),1)
        r=self.action('bonfire_feed',op='bonfire-retry')
        self.assertEqual(self.count(meta.WOOD),0)
        self.assertEqual(r['status']['bonfire']['total'],1)
        self.assertEqual(r['status']['bonfire']['score'],1)
        self.assertEqual(meta.status('user2')['bonfire']['total'],1)
        self.assertEqual(meta.status('user2')['bonfire']['score'],0)
        self.assertEqual(r['receipt'],self.action('bonfire_feed',op='bonfire-retry')['receipt'])
        self.assertEqual(meta.status('user1')['bonfire']['total'],1)
        self.assertEqual(meta.status('user1')['bonfire']['score'],1)

    def test_bonfire_milestone_personal_lifetime_and_pack_open(self):
        import characters
        day=meta._today().strftime('%Y-%m-%d')
        with storage.connection(write=True) as db:db.execute('INSERT INTO bb_bonfire_days VALUES(?,1000)',(day,))
        # Communal daily totals no longer unlock personal milestones.
        with self.assertRaises(ValueError):self.action('bonfire_claim',questId=7181)
        ids={user:characters.for_username(user) for user in ('user1','user2')}
        for user,ident in ids.items():
            with storage.connection(write=True) as db:db.execute('INSERT INTO bb_bonfire_scores VALUES(?,?) ON CONFLICT(profile_id) DO UPDATE SET score=excluded.score',(ident,50))
        for user in ids:self.action('bonfire_claim',user=user,questId=7181)
        self.assertEqual(self.count(2001513),1)
        self.assertEqual(self.count(2001513,profile=ids['user2']),1)
        self.assertTrue(meta.status('user1')['bonfire']['stages'][0]['claimed'])
        with self.assertRaises(ValueError):self.action('bonfire_claim',questId=7181)
        with self.assertRaises(ValueError):self.action('bonfire_claim',questId=7183)
        with storage.connection(write=True) as db:db.execute('UPDATE bb_bonfire_scores SET score=200 WHERE profile_id=?',(ids['user1'],))
        self.action('bonfire_claim',questId=7183)
        self.assertEqual(self.count(2001515),1)
        before=self.money();self.action('open_pack',itemId=2001513)
        self.assertEqual(self.count(2001513),0)
        self.assertEqual(self.money()[1],before[1]+40000)

    def test_mystery_stock_shared_once_per_account_and_period_guard(self):
        with patch.object(meta,'catalog',return_value={**meta.catalog(),'mystery':{**meta.catalog()['mystery'],'stock':1}}):
            status=meta.status('user1');period=status['mystery']['period']
            def buy(user):
                try:return self.action('mystery_buy',user=user,period=period,slot=0)['success']
                except ValueError:return False
            with ThreadPoolExecutor(max_workers=2) as pool:results=list(pool.map(buy,['user1','user2']))
            self.assertEqual(sum(results),1)
            self.assertEqual(meta.status('user1')['mystery']['slots'][0]['left'],0)
        with self.assertRaises(ValueError):self.action('mystery_buy',period=period-1,slot=0)

    def test_mystery_lost_ack_does_not_charge_twice(self):
        period=meta.status('user1')['mystery']['period'];before=self.money()[0]
        first=self.action('mystery_buy',period=period,slot=0,op='mystery-retry')
        self.assertEqual(first['receipt'],self.action('mystery_buy',period=period,slot=0,op='mystery-retry')['receipt'])
        self.assertEqual(self.money()[0],before-599)

    def test_recipe_costs_and_rewards_are_authoritative(self):
        recipe=next(r for r in meta.catalog()['conversions'] if r['nId']==23)
        for ident,count in meta._recipe_costs(recipe,2):self.grant(ident,count)
        row=self.action('convert',recipeId=23,quantity=2)
        for ident,count in meta._recipe_costs(recipe,2):self.assertEqual(self.count(ident),0)
        self.assertEqual(self.count(recipe['nNewItemId']),2*recipe['nNewItemCount'])
        with self.assertRaises(ValueError):self.action('convert',recipeId=23,quantity=1)

    def test_tank_fragment_conversion_grants_card_level_without_equipping(self):
        recipe=next(r for r in meta.catalog()['conversions'] if r['nId']==900001)
        for ident,count in meta._recipe_costs(recipe,1):self.grant(ident,count)
        self.action('convert',recipeId=recipe['nId'],quantity=1)
        with storage.connection() as db:
            tanks=[json.loads(r[0]) for r in db.execute('SELECT data FROM garage WHERE profile_id=1')]
        self.assertEqual(tanks[0]['tank_id'],recipe['nTankId'])
        self.assertEqual(tanks[0]['level'],5)
        with self.assertRaises(ValueError):self.action('convert',recipeId=recipe['nId'],quantity=1)

    def test_commit_failure_does_not_advance_bonfire_or_signin(self):
        self.grant(meta.WOOD,1)
        with patch.object(mail_rewards,'commit_plan',side_effect=RuntimeError('test rollback')):
            for action in ('bonfire_feed','signin'):
                with self.assertRaises(RuntimeError):self.action(action)
        status=meta.status('user1')
        self.assertEqual(status['bonfire']['total'],0)
        self.assertEqual(status['bonfire']['score'],0)
        self.assertEqual(status['signin']['count'],0)
        self.assertEqual(self.count(meta.WOOD),1)

    def test_tampered_prices_progress_or_boolean_quantities_rejected(self):
        for payload in [dict(action='mystery_buy',period=1,slot=0,price=0),dict(action='signin',day=1),dict(action='convert',recipeId=23,quantity=True)]:
            with self.assertRaises(ValueError):meta.perform('user1',dict(operationId='tampered-meta',**payload))

    def test_wood_daily_quest_uses_completed_match_uuids(self):
        with self.assertRaises(ValueError):self.action('wood_quest')
        day=meta._today().strftime('%Y-%m-%d')
        with storage.connection(write=True) as db:
            for n in range(10):db.execute('INSERT INTO bb_lucky_matches VALUES(?,?,?,?)',(1,'match-'+str(n),day,0))
        self.action('wood_quest')
        self.assertEqual(self.count(meta.SHARD),10)
        with self.assertRaises(ValueError):self.action('wood_quest')


# The fixture borrows setup/helpers only; its parent's independent cases remain
# collected once in test_netzone_events, not repeated as meta coverage.
for _name in list(vars(event_fixtures.NativeEventTests)):
    if _name.startswith('test_'):
        setattr(MetaFixture,_name,None)
