import json
from types import SimpleNamespace
import unittest

import test_foundation
import guild_war
import multiplayer_battle
import storage


class GuildWarTests(test_foundation.FoundationFixture):
    def setUp(self):
        super().setUp()
        self.hub.close_room(self.room_id)
        guild_war.initialize()
        with storage.connection(write=True) as db:
            db.execute('DELETE FROM guild_members')
            for ident in range(1, 11):
                if ident > 4:
                    db.execute('INSERT INTO worlds VALUES (?,?)',
                               (ident, json.dumps(dict(level=36, char_uuid=str(ident), name=f'P{ident}'))))
                    db.execute('INSERT INTO characters VALUES (?,?)', (ident, f'user{ident}'))
                    self.generations[ident] = self.hub.register(ident, dict(name=f'P{ident}', level=36))
                guild = 1 if ident % 2 else 2
                db.execute('INSERT INTO guild_members VALUES (?,?,?,?)', (ident, guild, guild, '{}'))

    def do(self, profile, action, **values):
        return guild_war.action(profile, dict(action=action, **values), hub=self.hub)

    def matched(self):
        for ident in range(1, 11):
            self.do(ident, 'join')
        self.do(1, 'ready')
        result = self.do(2, 'ready')
        return result['active']['id'], result['active']['room_id']

    def test_two_rosters_create_one_locked_5v5_arena(self):
        ident, room_id = self.matched()
        room = self.hub.room_data(room_id)
        self.assertEqual(room['phase'], 'selecting')
        self.assertEqual([m['camp'] for m in room['members']].count(1), 5)
        self.assertEqual([m['camp'] for m in room['members']].count(2), 5)
        self.assertEqual(room['bots'], [])
        self.assertEqual(room['config']['guild_war_id'], ident)
        self.assertEqual(self.hub.list_rooms(), [])
        with self.assertRaises(ValueError):
            self.do(1, 'join')

    def test_captain_and_full_roster_required(self):
        self.do(1, 'join')
        with self.assertRaisesRegex(ValueError, '5 thành viên'):
            self.do(1, 'ready')
        self.do(3, 'join')
        with self.assertRaisesRegex(ValueError, 'đội trưởng'):
            self.do(3, 'ready')

    def test_roster_withdrawal_clears_readiness(self):
        for ident in (1, 3, 5, 7, 9):
            self.do(ident, 'join')
        self.do(1, 'ready')
        self.do(3, 'leave')
        status = guild_war.status(1, hub=self.hub)
        self.assertFalse(status['team']['ready'])
        self.assertEqual(len(status['team']['roster']), 4)

    def test_settlement_is_atomic_and_idempotent(self):
        ident, _ = self.matched()
        arena = SimpleNamespace(pk=dict(finished=True, winner=1, scores={1:1000, 2:500}))
        states = {p:{} for p in range(1, 11)}
        with self.assertRaises(RuntimeError), storage.connection(write=True) as db:
            guild_war.settle(db, ident, states, arena)
            raise RuntimeError('simulate crash before commit')
        with storage.connection() as db:
            self.assertIsNone(db.execute('SELECT owner_guild FROM guild_war_territories').fetchone()[0])
            self.assertEqual(db.execute('SELECT count(*) FROM guild_war_receipts').fetchone()[0], 0)
        with storage.connection(write=True) as db:
            guild_war.settle(db, ident, states, arena)
            guild_war.settle(db, ident, states, arena)
        status = self.do(1, 'claim', match_id=ident)
        self.assertEqual(status['territory']['owner_guild'], 1)
        self.assertEqual(status['history'][0]['outcome'], 'win')
        self.do(1, 'claim', match_id=ident)
        with storage.connection() as db:
            self.assertEqual(db.execute('SELECT count(*) FROM guild_war_receipts').fetchone()[0], 10)
            self.assertEqual(guild_war.team_results(db, 1)['wins'], 1)
            self.assertEqual(guild_war.team_results(db, 2)['loses'], 1)

    def test_cancelled_selection_does_not_transfer_territory(self):
        ident, room_id = self.matched()
        self.hub.detach(1, self.generations[1])
        self.assertIsNone(self.hub.room_data(room_id))
        status = guild_war.status(1, hub=self.hub)
        self.assertIsNone(status['active'])
        self.assertIsNone(status['territory']['owner_guild'])
        with storage.connection() as db:
            self.assertEqual(db.execute('SELECT phase FROM guild_war_matches WHERE id=?', (ident,)).fetchone()[0], 'cancelled')

    def test_start_revalidates_current_guild_membership(self):
        ident, room_id = self.matched()
        states = {m['profile_id']:dict(room=dict(camp=m['camp'])) for m in self.hub.room_data(room_id)['members']}
        with storage.connection(write=True) as db:
            guild_war.validate_start(db, ident, states)
            db.execute('DELETE FROM guild_members WHERE profile=1')
            with self.assertRaises(ValueError):
                guild_war.validate_start(db, ident, states)

    def test_restart_cancels_unfinished_round_without_award(self):
        ident, _ = self.matched()
        guild_war.initialize()
        with storage.connection() as db:
            self.assertEqual(db.execute('SELECT phase FROM guild_war_matches WHERE id=?', (ident,)).fetchone()[0], 'cancelled')
            self.assertEqual(db.execute('SELECT count(*) FROM guild_war_receipts').fetchone()[0], 0)

    def test_abandoned_round_releases_members_without_award(self):
        ident, room_id = self.matched()
        with storage.connection() as db:
            db.execute(multiplayer_battle.DDL)
            db.commit()
            service = multiplayer_battle.BattleService()
            service._db = db
            match = multiplayer_battle.Match(room_id=room_id, state=dict(room=dict(guild_war_id=ident)),
                                             states={}, objects={}, clock_ms=0)
            service.matches[room_id] = match
            service._abandon(match)
            self.assertNotIn(room_id, service.matches)
            self.assertIsNone(guild_war.active_match(db, 1))
            guild_war.require_mutable(db, 1)
            self.assertEqual(db.execute('SELECT count(*) FROM guild_war_receipts').fetchone()[0], 0)
            self.assertIsNone(db.execute('SELECT owner_guild FROM guild_war_territories').fetchone()[0])

    def test_draw_keeps_existing_owner_and_completed_result_is_final(self):
        ident, _ = self.matched()
        with storage.connection(write=True) as db:
            db.execute('UPDATE guild_war_territories SET owner_guild=2')
            guild_war.settle(db, ident, {p:{} for p in range(1,11)},
                             SimpleNamespace(pk=dict(finished=True,winner=0,scores={1:500,2:500})))
            guild_war.cancel(db, ident)
            self.assertEqual(db.execute('SELECT owner_guild FROM guild_war_territories').fetchone()[0], 2)
            self.assertEqual(db.execute('SELECT phase FROM guild_war_matches').fetchone()[0], 'completed')
            self.assertEqual(guild_war.team_results(db, 1)['score'], 1)


if __name__ == '__main__':
    unittest.main()
