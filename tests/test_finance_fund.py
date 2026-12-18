from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import json
from pathlib import Path
from unittest.mock import patch

from test_netzone_quests import QuestFixture
import character_progress
import cosmetic_shop
import finance_fund as fund
import mail_rewards
import storage


class FinanceTests(QuestFixture):
    def setUp(self):
        super().setUp();fund.initialize()
        self.clock=patch.object(fund,'_now',return_value=int(datetime.fromisoformat('2026-12-19T23:59:59+07:00').timestamp()))
        self.now=self.clock.start();self.addCleanup(self.clock.stop)
    def action(self,action='fund_buy',user='user1',op=None,**extra):
        self.sequence+=1
        return fund.perform(user,dict(action=action,operationId=op or 'finance-test-'+str(self.sequence),campaignId=fund.catalog()['campaignId'],**extra))

    def test_finance_catalog_preserves_verified_source_price_level_and_reward_rows(self):
        root=Path(__file__).resolve().parents[1]
        math=json.loads((root/'docs/evidence/EVENT_MATH_SOURCE.json').read_text(encoding='utf-8'))
        script=next(row['szScript'] for row in math['mathScripts'] if row['nId']=='93')
        constants=dict(part.split('=') for part in script.split(';'))
        rows=json.loads((root/'docs/evidence/EVENTS_REMAINING_SOURCE.json').read_text(encoding='utf-8'))['finance']
        self.assertEqual(fund.catalog()['price'],int(constants['PRICE2']))
        self.assertEqual(fund.catalog()['minimumLevel'],int(constants['MINLV']))
        self.assertEqual(fund.catalog()['dailyGift'],[int(row['nMoney']) for row in sorted(rows,key=lambda r:int(r['nDay']))])

    def test_finance_purchase_real_debit_claim_next_calendar_day_and_catchup(self):
        before=self.money();first=self.action(op='finance-buy-retry')
        self.assertEqual(self.money(),[before[0]-100,*before[1:]])
        self.assertEqual(first['receipt'],self.action(op='finance-buy-retry')['receipt'])
        with self.assertRaises(ValueError):self.action()
        self.assertTrue(fund.status('user1')['days'][0]['ready'])
        self.assertFalse(fund.status('user1')['days'][1]['ready'])
        with self.assertRaises(ValueError):self.action('fund_claim',day=2)
        self.now.return_value+=1
        result=self.action('fund_claim',day=2,op='finance-day-two')
        self.assertEqual(self.money()[2],before[2]+10)
        self.assertEqual(result['receipt'],self.action('fund_claim',day=2,op='finance-day-two')['receipt'])
        self.now.return_value+=6*86400
        for day in [7,1,6,3,5,4]:self.action('fund_claim',day=day)
        self.assertEqual(self.money()[2],before[2]+80)
        self.assertEqual(fund.status('user1')['claimedGift'],80)
        fund.initialize()
        self.assertTrue(all(day['claimed'] for day in fund.status('user1')['days']))
        with self.assertRaises(ValueError):self.action('fund_claim',day=7)

    def test_finance_account_scope_concurrent_buy_and_concurrent_claim(self):
        def buy(_):
            try:self.action();return True
            except ValueError:return False
        with ThreadPoolExecutor(max_workers=2) as pool:self.assertEqual(sum(pool.map(buy,range(2))),1)
        self.assertIsNone(fund.status('user2')['boughtAt'])
        before=self.money()[2]
        def claim(_):
            try:self.action('fund_claim',day=1);return True
            except ValueError:return False
        with ThreadPoolExecutor(max_workers=2) as pool:self.assertEqual(sum(pool.map(claim,range(2))),1)
        self.assertEqual(self.money()[2],before+20)
        self.action(user='user2');self.assertFalse(fund.status('user2')['days'][0]['claimed'])

    def test_finance_level_cash_phase_campaign_and_intent_guards(self):
        before=self.money()
        with storage.for_profile(1),storage.connection(write=True) as db:character_progress.commit(db,dict(level=15,exp=0))
        with self.assertRaises(ValueError):self.action()
        with storage.for_profile(1),storage.connection(write=True) as db:character_progress.commit(db,dict(level=16,exp=0))
        for extra in ({'campaignId':'different-campaign'},{'count':10},{'price':1}):
            self.sequence+=1
            payload=dict(action='fund_buy',operationId='finance-invalid-'+str(self.sequence),campaignId=fund.catalog()['campaignId']);payload.update(extra)
            with self.assertRaises(ValueError):fund.perform('user1',payload)
        for day in (True,0,8,1.0,'1'):
            with self.assertRaises(ValueError):self.action('fund_claim',day=day)
        self.assertEqual(self.money(),before)
        with storage.connection(write=True) as db:
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=1').fetchone()[0]);state['multiplayer_room_id']='live-room'
            db.execute('UPDATE worlds SET state=? WHERE profile_id=1',(json.dumps(state),))
        with self.assertRaises(ValueError):self.action()
        with storage.connection(write=True) as db:
            state.pop('multiplayer_room_id');db.execute('UPDATE worlds SET state=? WHERE profile_id=1',(json.dumps(state),))
        with storage.for_profile(1),storage.connection(write=True) as db:cosmetic_shop._set(db,cosmetic_shop.PROFILE,dict(currency=[99,1000000,1000000,0,0,0]))
        with self.assertRaises(ValueError):self.action()
        self.assertIsNone(fund.status('user1')['boughtAt'])

    def test_finance_campaign_purchase_and_reward_end_are_exclusive(self):
        source=fund.catalog();self.now.return_value=source['purchaseStartAt']-1
        with self.assertRaises(ValueError):self.action()
        self.now.return_value=source['purchaseStartAt'];self.action()
        self.now.return_value=source['purchaseEndAt']
        with self.assertRaises(ValueError):self.action(user='user2')
        self.assertTrue(fund.status('user1')['days'][6]['ready'])
        self.now.return_value=source['rewardEndAt'];before=self.money()
        with self.assertRaises(ValueError):self.action('fund_claim',day=1)
        self.assertEqual(self.money(),before)

    def test_finance_packet_failure_rolls_back_purchase_and_wallet_and_receipt(self):
        before=self.money()
        with patch.object(fund.normal_shop,'_snapshot_packets',side_effect=RuntimeError('packet failure')):
            with self.assertRaises(RuntimeError):self.action()
        self.assertEqual(self.money(),before);self.assertIsNone(fund.status('user1')['boughtAt'])
        self.action();before=self.money()
        with storage.for_profile(1),storage.connection(write=True) as db:
            wallet=cosmetic_shop.snapshot(db);wallet['currency'][2]=0x7fffffff;cosmetic_shop._set(db,cosmetic_shop.PROFILE,wallet)
        with self.assertRaises(ValueError):self.action('fund_claim',day=1)
        self.assertFalse(fund.status('user1')['days'][0]['claimed'])
        with storage.for_profile(1),storage.connection(write=True) as db:
            wallet=cosmetic_shop.snapshot(db);wallet['currency'][2]=before[2];cosmetic_shop._set(db,cosmetic_shop.PROFILE,wallet)
        self.action('fund_claim',day=1,op='finance-valid-claim')
        with self.assertRaises(ValueError):self.action('fund_claim',day=2,op='finance-valid-claim')

    def test_finance_promised_rewards_are_snapshotted_at_purchase(self):
        self.action();source=dict(fund.catalog(),dailyGift=[999]*7,rewardEndAt=self.now.return_value-1)
        with patch.object(fund,'catalog',return_value=source):
            status=fund.status('user1');self.assertEqual(status['totalGift'],80)
            before=self.money()[2];self.action('fund_claim',day=1);self.assertEqual(self.money()[2],before+20)
