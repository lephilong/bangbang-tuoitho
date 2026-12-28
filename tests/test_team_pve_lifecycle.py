"""Co-op PvE reservation lifecycle through the real _tick/_bind/_abort_start/_recover paths.

Policy pinned here (per M870 lead review):
- Cancelling an unstarted run (abandon during loading, abort_start) refunds the
  daily attempt: cancel_unstarted deletes the outcome-NULL rows.
- A started battle that is abandoned without a result keeps its daily attempt
  (daily_entries counts attempts). No refund is applied post-start.
- A server restart finalizes loading-phase reservations (deleted) and keeps
  battle-phase attempts consumed.
"""
import json
import time
import unittest

from test_foundation import FoundationFixture
import multiplayer_battle
import storage
import team_pve


DAY = '2099-01-01'


class FakeArena:
    """Only what _tick touches when no simulation runs (match.arena.pk['finished'])."""
    pk = {'finished': False, 'winner': 0, 'stats': {}, 'scores': {}}


def coop_states(uuid):
    return {i: dict(char_id=i, name=f'P{i}', room=dict(camp=1),
                    battle=dict(match_uuid=uuid, entered=True, team_day=DAY))
            for i in (1, 2)}


class TeamPveLifecycleTests(FoundationFixture):
    def setUp(self):
        super().setUp()
        team_pve.initialize()
        with storage.connection(write=True) as db:
            db.execute('ALTER TABLE worlds ADD COLUMN arena TEXT')
            db.execute('ALTER TABLE worlds ADD COLUMN updated_ms INTEGER NOT NULL DEFAULT 0')
            db.execute(multiplayer_battle.DDL)

    def service_with_match(self, db, room_id, uuid, *, phase='loading'):
        service = multiplayer_battle.BattleService()
        service._db = db
        states = coop_states(uuid)
        match = multiplayer_battle.Match(
            room_id=room_id,
            state=dict(room=dict(team_pve=True), battle=dict(match_uuid=uuid, team_day=DAY, entered=True),
                       bots=[]),
            states=states, objects={1: 1, 2: 2}, clock_ms=0, arena=FakeArena(), phase=phase)
        match.mailboxes = {i: multiplayer_battle.Mailbox() for i in states}
        service.matches[room_id] = match
        service.membership.update({1: room_id, 2: room_id})
        db.execute('INSERT INTO multiplayer_matches VALUES(?,?,?,?,?,?)',
                   (room_id, uuid, phase, '{}', None, int(time.time() * 1000)))
        db.commit()
        team_pve.reserve(db, uuid, states, DAY)
        db.commit()
        return service, match

    def test_loading_abandon_cancels_reservation_and_closes_room(self):
        with storage.connection(write=True) as db:
            service, match = self.service_with_match(db, 901, 'load-abandon')
            now = time.monotonic()
            match.disconnected_at = {1: now - multiplayer_battle.DISCONNECT_GRACE - 1,
                                     2: now - multiplayer_battle.DISCONNECT_GRACE - 1}
            service._tick(match, now)
            self.assertNotIn(901, service.matches)
            self.assertEqual(team_pve.daily_entries(db, 1, DAY), 0)
            self.assertIsNone(db.execute("SELECT 1 FROM team_pve_runs WHERE match_uuid='load-abandon'").fetchone())
            self.assertEqual(db.execute('SELECT phase FROM multiplayer_matches WHERE room_id=901').fetchone()[0],
                             'abandoned')
            state = json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=1').fetchone()[0])
            self.assertIsNone(state['room'])
            self.assertIsNone(state['battle'])
            self.assertIn('multiplayer_notice', state)

    def test_abort_start_refunds_reservation_without_result(self):
        with storage.connection(write=True) as db:
            service, match = self.service_with_match(db, 902, 'abort-start')
            self.assertTrue(service._abort_start(902, 'abort-start'))
            self.assertNotIn(902, service.matches)
            self.assertEqual(team_pve.daily_entries(db, 1, DAY), 0)
            self.assertFalse(service._abort_start(902, 'abort-start'))

    def test_started_abandon_keeps_daily_attempt_consumed(self):
        # Pin the lead-reviewed policy: abandoning after play started is NOT a refund.
        # The attempt stays counted; no reward is ever paid for the abandoned run.
        with storage.connection(write=True) as db:
            service, match = self.service_with_match(db, 903, 'battle-abandon', phase='battle')
            now = time.monotonic()
            match.disconnected_at = {1: now - multiplayer_battle.DISCONNECT_GRACE - 1,
                                     2: now - multiplayer_battle.DISCONNECT_GRACE - 1}
            service._tick(match, now)
            self.assertNotIn(903, service.matches)
            self.assertEqual(team_pve.daily_entries(db, 1, DAY), 1)
            self.assertEqual(team_pve.daily_entries(db, 2, DAY), 1)
            # deliver() only rewards outcome='win'; assert nothing is reward-eligible
            # or delivered rather than pinning the exact NULL-outcome storage.
            rewarded = db.execute(
                "SELECT COUNT(*) FROM team_pve_runs WHERE match_uuid='battle-abandon' "
                "AND (outcome='win' OR delivered=1)").fetchone()[0]
            self.assertEqual(rewarded, 0)

    def test_reconnect_within_grace_clears_timer_and_prevents_abandon(self):
        with storage.connection(write=True) as db:
            service, match = self.service_with_match(db, 904, 'reconnect')
            now = time.monotonic()
            match.disconnected_at = {1: now - (multiplayer_battle.DISCONNECT_GRACE - 30),
                                     2: now - (multiplayer_battle.DISCONNECT_GRACE - 30)}
            snapshot = service._bind(1)
            self.assertEqual(snapshot['bots'], [])
            self.assertNotIn(1, match.disconnected_at)
            self.assertIn(1, match.connected)
            service._tick(match, time.monotonic())
            self.assertIn(904, service.matches)
            self.assertEqual(team_pve.daily_entries(db, 1, DAY), 1)

    def test_restart_finalizes_loading_reservations_and_keeps_started_attempts(self):
        with storage.connection(write=True) as db:
            service_a, match_a = self.service_with_match(db, 905, 'restart-loading')
            service_b, match_b = self.service_with_match(db, 906, 'restart-battle', phase='battle')
            for ident in (1, 2):
                state = json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?', (ident,)).fetchone()[0])
                state['multiplayer_room_id'] = 906
                state['multiplayer_object_id'] = ident
                db.execute('UPDATE worlds SET state=? WHERE profile_id=?', (json.dumps(state), ident))
            db.commit()
            service_a._recover()
            self.assertEqual(team_pve.daily_entries(db, 1, DAY), 1)  # only the battle-phase row survives
            self.assertIsNone(db.execute("SELECT 1 FROM team_pve_runs WHERE match_uuid='restart-loading'").fetchone())
            self.assertIsNotNone(db.execute("SELECT 1 FROM team_pve_runs WHERE match_uuid='restart-battle'").fetchone())
            self.assertEqual(
                [phase for (phase,) in db.execute('SELECT phase FROM multiplayer_matches ORDER BY room_id')],
                ['interrupted', 'interrupted'])
            state = json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=2').fetchone()[0])
            self.assertNotIn('multiplayer_room_id', state)
            self.assertIn('multiplayer_notice', state)


if __name__ == '__main__':
    unittest.main()