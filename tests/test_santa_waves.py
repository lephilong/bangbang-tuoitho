"""Source wave boundaries and gift lifecycle; original transition AI is unknown."""
from copy import deepcopy
import json
from pathlib import Path
import random
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import santa_rules as rules
from arena_mode_rules import HappyNpc

ROOT=Path(__file__).resolve().parents[1]


class SantaWaveTests(unittest.TestCase):
    def setUp(self):
        data=json.loads((ROOT/'server/arena_event_maps.json').read_bytes())['81']
        self.arena=SimpleNamespace(geometry=SimpleNamespace(id=81,data=data,can_walk_to=lambda p:True),
            pk=dict(begin=10000,end=250000,finished=False,arena_event=dict(revision=1,drops={})),
            state=dict(room=dict(arena_event=dict(terms=dict(map81WaveStarts=[0,120,180],maxDrops=24)))),
            actors={},rng=random.Random(7),new_id=lambda kind:123)
        rules.install(self.arena)
        self.event=self.arena.pk['arena_event']

    def advance(self,seconds):
        return rules.advance(self.arena,10000+seconds*1000)

    def ready(self,seconds):
        return [s['definition']['npcs'][0] for s in self.event['spawners'] if rules.birth_ready(self.arena,s,10000+seconds*1000)]

    def test_wave_records_are_relative_and_do_not_mix_future_waves(self):
        self.advance(0)
        self.assertEqual(self.ready(49),[2417]*4)
        self.assertEqual(self.ready(50).count(2421),1)
        for s in self.event['spawners']:
            if rules.birth_ready(self.arena,s,60000):s['spawned']=True
        self.assertEqual(self.ready(99),[])
        self.assertEqual(self.ready(100),[2421])
        self.advance(120)
        self.assertEqual(self.ready(159),[])
        self.assertEqual(self.ready(160),[2422])
        self.advance(180)
        self.assertEqual(self.ready(209),[])
        self.assertEqual(self.ready(210),[2424])

    def test_delayed_source_dialogue_expires_and_checkpoint_data_remains_bounded(self):
        self.advance(49);self.assertIsNone(self.event['santa']['notice'])
        self.advance(50);notice=self.event['santa']['notice']
        self.assertEqual((notice['id'],notice['end']),(3101,65000))
        self.advance(55);self.assertIsNone(self.event['santa']['notice'])
        self.advance(100);self.assertEqual(self.event['santa']['notice']['id'],3102)
        self.advance(160);self.assertEqual(self.event['santa']['notice']['id'],3104)
        self.advance(210);self.assertEqual(self.event['santa']['notice']['id'],3105)
        self.assertLess(len(json.dumps(rules.presentation(self.arena))),500)

    def test_catchup_only_runs_current_wave_and_remove_point_keeps_live_cows(self):
        cow=SimpleNamespace(info={'point':10},alive=True)
        self.arena.actors[1]=cow
        self.advance(211)
        self.assertEqual(self.event['santa']['wave'],3)
        self.assertEqual(self.ready(211),[2424])
        self.assertEqual(self.event['santa']['disabled_points'],{10,14,17,20})
        self.assertTrue(cow.alive)
        dead=SimpleNamespace(arena=self.arena,info={'point':10})
        # Guard must return before the base respawn can increment generation.
        self.assertEqual(HappyNpc._respawn(dead,240000,1),[])

    def actor(self):
        a=SimpleNamespace(id=5,generation=1,info=dict(gift_range=120,gift_lifetime_ms=1000,
            gift_skill=1000068,gift_template=400),position_at=lambda now:(828,828))
        self.arena.actors[5]=a
        return a

    def test_gift_is_not_pickable_until_landing_and_lands_once(self):
        a=self.actor();self.assertEqual(len(rules.throw(self.arena,a,60000)),1)
        self.assertEqual(self.event['drops'],{})
        flight=self.event['gift_flights'][0];self.assertEqual(flight['finish'],61000)
        with patch('arena_mode_rules.add_drop') as add:
            self.assertEqual(rules.land(self.arena,60999),[]);add.assert_not_called()
            self.assertEqual(len(rules.entry(self.arena,60500)),1)
            self.assertEqual(len(rules.land(self.arena,61000)),1)
            rules.land(self.arena,62000);add.assert_called_once()
            self.assertEqual(add.call_args.kwargs['value'],5)
        self.assertEqual(self.event['gift_flights'],[])

    def test_gift_generation_cap_collision_and_finished_guards(self):
        a=self.actor();self.event['drops']={i:{} for i in range(24)}
        self.assertEqual(rules.throw(self.arena,a,60000),[])
        self.event['drops'].clear();self.arena.geometry.can_walk_to=lambda p:False
        self.assertEqual(rules.throw(self.arena,a,60000),[])
        self.arena.geometry.can_walk_to=lambda p:True;rules.throw(self.arena,a,60000)
        a.generation+=1
        with patch('arena_mode_rules.add_drop') as add:
            self.assertEqual(len(rules.land(self.arena,61000)),1);add.assert_not_called()
        self.arena.pk['finished']=True
        self.assertEqual(rules.throw(self.arena,a,62000),[])
        self.assertEqual(rules.entry(self.arena,62000),[])

    def test_retired_santa_flight_still_lands_and_reconnect_uses_remaining_path(self):
        a=self.actor();rules.throw(self.arena,a,60000)
        a.info['retired']=True
        self.assertNotEqual(rules.entry(self.arena,60500),rules.entry(self.arena,60000))
        with patch('arena_mode_rules.add_drop') as add:
            rules.land(self.arena,61000);add.assert_called_once()

    def test_other_drop_cannot_take_a_flying_gifts_reserved_slot(self):
        from arena_mode_rules import add_drop
        self.arena.state['room']['arena_event']['terms']['dropLifetimeMs']=20000
        self.event['drops']={i:dict(template=401) for i in range(23)}
        rules.throw(self.arena,self.actor(),60000)
        self.assertEqual(len(self.event['gift_flights']),1)
        add_drop(self.arena,(500,500),template=402,value=20,now=60500)
        self.assertEqual(len(self.event['drops']),23,'Another drop consumed a reserved landing slot')
        rules.land(self.arena,61000)
        self.assertEqual(len(self.event['drops']),24)
        self.assertEqual(self.event['drops'][123]['template'],400)
        self.assertEqual(self.event['drops'][123]['end'],81000)
        rules.land(self.arena,62000)
        self.assertEqual(len(self.event['drops']),24)

    def test_finished_match_cannot_keep_patrolling_or_spawn_more_gifts(self):
        from arena_mode_rules import tick
        from unittest.mock import Mock
        actor=self.actor();actor.info['happy_santa']=True;actor.alive=True
        actor.patrol=Mock(return_value=[(1564,b'continued movement')])
        actor.next_tick_at=999999
        self.event['mode']='happy'
        for s in self.event['spawners']:s['spawned']=True
        self.arena.pk['finished']=True
        self.assertEqual(tick(self.arena,100000),[])
        actor.patrol.assert_not_called()
