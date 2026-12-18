from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import json
import struct
from unittest.mock import patch

from test_netzone_quests import QuestFixture
import cloud_purchase as cloud
import cosmetic_shop
import inventory
import mail_rewards
import offline_mail
import source_campaigns as game
import storage
from storage_import import GARAGE_FIELDS


class SourceCampaignTests(QuestFixture):
    def setUp(self):
        super().setUp();offline_mail.initialize(start_worker=False);game.initialize(start_worker=False)
        self.clock=patch.object(game,'now',return_value=int(datetime.fromisoformat('2026-12-19T23:59:59+07:00').timestamp()))
        self.now=self.clock.start();self.addCleanup(self.clock.stop)
        row=game.catalog()['items']['4441008']
        mail_rewards.catalog()['item:4441008']=dict(key='item:4441008',kind='item',id=4441008,name='Phượng Hoàng Lửa',category='helper',unique=False,level=1,container=5,stack_max=1,max_quantity=135)
        mail_rewards.catalog()['tank:10000079']=dict(key='tank:10000079',kind='tank',id=10000079,name='Thủy Tinh',category='tank',unique=True,level=1,max_quantity=1)
    def action(self,action,user='user1',op=None,**fields):
        self.sequence+=1
        return game.perform(user,dict(action=action,campaignId=game.catalog()['campaignId'],operationId=op or 'source-test-'+str(self.sequence),**fields))
    def tickets(self,count=10,user='user1'):return self.action('roulette_buy',user=user,count=count)
    def round(self):return game.status('user1')['cloud']['roundId']
    def own(self,tank,profile=1):
        super().own(tank,profile)
        with storage.connection(write=True) as db:
            row=db.execute('SELECT data FROM garage WHERE profile_id=? AND tank_id=?',(profile,tank)).fetchone()
            data={name:'' if fmt=='s' else 0 for name,fmt in GARAGE_FIELDS};data.update(json.loads(row[0]))
            db.execute('UPDATE garage SET data=? WHERE profile_id=? AND tank_id=?',(json.dumps(data),profile,tank))
    def cloud_buy(self,count=1,user='user1',round_id=None,op=None):return self.action('cloud_buy',user=user,roundId=round_id or self.round(),boxId=3206019,count=count,op=op)
    def grant_event(self,item_id,count):
        with storage.for_profile(1),storage.connection(write=True) as db:
            mail_rewards.commit_plan(db,{},game.events._plan(db,[game.reward('item',item_id,count)],game.available(db)))

    def test_source_login_and_ticket_buy_are_daily_scoped_and_receipt_backed(self):
        before=self.money();first=self.action('roulette_login',op='source-login-retry')
        self.assertEqual(first['receipt'],self.action('roulette_login',op='source-login-retry')['receipt'])
        with self.assertRaises(ValueError):self.action('roulette_login')
        buy=self.action('roulette_buy',count=10,op='source-buy-retry')
        self.assertEqual(buy['receipt'],self.action('roulette_buy',count=10,op='source-buy-retry')['receipt'])
        self.assertEqual(game.status('user1')['roulette']['tickets'],11);self.assertEqual(self.money()[0],before[0]-1000)
        self.assertEqual(game.status('user2')['roulette']['tickets'],0)
        self.now.return_value+=1;self.action('roulette_login')
        self.assertEqual(game.status('user1')['roulette']['tickets'],12)
        self.tickets(10);self.tickets(10)
        with self.assertRaises(ValueError):self.tickets(1)

    def test_source_ten_spins_apply_conditional_weights_and_resolve_duplicate_tank(self):
        self.own(10000079);self.tickets(10);before=self.money()
        seen=[]
        def draw(weights):seen.append(weights);return 0 if len(seen)==10 else 5
        with patch.object(game.events,'_draw_slot',side_effect=draw):
            first=self.action('roulette_spin',count=10,op='source-ten-spins')
        self.assertTrue(all(w[0]==0 for w in seen[:9]));self.assertEqual(seen[9][0],1000)
        self.assertEqual(game.status('user1')['roulette']['uses'],10)
        self.assertEqual(game.status('user1')['roulette']['tickets'],0)
        self.assertEqual(self.money()[2],before[2]+9*188);self.assertEqual(self.count(2900055),5)
        self.assertEqual(first['receipt'],self.action('roulette_spin',count=10,op='source-ten-spins')['receipt'])
        self.assertEqual(game.status('user1')['roulette']['uses'],10)

    def test_source_bag_preflight_happens_before_rng_and_preserves_ledger(self):
        self.tickets(1)
        with storage.for_profile(1),storage.connection(write=True) as db:db.execute('INSERT INTO settings VALUES(?,?)',('inventory_slots:1','1'))
        with patch.object(game.events,'_draw_slot') as rng:
            with self.assertRaises(ValueError):self.action('roulette_spin',count=1)
            rng.assert_not_called()
        self.assertEqual(game.status('user1')['roulette']['tickets'],1)
        self.assertEqual(game.status('user1')['roulette']['uses'],0)

    def test_source_both_prize_eggs_are_consumed_with_real_material_helper_and_duplicate_outcomes(self):
        self.own(10000079);self.grant_event(2003079,2);self.grant_event(2004215,2)
        with patch.object(game.secrets,'randbelow',side_effect=[92]):self.action('event_egg',itemId=2003079)
        self.assertEqual(self.count(2900055),5)
        with patch.object(game.secrets,'randbelow',side_effect=[0,4]):self.action('event_egg',itemId=2003079)
        self.assertEqual(self.count(2900055),10)
        with patch.object(game.secrets,'randbelow',side_effect=[0]):self.action('event_egg',itemId=2004215)
        with storage.for_profile(1),storage.connection() as db:self.assertEqual(len(inventory.load(db)['5']),1)
        with patch.object(game.secrets,'randbelow',side_effect=[80,0]):self.action('event_egg',itemId=2004215)
        self.assertEqual(self.count(4400001),1);self.assertEqual(self.count(2004215),0)

    def test_source_cloud_full_round_grants_exact_presents_and_delivers_one_claimable_mail(self):
        before=self.money();r=self.round()
        with patch.object(cloud.secrets,'randbelow',return_value=9):first=self.cloud_buy(10,round_id=r,op='source-cloud-full')
        self.assertEqual(self.money()[0],before[0]-1000)
        for ident,qty in [(2003247,10),(8000245,20),(8000014,5000),(2600004,50)]:self.assertEqual(self.count(ident),qty)
        self.assertEqual(first['receipt'],self.cloud_buy(10,round_id=r,op='source-cloud-full')['receipt'])
        with storage.for_profile(1),storage.connection() as db:
            row=db.execute('SELECT * FROM bb_cloud_rounds WHERE id=?',(r,)).fetchone();self.assertEqual(row['winner'],1)
            mail=row['mail_id'];self.assertIsNotNone(mail)
            self.assertEqual(db.execute('SELECT count(*) FROM offline_mail_v1').fetchone()[0],1)
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=1').fetchone()[0])
            payload=json.dumps(dict(v=1,action='claim',request_id='source-cloud-mail',mail_id=mail)).encode()
            packets,error=offline_mail.apply(state,struct.pack('<H',len(payload))+payload,db)
            self.assertIsNone(error)
        self.assertEqual(self.count(3000151),100)
        game.status('user1')
        with storage.connection() as db:self.assertEqual(db.execute('SELECT count(*) FROM offline_mail_v1').fetchone()[0],1)

    def test_source_cloud_partial_expiry_can_have_no_winner_and_does_not_refund(self):
        r=self.round();before=self.money()[0];self.cloud_buy(2,round_id=r)
        self.now.return_value+=3601
        with patch.object(cloud.secrets,'randbelow',return_value=8):status=game.status('user1')
        self.assertEqual(self.money()[0],before-200);self.assertNotEqual(status['cloud']['roundId'],r)
        with storage.connection() as db:
            row=db.execute('SELECT * FROM bb_cloud_rounds WHERE id=?',(r,)).fetchone()
            self.assertEqual(row['status'],'settled');self.assertIsNone(row['winner']);self.assertEqual(row['draw_index'],8)
        with self.assertRaises(ValueError):self.cloud_buy(1,round_id=r)

    def test_source_cloud_stock_race_and_daily_limit_never_oversell(self):
        r=self.round()
        def buy(user):
            try:self.cloud_buy(10,user=user,round_id=r);return True
            except ValueError:return False
        with ThreadPoolExecutor(max_workers=2) as pool:results=list(pool.map(buy,['user1','user2']))
        self.assertEqual(sum(results),1)
        with storage.connection() as db:self.assertEqual(db.execute('SELECT sold FROM bb_cloud_rounds WHERE id=?',(r,)).fetchone()[0],10)
        user='user1' if results[0] else 'user2';self.cloud_buy(10,user=user)
        with self.assertRaises(ValueError):self.cloud_buy(1,user=user)

    def test_source_cloud_full_mailbox_keeps_same_winner_for_later_delivery(self):
        with storage.connection(write=True) as db:
            for n in range(offline_mail.MAIL_CAPACITY):offline_mail.deliver_system(db,1,'Existing mail','Pending',[dict(kind='currency',id='gift',quantity=1)],'source-fill-mail-'+str(n))
        r=self.round()
        with patch.object(cloud.secrets,'randbelow',return_value=7):self.cloud_buy(10,round_id=r)
        with storage.connection() as db:
            row=db.execute('SELECT * FROM bb_cloud_rounds WHERE id=?',(r,)).fetchone()
            self.assertEqual((row['winner'],row['draw_index'],row['mail_id']),(1,7,None))
        with storage.connection(write=True) as db:db.execute('DELETE FROM offline_mail_v1 WHERE id=(SELECT id FROM offline_mail_v1 LIMIT 1)')
        with patch.object(cloud.secrets,'randbelow',side_effect=AssertionError('must not redraw')):game.status('user2')
        with storage.connection() as db:
            row=db.execute('SELECT * FROM bb_cloud_rounds WHERE id=?',(r,)).fetchone()
            self.assertEqual((row['winner'],row['draw_index']),(1,7));self.assertIsNotNone(row['mail_id'])

    def test_source_invalid_intents_packet_failure_and_expiry_preserve_money_items_and_stock(self):
        before=self.money();r=self.round()
        for fields in ({'count':True},{'count':0},{'count':21},{'count':1,'price':1}):
            with self.assertRaises(ValueError):self.action('roulette_buy',**fields)
        with self.assertRaises(ValueError):game.perform('user1',dict(action=[],operationId='source-bad-action',campaignId=game.catalog()['campaignId']))
        with patch.object(mail_rewards,'commit_plan',side_effect=RuntimeError('packet failure')):
            with self.assertRaises(RuntimeError):self.cloud_buy(10,round_id=r)
        self.assertEqual(self.money(),before);self.assertEqual(self.count(2003247),0)
        with storage.connection() as db:self.assertEqual(db.execute('SELECT sold FROM bb_cloud_rounds WHERE id=?',(r,)).fetchone()[0],0)
        self.now.return_value=game.catalog()['end']
        with self.assertRaises(ValueError):self.action('roulette_login')
        with self.assertRaises(ValueError):self.cloud_buy(1,round_id=r)
