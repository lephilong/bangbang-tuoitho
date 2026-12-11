import json
from unittest.mock import patch
from datetime import datetime, timezone, timedelta
from test_foundation import FoundationFixture
import social_quests
import storage

class QuestProgressTests(FoundationFixture):
    def setUp(self):
        super().setUp()
        with storage.connection(write=True) as db:
            db.execute('CREATE TABLE garage(profile_id INTEGER,data TEXT)')
            db.execute('CREATE TABLE match_history(profile_id INTEGER,ended_ms INTEGER)')
            db.execute('CREATE TABLE world_boss_scores(profile_id INTEGER,damage INTEGER)')
            db.execute('INSERT INTO garage VALUES(1,?)',(json.dumps(dict(level=1,stth_level=0)),))
        self.day=patch.object(social_quests,'_vn_day_key',return_value='2026-12-11');self.day.start();self.addCleanup(self.day.stop)

    def progress(self):
        with storage.connection() as db:return social_quests._quest_progress(db,1)

    def setting(self,name,value):
        with storage.connection(write=True) as db:
            db.execute('INSERT OR REPLACE INTO settings VALUES(?,?)',(name,json.dumps(value)))

    def test_strengthened_tank_counts_actual_native_strength(self):
        self.assertFalse(self.progress()['tank_collector'][0])
        with storage.connection(write=True) as db:
            db.execute('UPDATE garage SET data=?',(json.dumps(dict(level=1,stth_level=1)),))
        self.assertTrue(self.progress()['tank_collector'][0])

    def test_pve_clear_requires_current_day_and_actual_clear(self):
        key=storage.setting_key('pve_progress',1)
        self.setting(key,dict(clears=1,last_clear_day='2026-12-11'))
        self.assertTrue(self.progress()['pve_explorer'][0])
        self.setting(key,dict(clears=1,last_clear_day='2026-12-10'))
        self.assertFalse(self.progress()['pve_explorer'][0])
        self.setting(key,dict(clears=0,last_clear_day='2026-12-11',maps={}))
        self.assertFalse(self.progress()['pve_explorer'][0])

    def test_pvp_history_must_be_today_in_vietnam(self):
        start=int(datetime(2026,12,11,tzinfo=timezone(timedelta(hours=7))).timestamp()*1000)
        with storage.connection(write=True) as db:db.execute('INSERT INTO match_history VALUES(1,?)',(start-1,))
        self.assertFalse(self.progress()['arena_boss'][0])
        with storage.connection(write=True) as db:db.execute('INSERT INTO match_history VALUES(1,?)',(start,))
        self.assertTrue(self.progress()['arena_boss'][0])

    def test_old_boss_score_does_not_complete_every_future_day(self):
        with storage.connection(write=True) as db:db.execute('INSERT INTO world_boss_scores VALUES(1,1000)')
        self.assertFalse(self.progress()['arena_boss'][0])
        self.setting('quest_boss_day:1','2026-12-11')
        self.assertTrue(self.progress()['arena_boss'][0])

    def test_claim_is_paid_once_under_concurrent_requests(self):
        from concurrent.futures import ThreadPoolExecutor
        import cosmetic_shop
        with storage.connection(write=True) as db:
            db.execute('UPDATE garage SET data=?',(json.dumps(dict(level=1,stth_level=1)),))
            cosmetic_shop._set(db,storage.setting_key(cosmetic_shop.PROFILE,1),dict(currency=[0]*6))
        social_quests.initialize()
        def claim():
            try:return social_quests.claim_quest('user1','tank_collector')['success']
            except ValueError:return False
        with patch.object(social_quests,'enqueue_packets'):
            with ThreadPoolExecutor(max_workers=2) as pool:results=list(pool.map(lambda _:claim(),range(2)))
        self.assertEqual(sorted(results),[False,True])
        with storage.for_profile(1),storage.connection() as db:
            self.assertEqual(cosmetic_shop.snapshot(db)['currency'][:3],[1000,2000,1000])
            self.assertEqual(db.execute('SELECT COUNT(*) FROM bb_quest_claims').fetchone()[0],1)

    def test_boss_checkpoint_marks_day_only_for_new_credited_damage(self):
        import world_boss_store as boss
        from types import SimpleNamespace
        now=int(datetime(2026,12,11,tzinfo=timezone(timedelta(hours=7))).timestamp()*1000)
        arena=SimpleNamespace(geometry=SimpleNamespace(id=boss.MAP),pk={'world_boss':{'damage':1}})
        state=dict(char_uuid='qa',name='QA',battle={'world_boss':{'round_id':1,'run':'qa-run'}})
        with storage.connection(write=True) as db:
            db.execute('DROP TABLE world_boss_scores')
            db.executescript('CREATE TABLE world_boss_runs(run TEXT PRIMARY KEY,round_id INTEGER,profile_id INTEGER,submitted INTEGER DEFAULT 0); CREATE TABLE world_boss_rounds(id INTEGER,hp INTEGER,revision INTEGER); CREATE TABLE world_boss_scores(round_id INTEGER,profile_id INTEGER,uuid TEXT,name TEXT,damage INTEGER,attained INTEGER,PRIMARY KEY(round_id,profile_id));')
            db.execute('BEGIN IMMEDIATE')
            db.execute('INSERT INTO world_boss_rounds VALUES(1,10000,0)')
            row=dict(id=1,closed_ms=None,hp=10000,revision=0)
            with storage.for_profile(1),patch.object(boss,'now_ms',return_value=now),patch.object(boss,'advance',return_value=row):
                boss.checkpoint(db,state,arena)
                self.assertEqual(json.loads(db.execute("SELECT value FROM settings WHERE name='quest_boss_day:1'").fetchone()[0]),'2026-12-11')
                db.execute("DELETE FROM settings WHERE name='quest_boss_day:1'")
                boss.checkpoint(db,state,arena)
                self.assertIsNone(db.execute("SELECT value FROM settings WHERE name='quest_boss_day:1'").fetchone())
                arena.pk['world_boss']['damage']=2
                boss.checkpoint(db,state,arena)
                self.assertEqual(db.execute('SELECT damage FROM world_boss_scores').fetchone()[0],2000)
                self.assertIsNotNone(db.execute("SELECT value FROM settings WHERE name='quest_boss_day:1'").fetchone())

    def test_pve_winning_checkpoint_records_day_atomically(self):
        import pve_progress as pve
        import pve_balance
        import pve_rules
        import cosmetic_shop
        from types import SimpleNamespace
        arena=SimpleNamespace(geometry=SimpleNamespace(id=201),pk={'finished':True,'winner':1})
        state={'battle':{'pve_run':'qa-pve-win'}}
        with storage.for_profile(1),storage.connection(write=True) as db:
            with patch.object(pve,'deliver',return_value=[]),patch.object(pve,'city_body',return_value=b''),patch.object(pve_balance,'frozen_profile',return_value=None),patch.object(pve_rules,'evaluation',return_value=(1,0)):
                pve.complete(db,state,arena)
                saved=cosmetic_shop._get(db,'pve_progress')
                self.assertEqual(saved['clears'],1)
                self.assertEqual(saved['last_clear_day'],datetime.now(timezone(timedelta(hours=7))).date().isoformat())
                self.assertEqual(pve.complete(db,state,arena),[])
                self.assertEqual(cosmetic_shop._get(db,'pve_progress')['clears'],1)
                state['battle']['pve_run']='qa-pve-loss';arena.pk['winner']=2
                pve.complete(db,state,arena)
                self.assertEqual(cosmetic_shop._get(db,'pve_progress')['clears'],1)
