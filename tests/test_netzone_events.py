from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
import json
from unittest.mock import patch

from test_foundation import FoundationFixture
import cosmetic_shop
import inventory
import mail_rewards
import netzone_events as events
import normal_shop
import social_quests
import storage


class NativeEventTests(FoundationFixture):
    def setUp(self):
        super().setUp()
        events.initialize()
        with storage.connection(write=True) as db:
            db.execute('CREATE TABLE garage(profile_id INTEGER,ordinal INTEGER,uuid TEXT,tank_id INTEGER,data TEXT)')
            db.execute('CREATE TABLE lobby_frames(ordinal INTEGER,frame BLOB)')
        # Public reward descriptors as static fixture; planning/transactions,
        # native bag packets and receipt persistence use the real implementation.
        descriptors=deepcopy(normal_shop.catalog()['rewards'])
        for key,(_,name) in mail_rewards.CURRENCIES.items():
            descriptors['currency:'+key]=dict(key='currency:'+key,kind='currency',id=key,category='currency',name=name,max_quantity=2_000_000_000,unique=False)
        self.base = patch.object(mail_rewards, 'catalog', return_value=descriptors)
        self.base.start();self.addCleanup(self.base.stop)
        for ident in (1, 2):
            with storage.for_profile(ident), storage.connection(write=True) as db:
                inventory.save({str(c):[] for c in (2,3,4,5,6,7,9,10)},db)
                cosmetic_shop._set(db, cosmetic_shop.PROFILE, dict(currency=[1000000]*6))
        self.sequence = 0

    def act(self, action, user='user1', op=None, **fields):
        self.sequence += 1
        return events.perform(user,dict(action=action,operationId=op or f'event-test-{self.sequence:04}',**fields))

    def count(self, ident, profile=1):
        with storage.for_profile(profile),storage.connection() as db:
            return events._count(inventory.load(db),ident)

    def grant(self, ident, quantity, profile=1):
        with storage.for_profile(profile),storage.connection(write=True) as db:
            available=events._available(db)
            value=mail_rewards.plan(db,profile,[dict(kind='item',id=ident,quantity=quantity)],available)
            mail_rewards.commit_plan(db,{},value)

    def money(self, profile=1):
        with storage.for_profile(profile),storage.connection() as db:
            return cosmetic_shop.snapshot(db)['currency'][:3]

    def receipts(self):
        with storage.connection() as db:
            return db.execute('SELECT count(*) FROM bb_event_receipts').fetchone()[0]

    def own(self, tank, profile=1):
        with storage.connection(write=True) as db:
            row=dict(tank_id=tank,cont_type=0,level=1,uuid='owned-'+str(tank),ext_flag=0)
            db.execute('INSERT INTO garage VALUES(?,?,?,?,?)',(profile,tank,row['uuid'],tank,json.dumps(row)))

    def test_login_mission_is_atomic_under_concurrent_requests(self):
        def claim(_):
            try:return self.act('mission',missionId='login')['success']
            except ValueError:return False
        with ThreadPoolExecutor(max_workers=2) as pool:
            results=list(pool.map(claim,range(2)))
        self.assertEqual(sum(results),1)
        self.assertEqual(self.count(events.TICKET),2)
        self.assertEqual(self.receipts(),1)

    def test_lost_ack_retry_and_account_scoping(self):
        first=self.act('buy',count=10,payment='gift',op='retry-purchase')
        second=self.act('buy',count=10,payment='gift',op='retry-purchase')
        self.assertEqual(first['receipt'],second['receipt'])
        self.assertEqual(self.count(events.TICKET),10)
        self.assertEqual(self.money()[2],999000)
        self.act('buy',user='user2',count=10,payment='gift',op='retry-purchase')
        self.assertEqual(self.count(events.TICKET,2),10)
        with self.assertRaises(ValueError):self.act('buy',count=9,payment='gift',op='retry-purchase')
        self.assertEqual(self.money()[2],999000)

    def test_spin_ten_uses_ten_tickets_and_returns_actual_awards(self):
        self.grant(events.TICKET,10)
        with patch.object(events.secrets,'randbelow',return_value=3):
            result=self.act('spin',count=10)
        self.assertEqual(self.count(events.TICKET),0)
        self.assertEqual(self.count(events.VP),50)
        self.assertEqual(result['status']['fund'],500)
        self.assertEqual([a['slot'] for a in result['receipt']['awards']],[3]*10)
        self.assertEqual(len(result['status']['history']),10)

    def test_jackpot_receives_current_shared_fund_and_resets(self):
        self.grant(events.TICKET,1)
        with storage.connection(write=True) as db:db.execute('UPDATE bb_lucky_fund SET amount=900')
        before=self.money()[2]
        with patch.object(events.secrets,'randbelow',return_value=11):r=self.act('spin',count=1)
        self.assertEqual(r['receipt']['awards'][0]['amount'],950)
        self.assertEqual(self.money()[2],before+950)
        self.assertEqual(r['status']['fund'],0)

    def test_all_twenty_three_eggs_exchange_and_open_with_owned_tanks(self):
        self.grant(events.VP,23*6)
        for item in events.catalog()['eggIds']:
            self.own(events.catalog()['eggInfo'][str(item)]['tankId'])
            self.act('exchange',itemId=item,count=1)
            with patch.object(events.secrets,'randbelow',return_value=0):self.act('open',itemId=item)
            self.assertEqual(self.count(item),0)
            self.assertEqual(self.count(events.catalog()['eggInfo'][str(item)]['fragmentId']),1)
        self.assertEqual(self.count(events.VP),0)

    def test_owned_tank_branch_discloses_and_awards_five_fragments(self):
        item=events.catalog()['eggIds'][0];info=events.catalog()['eggInfo'][str(item)]
        self.own(info['tankId']);self.grant(item,1)
        with patch.object(events.secrets,'randbelow',return_value=92):r=self.act('open',itemId=item)
        self.assertEqual(r['receipt']['outcome'],'owned_fragment')
        self.assertEqual(self.count(info['fragmentId']),5)
        self.assertIn('5 mảnh',r['status']['rules']['egg'])

    def test_reviewed_helper_and_groot_boxes_keep_native_reference(self):
        for ident in (2005023,2005024,2010007):
            self.grant(ident,1)
            with patch.object(events.secrets,'randbelow',side_effect=lambda n:n-1):
                result=self.act('open',itemId=ident)
            self.assertEqual(self.count(ident),0)
            self.assertEqual(result['receipt']['outcome'],'material')
            self.assertTrue(result['receipt']['rewards'])

    def test_insufficient_tickets_vp_or_currency_preserves_everything(self):
        for action,fields in [('spin',dict(count=1)),('exchange',dict(itemId=2003528,count=1))]:
            with self.assertRaises(ValueError):self.act(action,**fields)
        with storage.for_profile(1),storage.connection(write=True) as db:cosmetic_shop._set(db,cosmetic_shop.PROFILE,dict(currency=[0]*6))
        with self.assertRaises(ValueError):self.act('buy',count=1,payment='cash')
        self.assertEqual(self.receipts(),0)

    def test_full_bag_prevents_spin_before_randomness_and_no_ticket_or_fund_loss(self):
        self.grant(events.TICKET,1)
        with storage.for_profile(1),storage.connection(write=True) as db:
            db.execute('INSERT INTO settings VALUES(?,?)',('inventory_slots:1','1'))
        with patch.object(events.secrets,'randbelow') as rng:
            with self.assertRaises(ValueError):self.act('spin',count=1)
            rng.assert_not_called()
        self.assertEqual(self.count(events.TICKET),1)
        self.assertEqual(events.status('user1')['fund'],0)

    def test_overflow_prevents_draw_and_preserves_ticket(self):
        self.grant(events.TICKET,1)
        with storage.for_profile(1),storage.connection(write=True) as db:cosmetic_shop._set(db,cosmetic_shop.PROFILE,dict(currency=[events.MAX_INT]*6))
        with patch.object(events.secrets,'randbelow') as rng:
            with self.assertRaises(ValueError):self.act('spin',count=1)
            rng.assert_not_called()
        self.assertEqual(self.count(events.TICKET),1)

    def test_daily_purchase_limit_and_reset(self):
        self.act('buy',count=100,payment='cash')
        with self.assertRaises(ValueError):self.act('buy',count=1,payment='gift')
        with patch.object(events,'_day',return_value='2099-01-02'):
            self.act('buy',count=1,payment='gift')
        self.assertEqual(self.count(events.TICKET),101)

    def test_growth_level_gate_claim_once_and_second_account_independent(self):
        r=self.act('growth',questId=9907215,op='growth-retry-15')
        again=self.act('growth',questId=9907215,op='growth-retry-15')
        self.assertEqual(r['receipt'],again['receipt'])
        self.assertEqual(self.count(3000051),500)
        with self.assertRaises(ValueError):self.act('growth',questId=9907215)
        with self.assertRaises(ValueError):self.act('growth',questId=9907237)
        self.act('growth',user='user2',questId=9907215)
        self.assertEqual(self.count(3000051,2),500)

    def test_growth_uses_tank_level_instead_of_character_level(self):
        with self.assertRaises(ValueError):self.act('growth',questId=9907302)
        self.own(events.catalog()['eggInfo']['2003528']['tankId'])
        with storage.connection(write=True) as db:db.execute("UPDATE garage SET data=json_set(data,'$.level',2)")
        self.assertTrue(self.act('growth',questId=9907302)['success'])

    def test_failed_native_commit_rolls_back_claim_and_purchase_counters(self):
        with patch.object(mail_rewards,'commit_plan',side_effect=RuntimeError('test failure')):
            for action,fields in [('buy',dict(count=5,payment='gift')),('growth',dict(questId=9907215)),('mission',dict(missionId='login'))]:
                with self.assertRaises(RuntimeError):self.act(action,**fields)
        status=events.status('user1')
        self.assertEqual(status['bought'],0)
        self.assertFalse(status['missions'][0]['claimed'])
        self.assertFalse(status['growth'][0]['claimed'])
        self.assertEqual(self.receipts(),0)
        self.assertEqual(self.money(),[1000000]*3)

    def test_only_accepted_world_phrase_counts_and_resets_in_vietnam_day(self):
        social_quests.post_chat(1,'P1','guild','Bang Bang mãi đỉnh')
        self.assertEqual(events.status('user1')['missions'][3]['progress'],0)
        social_quests.post_chat(1,'P1','world','  Bang   Bang mãi đỉnh  ')
        self.assertEqual(events.status('user1')['missions'][3]['progress'],1)
        self.act('mission',missionId='chat')
        with patch.object(events,'_day',return_value='2099-01-02'):
            self.assertEqual(events.status('user1')['missions'][3]['progress'],0)

    def test_authoritative_match_counts_survive_history_trimming_and_deduplicate(self):
        import time
        with storage.connection(write=True) as db:
            for index in range(5):
                summary=dict(ranked=True,match_uuid='ranked-'+str(index),ended_at=int(time.time()),outcome='win')
                events.record_match(db,1,summary);events.record_match(db,1,summary)
            events.record_match(db,1,dict(ranked=False))
        snapshot=events.status('user1')
        self.assertEqual(snapshot['missions'][1]['progress'],1)
        self.assertEqual(snapshot['missions'][2]['progress'],5)
        self.act('mission',missionId='wins')
        self.assertEqual(self.count(events.TICKET),4)

    def test_tampered_payloads_never_change_economy(self):
        for payload in [dict(action='spin',count=True),dict(action='spin',count=2),dict(action='growth',questId=True),dict(action='growth',questId=9907215,progress=99),dict(action='exchange',itemId=42,count=1)]:
            with self.assertRaises(ValueError):events.perform('user1',dict(operationId='tampered-test',**payload))
        self.assertEqual(self.receipts(),0)

    def test_paid_actions_require_lobby_but_retry_returns_existing_receipt(self):
        self.act('buy',count=1,payment='cash',op='lobby-receipt')
        with storage.connection(write=True) as db:db.execute("UPDATE worlds SET state=json_set(state,'$.battle',json('{}')) WHERE profile_id=1")
        # An empty battle dict is not an active match. Use an actual state marker.
        with storage.connection(write=True) as db:db.execute("UPDATE worlds SET state=json_set(state,'$.battle',json('{\"match_uuid\":\"active\"}')) WHERE profile_id=1")
        with self.assertRaises(ValueError):self.act('buy',count=1,payment='cash')
        self.assertTrue(self.act('buy',count=1,payment='cash',op='lobby-receipt')['success'])
        self.assertEqual(self.count(events.TICKET),1)
