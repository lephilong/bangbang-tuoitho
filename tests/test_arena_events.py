from copy import deepcopy
from datetime import datetime
import json
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from test_netzone_quests import QuestFixture
import firepower_events as fire
import mail_rewards
import offline_mail
import prebattle_selection
import source_campaigns as game
import storage


def stamp(clock='12:00:00', day='2026-12-19'):
    return int(datetime.fromisoformat(day + 'T' + clock + '+07:00').timestamp())


import arena_events as arena
from datetime import timedelta

class ArenaTests(QuestFixture):
    def setUp(self):
        super().setUp()
        self.hub.close_room(self.room_id)
        offline_mail.initialize(start_worker=False)
        game.initialize(start_worker=False)
        self.clock = patch.object(game, 'now', return_value=stamp('13:00:00')).start()
        self.addCleanup(patch.stopall)
        self.tanks = [10000001, 10000003, 10000019, 10000029, 10000031]
        with storage.connection(write=True) as db:
            for ident in range(1, 11):
                if ident > 4:
                    db.execute('INSERT INTO worlds VALUES(?,?)', (ident, json.dumps(dict(char_id=ident, level=36, name='QA'+str(ident)))))
                else:
                    db.execute('UPDATE worlds SET state=? WHERE profile_id=?', (json.dumps(dict(char_id=ident, level=36, name='QA'+str(ident))), ident))
                db.execute('DELETE FROM garage WHERE profile_id=?', (ident,))
                for n, tank in enumerate(self.tanks):
                    r = dict(tank_id=tank, level=1, uuid=f'{ident}-{tank}', cont_type=0)
                    db.execute('INSERT INTO garage VALUES(?,?,?,?,?)', (ident, n, r['uuid'], tank, json.dumps(r)))
                if ident <= 4:
                    old = self.hub._peers[ident]
                    self.hub.unregister(ident, old['generation'])
                self.generations[ident] = self.hub.register(ident, dict(name='QA'+str(ident), level=36, tank_id=self.tanks[0]))
            available = mail_rewards.catalog(db)
            available['item:3000052'] = dict(key='item:3000052', kind='item', id=3000052, name='Ruby', category='material', container=3, stack_max=9999, max_quantity=1000000, unique=False, level=0)
        fire._queues.pop(self.hub, None)
        self.addCleanup(lambda: fire._queues.pop(self.hub, None))

        arena.initialize()
        patch.object(arena,'choose_happy_map',return_value=dict(id=80,weight=50,maximumPlayers=8)).start()
        arena._queues.pop(self.hub,None)
        self.addCleanup(lambda:arena._queues.pop(self.hub,None))

    def act(self, ident, mode='happy', action='join', op=None):
        self.sequence+=1
        return arena.action(ident,dict(mode=mode,action=action,operationId=op or 'arena-qa-'+str(self.sequence)),hub=self.hub)

    def matched(self,count=2):
        for ident in range(1,count+1):self.act(ident)
        self.clock.return_value+=8
        arena.advance(self.hub)
        return self.hub.room_for(1)

    def test_four_source_windows_and_closing_boundary(self):
        for mode,clock,day,expected in [('happy','13:00:00','2026-12-19',3),('happy','19:00:00','2026-12-19',5),('happy','14:00:00','2026-12-19',None),('fireball','12:00:00','2026-12-21',403),('fireball','17:00:00','2026-12-21',404),('fireball','12:00:00','2026-12-19',None)]:
            actual=arena.window(mode,stamp(clock,day));self.assertEqual(actual['id'] if actual else None,expected)

    def test_fifo_wait_no_bots_individual_roster_and_full_room(self):
        self.act(1);self.act(2);self.assertIsNone(self.hub.room_for(1))
        self.clock.return_value+=7;arena.advance(self.hub);self.assertIsNone(self.hub.room_for(1))
        self.clock.return_value+=1;arena.advance(self.hub);room=self.hub.room_for(1)
        self.assertEqual(room['phase'],'selecting');self.assertEqual(len(room['members']),2)
        self.assertEqual({m['camp'] for m in room['members']},{1,2})
        self.hub.close_room(room['room_id'])
        room=self.matched(8);self.assertEqual(len(room['members']),8)
        self.assertEqual(room['config']['map_id'],80)
        self.assertFalse(any(m.get('bot') for m in room['members']))

    def test_santa_map_pool_uses_source_weights_and_bounds_native_roster(self):
        self.assertEqual([(r['id'],r['weight']) for r in arena.catalog()['happy']['mapPool']],[(80,50),(81,50)])
        arena.choose_happy_map.return_value=dict(id=81,weight=50,maximumPlayers=6)
        room=self.matched(8)
        self.assertEqual(room['config']['map_id'],81)
        self.assertEqual(room['config']['arena_event']['terms']['maximumPlayers'],6)
        self.assertEqual(len(room['members']),6)
        remaining=self.hub.room_for(7)
        self.assertNotEqual(remaining['room_id'],room['room_id'])
        self.assertEqual(len(remaining['members']),2)

    def test_generation_expiry_busy_and_closure(self):
        first=self.act(1,op='arena-retry-one');self.assertEqual(first['receipt'],self.act(1,op='arena-retry-one')['receipt'])
        with self.assertRaises(ValueError):self.act(1,action='cancel',op='arena-retry-one')
        self.hub.unregister(1,self.generations[1]);self.generations[1]=self.hub.register(1,dict(name='New',level=36,tank_id=self.tanks[0]))
        self.assertFalse(arena.status(1,hub=self.hub)['queued']);self.act(1)
        self.clock.return_value+=181;self.assertFalse(arena.status(1,hub=self.hub)['queued'])
        self.clock.return_value=stamp('14:00:00')
        with self.assertRaises(ValueError):self.act(2)
        with self.assertRaises(ValueError):arena.action(1,dict(action='join',mode='happy',operationId='arena-fake-score',score=900),hub=self.hub)

    def test_weekly_roster_durable_unique_quotas_and_ownership(self):
        from collections import Counter
        import random
        with storage.connection(write=True) as db:
            roster=arena.weekly_tanks(db,stamp(),rng=random.Random(11))
            self.assertEqual(roster,arena.weekly_tanks(db,stamp()+3600,rng=random.Random(99)))
            self.assertEqual(len(set(roster)),8)
            kinds={r['tank']:r['kind'] for r in arena.tank_pool()}
            self.assertEqual(Counter(kinds[t] for t in roster),{int(k):v for k,v in arena.catalog()['fireball']['weeklyKindCounts'].items()})
            with self.assertRaises(ValueError):arena.eligible(db,1,'fireball',stamp(),roster=[99999])
            self.assertTrue(arena.eligible(db,1,'happy',stamp()))

    def test_start_rechecks_source_hours_owned_tanks_and_roster(self):
        room=self.matched();states={m['profile_id']:dict(char_id=m['profile_id'],tank_id=self.tanks[0],multiplayer_object_id=m['object_id'],room=dict(camp=m['camp'])) for m in room['members']}
        with storage.connection() as db:
            result=arena.validate_start(db,room['config'],states,self.clock.return_value);self.assertEqual(len(result['participants']),2)
            with self.assertRaises(ValueError):arena.validate_start(db,room['config'],states,stamp('14:00:00'))
            states[1]['tank_id']=99999
            with self.assertRaises(ValueError):arena.validate_start(db,room['config'],states,self.clock.return_value)

    def test_awards_limits_source_silver_exp_atomic_mail_and_forfeit(self):
        room=self.matched();states={m['profile_id']:dict(char_id=m['profile_id'],tank_id=self.tanks[0],multiplayer_object_id=m['object_id'],room=dict(camp=m['camp']),battle=dict(entered=True,match_uuid='a'*32)) for m in room['members']}
        with storage.connection() as db:context=arena.validate_start(db,room['config'],states,self.clock.return_value)
        actors={s['multiplayer_object_id']:SimpleNamespace(id=s['multiplayer_object_id'],info=dict(acct_id=p)) for p,s in states.items()}
        runtime=SimpleNamespace(state=dict(battle=dict(arena_event=context)),actors=actors,pk=dict(finished=True,elapsed=60,stats={i:[0]*21 for i in actors},arena_event=dict(points={i:10 for i in actors})))
        with storage.connection(write=True) as db:
            states[2]['battle']['forfeit']=True;arena.record(db,states,runtime);self.assertEqual(db.execute('SELECT count(*) FROM bb_arena_awards').fetchone()[0],0)
            states[2]['battle']['forfeit']=False
            runtime.pk['arena_event']['points']={i:0 for i in actors}
            arena.record(db,states,runtime)
            zero=db.execute('SELECT rank,rewards FROM bb_arena_awards').fetchall()
            self.assertEqual([(r['rank'],json.loads(r['rewards'])[0]['quantity']) for r in zero],[(0,10),(0,10)])
            db.execute('DELETE FROM bb_arena_awards')
            runtime.pk['arena_event']['points']={i:10 for i in actors}
            for n in range(4):
                for s in states.values():s['battle']['match_uuid']=str(n)*32
                arena.record(db,states,runtime);arena.record(db,states,runtime)
            rows=db.execute('SELECT * FROM bb_arena_awards ORDER BY profile_id,created_at,match_uuid').fetchall();self.assertEqual(len(rows),6)
            self.assertEqual([r['exp'] for r in rows[:3]],[186,177,168])
            self.assertEqual([json.loads(r['rewards'])[-1]['quantity'] for r in rows[:3]],[1000,900,800])
            self.assertEqual(arena.maintain(db,self.clock.return_value),{1,2});self.assertEqual(arena.maintain(db,self.clock.return_value),set())
            self.assertEqual(db.execute('SELECT count(*) FROM bb_comp_mail_exp').fetchone()[0],6)
            self.assertTrue(all(r[0] for r in db.execute('SELECT mail_id FROM bb_arena_awards')))
