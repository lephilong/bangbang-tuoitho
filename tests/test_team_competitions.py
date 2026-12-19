from copy import deepcopy
from datetime import datetime
import json
import struct
from types import SimpleNamespace
from unittest.mock import patch

from test_netzone_quests import QuestFixture
import character_progress
import mail_rewards
import offline_mail
import source_campaigns as game
import storage
import team_competitions as comp


class TeamCompetitionTests(QuestFixture):
    def setUp(self):
        super().setUp();self.hub.close_room(self.room_id)
        offline_mail.initialize(start_worker=False);game.initialize(start_worker=False)
        self.clock=patch.object(game,'now',return_value=int(datetime.fromisoformat('2026-12-19T20:00:00+07:00').timestamp()))
        self.now=self.clock.start();self.addCleanup(self.clock.stop)
        with storage.connection(write=True) as db:
            db.execute('DELETE FROM guild_members')
            for team in range(1,5):
                leader=(team-1)*5+1
                db.execute('INSERT OR REPLACE INTO guilds VALUES(?,?,?)',(team,'G'+str(team),json.dumps(dict(leader=leader,vice=0))))
                db.execute('INSERT OR REPLACE INTO guild_teams VALUES(?,?,?,?)',(team,team,'T'+str(team),json.dumps(dict(leader=leader))))
                for profile in range(leader,leader+5):
                    if profile>4:
                        db.execute('INSERT INTO worlds VALUES(?,?)',(profile,json.dumps(dict(level=36,char_id=profile,char_uuid=str(profile),sex=1,name='P'+str(profile)))))
                        db.execute('INSERT INTO characters VALUES(?,?)',(profile,'user'+str(profile)))
                    db.execute('INSERT INTO guild_members VALUES(?,?,?,?)',(profile,team,team,'{}'))
                    if profile>4:self.generations[profile]=self.hub.register(profile,dict(name='P'+str(profile),level=36))
            available=mail_rewards.catalog(db)
            for ident in (2004051,3000052):available['item:'+str(ident)]=dict(key='item:'+str(ident),kind='item',id=ident,name='Source material',category='material',container=3,stack_max=9999,max_quantity=1000000,unique=False,level=0)
    def action(self,profile,action,mode='ladder',op=None,**fields):
        self.sequence+=1
        return comp.action(profile,dict(action=action,mode=mode,operationId=op or 'comp-test-'+str(self.sequence),**fields),hub=self.hub)
    def register(self,team,mode='ladder'):
        leader=(team-1)*5+1
        for profile in range(leader,leader+5):self.action(profile,'join',mode)
        return self.action(leader,'ready',mode)
    def matched(self):
        self.register(1);self.register(2);self.action(6,'challenge',targetTeam=1)
        with storage.connection() as db:row=dict(db.execute("SELECT * FROM bb_comp_matches WHERE phase='offered'").fetchone())
        self.action(1,'accept',matchId=row['id'])
        with storage.connection() as db:return dict(db.execute('SELECT * FROM bb_comp_matches WHERE id=?',(row['id'],)).fetchone())
    def settle(self,row,winner=1,elapsed=61,fail=False):
        states={int(p):dict(room=dict(camp=r['camp']),battle=dict(entered=True)) for p,r in json.loads(row['roster']).items()}
        arena=SimpleNamespace(pk=dict(finished=True,winner=winner,elapsed=elapsed,scores={1:1000,2:500}))
        if fail:
            with self.assertRaises(RuntimeError),storage.connection(write=True) as db:
                comp.settle(db,row['id'],states,arena);raise RuntimeError('checkpoint failed')
        else:
            with storage.connection(write=True) as db:comp.settle(db,row['id'],states,arena);comp.settle(db,row['id'],states,arena)
            self.hub.close_room(row['room_id'])
        return states

    def test_source_windows_weekend_and_canonical_level_guard(self):
        for clock,ladder,cup in [('2026-12-19T19:00:00',False,True),('2026-12-19T20:00:00',True,False),('2026-12-19T21:01:59',True,False),('2026-12-19T21:02:00',False,False),('2026-12-18T19:30:00',False,False)]:
            at=int(datetime.fromisoformat(clock+'+07:00').timestamp());self.assertEqual(comp.is_open('ladder',at),ladder);self.assertEqual(comp.is_open('cup',at),cup)
        with storage.for_profile(1),storage.connection(write=True) as db:character_progress.commit(db,dict(level=4,exp=0))
        with self.assertRaises(ValueError):self.action(1,'join')

    def test_self_enrollment_captain_full_roster_and_request_scope(self):
        result=self.action(1,'join',op='join-same-operation');self.assertEqual(result['receipt'],self.action(1,'join',op='join-same-operation')['receipt'])
        with self.assertRaises(ValueError):self.action(1,'leave',op='join-same-operation')
        with self.assertRaises(ValueError):self.action(1,'ready')
        with self.assertRaises(ValueError):self.action(2,'ready')
        for p in range(2,6):self.action(p,'join')
        self.action(1,'ready');self.action(2,'leave')
        self.assertFalse(comp.status(1,hub=self.hub)['parties']['ladder']['ready'])
        self.action(1,'reset');self.assertEqual(comp.status(1,hub=self.hub)['parties']['ladder']['roster'],[])
        with self.assertRaises(ValueError):comp.action(1,dict(action='join',mode='ladder',operationId='forged-profile',profileId=2),hub=self.hub)
        for values in [dict(action=[]),dict(action={}),dict(action='challenge',targetTeam=1<<64)]:
            with self.assertRaises(ValueError):comp.action(1,dict(mode='ladder',operationId='invalid-operation',**values),hub=self.hub)

    def test_challenge_accept_creates_locked_actual_human_roster_and_rank_swap(self):
        row=self.matched();room=self.hub.room_data(row['room_id'])
        self.assertEqual(room['phase'],'selecting');self.assertEqual(len(room['members']),10);self.assertEqual(room['bots'],[])
        with self.assertRaises(ValueError):self.action(2,'leave')
        request=dict(v=1,request_id='locked-competition',action='add_bot',camp=1,level=1,revision=room['revision'])
        self.assertFalse(self.hub.command(6,self.generations[6],request)['ok'])
        self.settle(row,winner=1)
        with storage.connection() as db:
            self.assertEqual(db.execute('SELECT position FROM bb_comp_ladder WHERE team_id=2').fetchone()[0],1)
            self.assertEqual(db.execute('SELECT count(*) FROM bb_comp_awards').fetchone()[0],10)

    def test_decline_timeout_and_incomplete_match_never_change_rank_or_award(self):
        self.register(1);self.register(2);self.action(6,'challenge',targetTeam=1)
        with storage.connection() as db:offer=dict(db.execute('SELECT * FROM bb_comp_matches').fetchone())
        with self.assertRaises(ValueError):self.action(6,'accept',matchId=offer['id'])
        self.now.return_value+=61;comp.advance(self.hub)
        with self.assertRaises(ValueError):self.action(1,'accept',matchId=offer['id'])
        self.action(6,'challenge',targetTeam=1)
        with storage.connection() as db:offer=dict(db.execute("SELECT * FROM bb_comp_matches WHERE phase='offered'").fetchone())
        self.action(1,'accept',matchId=offer['id'])
        with storage.connection() as db:row=dict(db.execute('SELECT * FROM bb_comp_matches WHERE id=?',(offer['id'],)).fetchone())
        self.settle(row,elapsed=59)
        with storage.connection() as db:
            self.assertEqual(db.execute('SELECT count(*) FROM bb_comp_awards').fetchone()[0],0)
            self.assertEqual(db.execute('SELECT position FROM bb_comp_ladder WHERE team_id=1').fetchone()[0],1)

    def test_failed_shared_checkpoint_rolls_back_rank_result_and_all_ten_awards(self):
        row=self.matched();self.settle(row,fail=True)
        with storage.connection() as db:
            self.assertEqual(db.execute('SELECT phase FROM bb_comp_matches').fetchone()[0],'active')
            self.assertEqual(db.execute('SELECT count(*) FROM bb_comp_awards').fetchone()[0],0)
            self.assertEqual(db.execute('SELECT position FROM bb_comp_ladder WHERE team_id=1').fetchone()[0],1)
        self.settle(row)

    def test_daily_reward_mail_claim_includes_exp_once_and_rolls_back_on_packet_failure(self):
        row=self.matched();self.settle(row)
        with storage.connection(write=True) as db:comp.maintain(db,self.now.return_value)
        with storage.for_profile(1),storage.connection() as db:
            mail=db.execute('SELECT mail_id FROM bb_comp_awards WHERE profile_id=1').fetchone()[0]
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=1').fetchone()[0]);before=character_progress.snapshot(db,state)
            payload=json.dumps(dict(v=1,action='claim',request_id='comp-exp-claim',mail_id=mail)).encode();body=struct.pack('<H',len(payload))+payload
            with patch.object(character_progress,'packet',side_effect=RuntimeError('native packet failure')):
                with self.assertRaises(RuntimeError):offline_mail.apply(state,body,db)
            self.assertEqual(character_progress.snapshot(db,state),before)
            packets,error=offline_mail.apply(state,body,db);self.assertIsNone(error)
            self.assertTrue(any(mid==1016 for mid,_ in packets));self.assertEqual(character_progress.snapshot(db,state)['exp'],before['exp']+308)
            _,error=offline_mail.apply(state,body,db);self.assertIsNone(error);self.assertEqual(character_progress.snapshot(db,state)['exp'],before['exp']+308)
        self.assertEqual(self.count(3000001),20);self.assertEqual(self.count(3000051),20)

    def test_weekly_source_pack_full_mailbox_and_frozen_terms(self):
        row=self.matched();self.settle(row)
        with storage.connection(write=True) as db:
            for n in range(offline_mail.MAIL_CAPACITY):offline_mail.deliver_system(db,1,'Existing','Pending',[dict(kind='currency',id='gift',quantity=1)],'comp-fill-'+str(n))
        self.now.return_value=int(datetime.fromisoformat('2026-12-21T00:00:00+07:00').timestamp())
        changed=deepcopy(comp.catalog());changed['weekly']['1']=[dict(kind='currency',id='cash',quantity=999)]
        with patch.object(comp,'catalog',return_value=changed),storage.connection(write=True) as db:comp.maintain(db,self.now.return_value)
        with storage.connection() as db:
            rewards=json.loads(db.execute("SELECT rewards FROM bb_comp_awards WHERE profile_id=6 AND award_key LIKE 'week-%'").fetchone()[0]);self.assertIn(dict(kind='currency',id='gift',quantity=200),rewards)
            self.assertIsNone(db.execute("SELECT mail_id FROM bb_comp_awards WHERE profile_id=1 AND award_key LIKE 'week-%'").fetchone()[0])
        with storage.connection(write=True) as db:
            db.execute('DELETE FROM offline_mail_v1 WHERE profile_id=1');comp.maintain(db,self.now.return_value+15);comp.maintain(db,self.now.return_value+30)
            self.assertEqual(db.execute("SELECT count(*) FROM bb_comp_awards WHERE award_key LIKE 'week-%'").fetchone()[0],10)
            self.assertTrue(db.execute("SELECT mail_id FROM bb_comp_awards WHERE profile_id=1 AND award_key LIKE 'week-%'").fetchone()[0])

    def test_weekly_prize_keeps_actual_rank_instead_of_promoting_eligible_teams(self):
        self.register(1);self.register(2);self.register(3);self.action(11,'challenge',targetTeam=2)
        with storage.connection() as db:offer=dict(db.execute("SELECT * FROM bb_comp_matches WHERE phase='offered'").fetchone())
        self.action(6,'accept',matchId=offer['id'])
        with storage.connection() as db:row=dict(db.execute('SELECT * FROM bb_comp_matches WHERE id=?',(offer['id'],)).fetchone())
        self.settle(row)
        self.now.return_value=int(datetime.fromisoformat('2026-12-21T00:00:00+07:00').timestamp())
        with storage.connection(write=True) as db:
            comp.maintain(db,self.now.return_value)
            self.assertIsNone(db.execute("SELECT 1 FROM bb_comp_awards WHERE profile_id=1 AND award_key LIKE 'week-%'").fetchone())
            a=db.execute("SELECT label,rewards FROM bb_comp_awards WHERE profile_id=11 AND award_key LIKE 'week-%'").fetchone()
            self.assertIn('Hạng 2',a['label']);self.assertEqual(json.loads(a['rewards']),comp.catalog()['weekly']['2'])

    def test_four_team_cup_plays_two_semis_final_tie_and_awards_every_rank_once(self):
        self.now.return_value=int(datetime.fromisoformat('2026-12-19T19:00:00+07:00').timestamp())
        for team in range(1,5):self.register(team,'cup')
        with storage.connection() as db:semis=[dict(r) for r in db.execute('SELECT * FROM bb_comp_matches WHERE round=1')]
        self.assertEqual(len(semis),2)
        for row in semis:self.settle(row)
        comp.advance(self.hub)
        with storage.connection() as db:final=dict(db.execute('SELECT * FROM bb_comp_matches WHERE round=2').fetchone())
        self.assertEqual(final['phase'],'active');self.settle(final,winner=0)
        comp.advance(self.hub)
        with storage.connection() as db:
            cup=db.execute('SELECT * FROM bb_comp_cups').fetchone();self.assertEqual(cup['phase'],'completed');self.assertEqual(cup['winner'],1)
            awards=[json.loads(r[0])[0]['quantity'] for r in db.execute('SELECT rewards FROM bb_comp_awards')]
            self.assertEqual(sorted(awards),[50]*10+[100]*5+[200]*5)
        with self.assertRaises(ValueError):self.action(1,'ready','cup')

    def test_cup_only_registration_does_not_seed_or_change_the_team_ladder(self):
        self.now.return_value=int(datetime.fromisoformat('2026-12-19T19:00:00+07:00').timestamp())
        self.register(1,'cup')
        with storage.connection() as db:self.assertEqual(db.execute('SELECT count(*) FROM bb_comp_ladder').fetchone()[0],0)
        self.now.return_value+=3600;self.register(2)
        with storage.connection() as db:self.assertEqual(db.execute('SELECT position FROM bb_comp_ladder WHERE team_id=2').fetchone()[0],1)

    def test_cancelled_selection_aborts_cup_without_inventing_a_winner(self):
        self.now.return_value=int(datetime.fromisoformat('2026-12-19T19:00:00+07:00').timestamp())
        for team in range(1,5):self.register(team,'cup')
        with storage.connection() as db:room=db.execute('SELECT room_id FROM bb_comp_matches LIMIT 1').fetchone()[0]
        self.hub.close_room(room);comp.advance(self.hub)
        with storage.connection() as db:
            self.assertEqual(db.execute('SELECT phase FROM bb_comp_cups').fetchone()[0],'cancelled')
            self.assertEqual(db.execute('SELECT count(*) FROM bb_comp_awards').fetchone()[0],0)
