"""Run from the repository with BB_DATABASE set to an isolated, seeded game DB."""
import hashlib
from pathlib import Path
import random
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'server'))
from battle_runtime import BattleArena
from bot_ai import walk
from types import SimpleNamespace
from storage import database_path

ROSTER = (10000087, 10000002, 10000106, 10000080, 10000101,
          10000088, 10000109, 10000081, 10000110, 10000071)


class BattleBudget(unittest.TestCase):
    def test_happy_authored_adjacent_waypoint_survives_empty_navigation_path(self):
        class Walker:
            id=2;camp=0;motion=None
            info={'tank_id':10000019,'robo':True,'happy_npc':True}
            def blocked(self,action,now):return False
            def position_at(self,now):return (12,12)
            def _speed(self,now):return 100
        actor=Walker()
        arena=SimpleNamespace(geometry=SimpleNamespace(id=81,walk_end=lambda start,end,water:end),navigation=SimpleNamespace(),_walk_cache=(100,(),{}))
        brain={'path':[],'repath_at':500}
        self.assertTrue(walk(arena,actor,brain,(12,36),100))
        self.assertEqual(actor.motion,((12,12),(12,36),100,340))

    def test_moving_bot_does_not_recompute_speed_or_start_a_second_grid_step(self):
        class Moving:
            motion = ((0, 0), (24, 0), 0, 120)

            def blocked(self, action, now):
                return False

            def _speed(self, now):
                raise AssertionError("Recomputed speed before the active motion completed")

        self.assertEqual(walk(None, Moving(), {}, (300, 300), 50), [])

    def test_single_bot_step_only_calculates_speed_once(self):
        class Walker:
            id = 2
            camp = 1
            motion = None
            info = {'tank_id': 10000002}
            speed_reads = 0

            def blocked(self, action, now):
                return False

            def position_at(self, now):
                return 12, 12

            def _speed(self, now):
                self.speed_reads += 1
                return 300

        actor = Walker()
        arena = SimpleNamespace(
            geometry=SimpleNamespace(id=19, walk_end=lambda start, end, water: end),
            navigation=SimpleNamespace(),
            _walk_cache=(100, (), {}),
        )
        brain = {'path': [(96, 12)], 'repath_at': 500}
        self.assertTrue(walk(arena, actor, brain, (96, 12), 100))
        self.assertEqual(actor.motion, ((12, 12), (36, 12), 100, 180))
        self.assertEqual(actor.speed_reads, 1)

    @unittest.skipUnless(database_path().is_file(), 'Needs deployed combat tables')
    def test_5v5_robo_packet_stream(self):
        # Recorded from the Python backend before changing the frame loop.
        # Fixed simulation time and RNG keep cooldowns and bot choices identical.
        ms = 1731400000000
        bots = [dict(object_id=i+2, acct_id=88888888+i, name=f'Bot{i}', tank_id=tank,
                     tank_level=6, tank_ext=0, tank_strength=0,
                     side='allies' if i<4 else 'enemies', ready=1, in_room=True)
                for i, tank in enumerate(ROSTER[1:])]
        state = dict(char_id=90000001, name='Bench', tank_id=ROSTER[0], tank_level=6,
                     tank_ext=0, bots=bots, battle={'scene_id':123},
                     room={'map_id':19, 'camp':1, 'room_type':2})
        arena = BattleArena(state, clock=lambda:ms, rng=random.Random(99), bot_attacks=True)
        digest = hashlib.sha256()
        for _ in range(600):
            ms += 25
            for mid, body in arena.tick():
                digest.update(str(mid).encode())
                digest.update(body)
        self.assertEqual(digest.hexdigest(), '905966b45b41718adf37c6d37c5d4dd50999c4a7f7d3877dbdbd21412883a41f')


if __name__ == '__main__':
    unittest.main()
