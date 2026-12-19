from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from datetime import datetime
import json
import struct
from types import SimpleNamespace
from unittest.mock import patch

from test_netzone_quests import QuestFixture
import character_progress
import inventory
import offline_mail
import pvp_drop_events as drops
import source_campaigns as game
import storage


def stamp(clock):return int(datetime.fromisoformat('2026-12-19T'+clock+'+07:00').timestamp())


class PvpDropTests(QuestFixture):
    def setUp(self):
        super().setUp();offline_mail.initialize(start_worker=False);game.initialize(start_worker=False)
        self.at=stamp('10:00:00');self.states={i:dict(level=36,room=dict(camp=i)) for i in (1,2)}
        self.room=dict(random_match=True,map_id=19)
        with storage.connection() as db:
            game.available(db) # Fixture metadata subset; real source DB is checked separately.
            self.frozen=drops.freeze(db,self.room,self.states,self.at)
        self.arena=SimpleNamespace(pk=dict(finished=True))
    def record(self,ident=1,key='a'*32,**fields):
        state=dict(battle=dict(pvp_drop=deepcopy(self.frozen),entered=True))
        summary=dict(match_uuid=key,forfeit=False,ranked=False,started_at=self.at,duration=60,ended_at=self.at+60)
        summary.update(fields)
        with storage.connection(write=True) as db:return drops.record(db,ident,state,self.arena,summary)
    def count_awards(self):
        with storage.connection() as db:return db.execute('SELECT count(*) FROM bb_pvp_event_awards').fetchone()[0]

    def test_source_windows_and_maps_keep_exact_boundaries_and_plain_membership(self):
        for clock,event in [('09:59:59',None),('10:00:00',4),('10:59:59',4),('11:00:00',None),('15:00:00',6),('16:00:00',None),('21:00:00',7),('22:00:00',None)]:
            w=drops.window(stamp(clock));self.assertEqual(w['id'] if w else None,event)
        maps=(1,4,17,18,19,20,21,34,35,36)
        self.assertEqual(drops.maps(self.at,maps),maps[:7]);self.assertEqual(drops.maps(stamp('11:00:00'),maps),maps)

    def test_only_real_opposing_random_teams_on_source_maps_freeze_a_context(self):
        with storage.connection() as db:
            for extra in [dict(random_match=False),dict(ranked=True),dict(team_pve=True),dict(guild_war_id=1),dict(map_id=34)]:
                self.assertIsNone(drops.freeze(db,dict(self.room,**extra),self.states,self.at))
            self.assertIsNone(drops.freeze(db,self.room,{1:self.states[1]},self.at))
            self.assertIsNone(drops.freeze(db,self.room,self.states,stamp('11:00:00')))
        self.assertEqual([r['quantity'] for r in self.frozen['rewards']],[40,40])

    def test_ineligible_results_do_not_consume_limit_or_grant(self):
        for fields in [dict(forfeit=True),dict(ranked=True),dict(duration=59),dict(started_at=self.at+1)]:
            self.assertIsNone(self.record(**fields))
        self.arena.pk['finished']=False;self.assertIsNone(self.record());self.arena.pk['finished']=True
        self.frozen['participants']['1']['eligible']=False;self.assertIsNone(self.record())
        self.assertEqual(self.count_awards(),0)

    def test_quota_is_atomic_shared_across_sessions_and_retry_does_not_lose_reward(self):
        def once(n):return self.record(key=f'{n:032x}')
        with ThreadPoolExecutor(max_workers=5) as pool:results=list(pool.map(once,range(1,6)))
        self.assertEqual(sum(bool(r) for r in results),3);self.assertEqual(self.count_awards(),3)
        with storage.connection() as db:key=db.execute('SELECT match_uuid FROM bb_pvp_event_awards LIMIT 1').fetchone()[0]
        self.assertTrue(self.record(key=key));self.assertEqual(self.count_awards(),3)

    def test_frozen_terms_and_start_day_survive_end_window_midnight_and_current_config_change(self):
        self.at=stamp('21:59:59')
        with storage.connection() as db:self.frozen=drops.freeze(db,self.room,self.states,self.at)
        changed=deepcopy(drops.catalog());changed['baseRewards'][0]['quantity']=999;changed['dailyLimit']=0
        with patch.object(drops,'catalog',return_value=changed):
            self.assertEqual(self.record(ended_at=stamp('23:59:59')+1)[0]['quantity'],40)
        with storage.connection() as db:
            row=db.execute('SELECT day,rewards FROM bb_pvp_event_awards').fetchone()
            self.assertEqual(row['day'],'2026-12-19');self.assertEqual(json.loads(row['rewards'])[0]['quantity'],40)

    def test_failed_settlement_rolls_back_reservation_before_mail_delivery(self):
        with self.assertRaises(RuntimeError),storage.connection(write=True) as db:
            drops.record(db,1,dict(battle=dict(pvp_drop=self.frozen,entered=True)),self.arena,
                dict(match_uuid='b'*32,forfeit=False,ranked=False,started_at=self.at,duration=60,ended_at=self.at+60))
            raise RuntimeError('world checkpoint failed')
        self.assertEqual(self.count_awards(),0)

    def test_real_mail_claim_and_full_mailbox_retry_keep_immutable_award(self):
        with storage.connection(write=True) as db:
            for n in range(offline_mail.MAIL_CAPACITY):offline_mail.deliver_system(db,1,'Existing','Pending',[dict(kind='currency',id='gift',quantity=1)],'pvp-fill-'+str(n))
        self.record();self.record(ident=2)
        with storage.connection(write=True) as db:
            drops.maintain(db,self.at+61)
            self.assertIsNone(db.execute('SELECT mail_id FROM bb_pvp_event_awards WHERE profile_id=1').fetchone()[0])
            self.assertIsNotNone(db.execute('SELECT mail_id FROM bb_pvp_event_awards WHERE profile_id=2').fetchone()[0])
            db.execute('DELETE FROM offline_mail_v1 WHERE profile_id=1')
            drops.maintain(db,self.at+62);drops.maintain(db,self.at+63)
        with storage.for_profile(1),storage.connection() as db:
            mail=db.execute('SELECT mail_id FROM bb_pvp_event_awards WHERE profile_id=1').fetchone()[0]
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=1').fetchone()[0])
            payload=json.dumps(dict(v=1,action='claim',request_id='pvp-drop-claim',mail_id=mail)).encode()
            _,error=offline_mail.apply(state,struct.pack('<H',len(payload))+payload,db);self.assertIsNone(error)
        self.assertEqual(self.count(3000001),40);self.assertEqual(self.count(3000051),40)

    def test_public_status_cannot_create_match_or_award_from_client_progress(self):
        with patch.object(game,'now',return_value=self.at):
            status=game.status('user1');self.assertTrue(status['pvpDrop']['active']);self.assertEqual(status['pvpDrop']['dailyRemaining'],3)
            with self.assertRaises(ValueError):game.perform('user1',dict(action='pvp_drop_claim',operationId='forged-result',campaignId=game.catalog()['campaignId'],duration=60))
        self.assertEqual(self.count_awards(),0)

    def test_leaving_casual_combat_marks_forfeit_before_its_checkpoint(self):
        from multiplayer_battle import BattleService
        actor=SimpleNamespace(id=1,generation=0,info={},position_at=lambda n:(0,0))
        match=SimpleNamespace(state={'room':{}},states={1:{'battle':{}}},arena=SimpleNamespace(pk={'finished':False},actors={1:actor}),objects={1:1},clock=lambda:1000)
        service=BattleService();service._match=lambda p:match;service._advance_clock=lambda *args:None
        def barrier(*args):raise RuntimeError('checkpoint boundary')
        service._commit_and_publish=barrier
        with self.assertRaisesRegex(RuntimeError,'checkpoint boundary'):service._leave(1,True)
        self.assertTrue(match.states[1]['battle']['forfeit'])
