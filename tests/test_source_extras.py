from datetime import datetime
from concurrent.futures import ThreadPoolExecutor
import json
import struct
from unittest.mock import patch

from test_netzone_quests import QuestFixture
import character_progress
import inventory
import mail_rewards
import native_event_tools as tools
import offline_mail
import roulette_rank as rank
import source_campaigns as game
import storage


class SourceExtrasTests(QuestFixture):
    def setUp(self):
        super().setUp();offline_mail.initialize(start_worker=False);game.initialize(start_worker=False)
        self.clock=patch.object(game,'now',return_value=int(datetime.fromisoformat('2026-12-19T23:59:59+07:00').timestamp()))
        self.now=self.clock.start();self.addCleanup(self.clock.stop)
    def action(self,action='tool_spin',user='user1',op=None,**fields):
        self.sequence+=1
        return game.perform(user,dict(action=action,operationId=op or 'extra-test-'+str(self.sequence),campaignId=game.catalog()['campaignId'],**fields))
    def grant_tool(self,item,quantity):
        with storage.for_profile(1),storage.connection(write=True) as db:mail_rewards.commit_plan(db,{},game.events._plan(db,[game.reward('item',item,quantity)],game.available(db)))
    def seed_score(self,ident,count,stamp=None):
        with storage.connection(write=True) as db:
            if not db.execute('SELECT 1 FROM characters WHERE profile_id=?',(ident,)).fetchone():
                db.execute('INSERT INTO characters VALUES(?,?)',(ident,'user'+str(ident)))
                db.execute('INSERT INTO worlds VALUES(?,?)',(ident,json.dumps(dict(name='P'+str(ident),level=36,char_uuid=str(ident)))))
            db.execute('INSERT INTO bb_r14_spins(profile_id,campaign,created_at,awards) VALUES(?,?,?,?)',(ident,game.catalog()['campaignId'],self.now.return_value if stamp is None else stamp,json.dumps([{}]*count)))

    def test_extras_super_level_consumption_batch_and_retry_do_not_score_rank(self):
        self.grant_tool(8000245,10)
        with storage.for_profile(1),storage.connection(write=True) as db:character_progress.commit(db,dict(level=19,exp=0))
        with self.assertRaises(ValueError):self.action(itemId=8000245,count=1)
        self.assertEqual(self.count(8000245),10)
        with storage.for_profile(1),storage.connection(write=True) as db:character_progress.commit(db,dict(level=20,exp=0))
        with patch.object(game.events,'_draw_slot',return_value=6):first=self.action(itemId=8000245,count=10,op='extras-ten-super')
        self.assertEqual(len(first['receipt']['awards']),10);self.assertEqual(self.count(8000245),0);self.assertEqual(self.count(3700005),10)
        self.assertEqual(first['status']['rank']['score'],0);self.assertEqual(first['status']['roulette']['uses'],0)
        self.assertEqual(first['receipt'],self.action(itemId=8000245,count=10,op='extras-ten-super')['receipt'])
        with self.assertRaises(ValueError):self.action(itemId=2600004,count=10,op='extras-ten-super')
        with self.assertRaises(ValueError):self.action(user='user2',itemId=8000245,count=1)

    def test_extras_ball_preserves_all_source_rings_and_expands_fixed_packs(self):
        self.grant_tool(2600004,10);before=self.money();seen=[]
        for slot in range(10):
            with patch.object(game.events,'_draw_slot',side_effect=[slot,slot%5]),patch.object(tools.secrets,'randbelow',return_value=0):
                result=self.action(itemId=2600004,count=1)
            seen.append(result['receipt']['awards'][0]['rings'][0]['sourceRow'])
            self.assertEqual(len(result['receipt']['awards'][0]['rings']),2)
        self.assertEqual(seen,list(range(1,11)));self.assertEqual(self.count(2600004),0)
        self.assertEqual(self.money()[2],before[2]+1000)
        self.assertEqual(self.money()[1],before[1]+12000)
        self.assertEqual(self.count(3000153),0);self.assertEqual(self.count(3000147),1)

    def test_extras_preflight_packet_failure_and_invalid_requests_keep_items(self):
        self.grant_tool(8000245,1);before=self.money()
        with storage.for_profile(1),storage.connection(write=True) as db:
            bags=inventory.load(db);bags['3']=[dict(template_id=3000001,count=1,slot_no=i,uuid='full-'+str(i),life_time=0,ext_flag=1,level=0,up_level=0,rank=0) for i in range(135)]
            inventory.save(bags,db)
        with patch.object(game.events,'_draw_slot') as draw:
            with self.assertRaises(ValueError):self.action(itemId=8000245,count=1)
            draw.assert_not_called()
        self.assertEqual(self.count(8000245),1)
        with storage.for_profile(1),storage.connection(write=True) as db:
            bags=inventory.load(db);bags['3']=[];inventory.save(bags,db)
        with patch.object(mail_rewards,'commit_plan',side_effect=RuntimeError('packet failure')):
            with self.assertRaises(RuntimeError):self.action(itemId=8000245,count=1)
        self.assertEqual(self.count(8000245),1);self.assertEqual(self.money(),before)
        for fields in ({'itemId':8000245,'count':True},{'itemId':8000245,'count':3},{'itemId':2000059,'count':1},{'itemId':8000245,'count':1,'price':0}):
            with self.assertRaises(ValueError):self.action(**fields)

    def test_extras_native_items_remain_usable_after_campaign_end(self):
        self.grant_tool(8000245,1);self.now.return_value=game.catalog()['end']+10
        with patch.object(game.events,'_draw_slot',return_value=0):result=self.action(itemId=8000245,count=1)
        self.assertFalse(result['status']['open']);self.assertTrue(result['status']['toolsOpen']);self.assertEqual(self.count(8000245),0)

    def test_extras_rank_source_tiers_ties_once_only_and_real_mail_claim(self):
        for ident,score in [(1,12),(3,11),(2,11),*[(i,13-i) for i in range(4,13)]]:self.seed_score(ident,score)
        live=game.status('user1')['rank'];self.assertEqual(live['leaders'][1]['name'],'P3');self.assertEqual(live['leaders'][2]['name'],'P2')
        self.now.return_value+=1
        with ThreadPoolExecutor(max_workers=2) as pool:state=list(pool.map(game.status,['user1','user2']))[0]
        self.assertEqual(state['rank']['score'],0);self.assertEqual(state['rank']['awards'][0]['rank'],1)
        with storage.connection() as db:
            rows=db.execute('SELECT * FROM bb_r14_rank_awards ORDER BY rank').fetchall()
            self.assertEqual(len(rows),10)
            self.assertEqual([json.loads(r['rewards'])[0]['quantity'] for r in rows],[100,70,40,40,40,20,20,20,20,20])
            mail=rows[0]['mail_id'];self.assertTrue(all(r['mail_id'] for r in rows))
        game.status('user2');game.initialize(start_worker=False);game.status('user1')
        with storage.for_profile(1),storage.connection() as db:
            self.assertEqual(db.execute('SELECT count(*) FROM bb_r14_rank_awards').fetchone()[0],10)
            payload=json.dumps(dict(v=1,action='claim',request_id='extras-rank-claim',mail_id=mail)).encode()
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=1').fetchone()[0])
            _,error=offline_mail.apply(state,struct.pack('<H',len(payload))+payload,db);self.assertIsNone(error)
        self.assertEqual(self.count(3000151),100)

    def test_extras_rank_full_mailbox_preserves_snapshot_and_blocks_backdated_spin(self):
        with storage.connection(write=True) as db:
            for n in range(offline_mail.MAIL_CAPACITY):offline_mail.deliver_system(db,1,'Existing','Pending',[dict(kind='currency',id='gift',quantity=1)],'extras-fill-'+str(n))
        self.seed_score(1,1);old=self.now.return_value;self.now.return_value+=1;game.status('user1')
        with storage.connection() as db:
            row=db.execute('SELECT * FROM bb_r14_rank_awards').fetchone();self.assertIsNone(row['mail_id']);self.assertEqual(row['score'],1)
        with storage.connection(write=True) as db:
            db.execute('DELETE FROM offline_mail_v1 WHERE id=(SELECT id FROM offline_mail_v1 LIMIT 1)')
            db.execute('INSERT INTO bb_r14_bank VALUES(?,?,1,0)',(1,game.catalog()['campaignId']))
        updated=dict(rank.config());updated['tiers']=[dict(t,rewards=[dict(kind='item',id=3000151,quantity=999)]) for t in updated['tiers']]
        with patch.object(rank,'config',return_value=updated):game.status('user1')
        with storage.connection() as db:
            row=db.execute('SELECT * FROM bb_r14_rank_awards').fetchone();self.assertIsNotNone(row['mail_id']);self.assertEqual(json.loads(row['rewards'])[0]['quantity'],100)
        self.now.return_value=old
        with self.assertRaises(ValueError):self.action('roulette_spin',count=1)
        self.assertEqual(game.status('user1')['roulette']['tickets'],1)

    def test_extras_spin_is_scored_on_the_clock_snapshot_used_to_validate_it(self):
        self.action('roulette_buy',count=1);before=self.now.return_value
        with patch.object(game,'now',side_effect=[before,before+1]),patch.object(game.events,'_draw_slot',return_value=1):self.action('roulette_spin',count=1)
        with storage.connection() as db:self.assertEqual(db.execute('SELECT created_at FROM bb_r14_spins').fetchone()[0],before)
        self.now.return_value+=1;status=game.status('user1')
        self.assertEqual(status['rank']['awards'][0]['day'],'2026-12-19');self.assertEqual(status['rank']['awards'][0]['score'],1)
