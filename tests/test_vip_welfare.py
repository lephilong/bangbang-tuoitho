from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from datetime import datetime
import json
from unittest.mock import patch

import test_source_extras as fixtures
from test_netzone_quests import QuestFixture
import characters
import mail_rewards
import native_event_tools as tools
import offline_mail
import roulette_rank as rank
import source_campaigns as game
import source_welfare as welfare
import storage


class VipWelfareTests(QuestFixture):
    def setUp(self):
        super().setUp();offline_mail.initialize(start_worker=False);game.initialize(start_worker=False)
        self.clock=patch.object(game,'now',return_value=int(datetime.fromisoformat('2026-12-19T19:29:59+07:00').timestamp()))
        self.now=self.clock.start();self.addCleanup(self.clock.stop)
    action=fixtures.SourceExtrasTests.action
    grant_tool=fixtures.SourceExtrasTests.grant_tool
    seed_score=fixtures.SourceExtrasTests.seed_score
    def vip(self,points=500,expires=None):
        with storage.connection(write=True) as db:
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=1').fetchone()[0])
            state.update(char_vippoint=points,char_vip_time=self.now.return_value+3600 if expires is None else expires)
            db.execute('UPDATE worlds SET state=? WHERE profile_id=1',(json.dumps(state),))
    def observe(self,stamp,ident=1):
        self.now.return_value=stamp
        with storage.connection(write=True) as db:welfare.observe(db,ident,stamp)
    def rewards(self,event=99042,user='user1'):
        return next(e for e in game.status(user)['welfare']['events'] if e['id']==event)['rewards']
    def claim_reward(self,event,ident,**kwargs):return self.action('welfare_claim',eventId=event,rewardId=ident,**kwargs)

    def test_vip_source_ten_slots_cost_one_hundred_balls_and_single_outer(self):
        self.vip();self.grant_tool(2600004,100);before=self.money()
        with patch.object(game.events,'_draw_slot',side_effect=list(range(10))):
            first=self.action('tool_vip_spin',itemId=2600004,count=10,op='vip-ten-test')
        self.assertEqual(self.count(2600004),0)
        self.assertEqual([a['rings'][0]['sourceRow'] for a in first['receipt']['awards']],list(range(16,26)))
        self.assertTrue(all(len(a['rings'])==1 for a in first['receipt']['awards']))
        self.assertEqual(self.count(3000151),500);self.assertEqual(self.money()[2],before[2]+5888)
        self.assertEqual(first['receipt'],self.action('tool_vip_spin',itemId=2600004,count=10,op='vip-ten-test')['receipt'])
        normal=next(t for t in first['status']['tools'] if t['id']==2600004)
        self.assertEqual(normal['history'],[]);self.assertEqual(len(normal['vip']['history'][0]['awards']),10)
        self.assertEqual(first['status']['rank']['campaign']['score'],0)

    def test_vip_requires_real_points_unexpired_time_and_ten_balls_before_rng(self):
        self.grant_tool(2600004,10)
        for points,expires in [(499,self.now.return_value+3600),(500,self.now.return_value),(999999,self.now.return_value-1)]:
            self.vip(points,expires)
            with patch.object(game.events,'_draw_slot') as draw:
                with self.assertRaises(ValueError):self.action('tool_vip_spin',itemId=2600004,count=1)
                draw.assert_not_called()
        self.vip()
        with self.assertRaises(ValueError):self.action('tool_vip_spin',itemId=8000245,count=1)
        with self.assertRaises(ValueError):self.action('tool_vip_spin',itemId=2600004,count=10)
        self.assertEqual(self.count(2600004),10)
        with patch.object(mail_rewards,'commit_plan',side_effect=RuntimeError('packet failure')):
            with self.assertRaises(RuntimeError):self.action('tool_vip_spin',itemId=2600004,count=1)
        self.assertEqual(self.count(2600004),10)

    def test_total_rank_freezes_terms_scores_all_days_closes_exactly_once(self):
        start,end=game.catalog()['start'],game.catalog()['end']
        self.seed_score(1,3,start);self.seed_score(2,5,end-1);self.seed_score(1,2,end-2)
        self.seed_score(1,99,start-1);self.seed_score(2,99,end)
        # Last tied score reached by player 2 first.
        self.now.return_value=end-1;live=game.status('user1')['rank']['campaign']
        self.assertFalse(live['closed']);self.assertEqual(live['score'],5);self.assertEqual(live['rank'],2)
        modified=deepcopy(tools.catalog());modified['campaignRank']['tiers'][0]['rewards'][0]['quantity']=999
        self.now.return_value=end
        with patch.object(tools,'catalog',return_value=modified),ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(game.status,['user1','user2']))
        with storage.connection() as db:
            rows=db.execute('SELECT * FROM bb_r14_campaign_awards ORDER BY rank').fetchall()
            self.assertEqual(len(rows),2);self.assertEqual(rows[0]['profile_id'],2)
            self.assertEqual(json.loads(rows[0]['rewards'])[0]['quantity'],500)
            self.assertTrue(all(r['mail_id'] for r in rows))
        game.initialize(start_worker=False);game.status('user1')
        with storage.connection() as db:self.assertEqual(db.execute('SELECT count(*) FROM bb_r14_campaign_awards').fetchone()[0],2)
        self.now.return_value=end-1
        with storage.connection(write=True) as db:
            with self.assertRaises(ValueError):rank.ensure_open(db,end-1)

    def test_total_rank_full_mailbox_retains_exact_recipient_and_prize(self):
        self.seed_score(1,1)
        with storage.connection(write=True) as db:
            for n in range(offline_mail.MAIL_CAPACITY):offline_mail.deliver_system(db,1,'Existing','Pending',[dict(kind='currency',id='gift',quantity=1)],'vip-fill-'+str(n))
        self.now.return_value=game.catalog()['end'];game.status('user1')
        with storage.connection() as db:self.assertIsNone(db.execute('SELECT mail_id FROM bb_r14_campaign_awards WHERE profile_id=1').fetchone()[0])
        with storage.connection(write=True) as db:db.execute('DELETE FROM offline_mail_v1 WHERE profile_id=1')
        game.status('user1')
        with storage.connection() as db:
            row=db.execute('SELECT * FROM bb_r14_campaign_awards WHERE profile_id=1').fetchone()
            self.assertTrue(row['mail_id']);self.assertEqual(json.loads(row['rewards'])[0]['quantity'],500)

    def test_closed_total_board_preserves_nonwinner_score_and_later_ledger_changes(self):
        for ident in range(1,12):self.seed_score(ident,ident)
        self.now.return_value=game.catalog()['end'];closed=game.status('user1')['rank']['campaign']
        self.assertEqual((closed['rank'],closed['score'],closed['award']),(11,1,None))
        self.seed_score(1,999,game.catalog()['end']-1)
        closed=game.status('user1')['rank']['campaign']
        self.assertEqual((closed['rank'],closed['score']),(11,1))

    def test_online_time_is_server_observed_gap_capped_daily_and_claim_idempotent(self):
        start=self.now.return_value;self.observe(start)
        self.assertFalse(self.rewards(99007))
        self.observe(start+1000)
        self.assertEqual(game.status('user1')['welfare']['onlineSeconds'],0)
        for step in range(1,21):self.observe(start+1000+step*15)
        reward=self.rewards()[0];self.assertFalse(reward['claimed'])
        result=self.claim_reward(99042,reward['id'],op='online-claim-retry')
        self.assertEqual(self.count(3000001),20)
        self.assertEqual(result['receipt'],self.claim_reward(99042,reward['id'],op='online-claim-retry')['receipt'])
        with self.assertRaises(ValueError):self.claim_reward(99042,reward['id'])
        with self.assertRaises(ValueError):self.claim_reward(99042,reward['id'],user='user2')
        self.observe(start+86400);self.assertEqual(game.status('user1')['welfare']['onlineSeconds'],0)

    def test_peak_requires_observed_connection_across_point_and_keeps_reward(self):
        start=self.now.return_value;self.observe(start);self.observe(start+1)
        reward=self.rewards(99016)[0]
        self.observe(start+1801) # offline gap skips 20:00
        self.assertEqual(len(self.rewards(99016)),1)
        with patch.object(mail_rewards,'commit_plan',side_effect=RuntimeError('packet failure')):
            with self.assertRaises(RuntimeError):self.claim_reward(99016,reward['id'])
        self.assertFalse(self.rewards(99016)[0]['claimed'])
        self.now.return_value+=86400;self.claim_reward(99016,reward['id'])
        self.assertEqual(self.count(3000147),5)

    def test_return_absence_window_daily_login_and_only_committed_ranked_win(self):
        start=self.now.return_value;self.observe(start);self.observe(start+14*86400-1)
        self.assertFalse(self.rewards(99007))
        returned=start+28*86400;self.observe(returned)
        self.assertEqual(len(self.rewards(99007)),2)
        self.observe(returned+15);self.assertEqual(len(self.rewards(99007)),2)
        with storage.connection(write=True) as db:
            base=dict(ranked=True,match_uuid='return-win-1',outcome='win')
            welfare.record_match(db,1,dict(base,forfeit=True));welfare.record_match(db,1,dict(base,ranked=False))
            welfare.record_match(db,1,base);welfare.record_match(db,1,base)
        self.assertEqual(len(self.rewards(99007)),3)
        self.observe(returned+86400);self.assertEqual(len(self.rewards(99007)),4)
        self.observe(returned+7*86400)
        with storage.connection(write=True) as db:welfare.record_match(db,1,dict(base,match_uuid='expired-win'))
        self.assertEqual(len(self.rewards(99007)),4)
        for reward in self.rewards(99007):self.claim_reward(99007,reward['id'])
        self.assertEqual(self.count(3000151),20);self.assertEqual(self.count(3000147),10);self.assertEqual(self.count(3000148),5)

    def test_maintenance_uses_native_connections_not_http_sessions_or_client_time(self):
        start=self.now.return_value
        with patch.object(characters,'online_profiles',return_value=[1]):
            game.status('user1');self.now.return_value+=15;game.status('user2')
        self.assertEqual(game.status('user1')['welfare']['onlineSeconds'],15)
        self.assertFalse(game.status('user2')['welfare']['tracked'])
        with self.assertRaises(ValueError):self.action('welfare_claim',eventId=99042,rewardId=1,onlineSeconds=1800)
