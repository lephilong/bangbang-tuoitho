"""Co-op PvE completion paid through the real settlement path.

Target: ``BattleService._persist_many`` -> ``team_pve.settle`` ->
``team_pve.deliver`` -> ``mail_rewards``/``character_progress``, with two
distinct characters and real wallet/EXP/inventory persistence.

``team_pve.settle``, ``team_pve.deliver``, ``mail_rewards`` and
``character_progress`` are never stubbed. The only substitutes are the
checkpoint serializer (``battle_persistence.dump_arena``) and the arena graph,
because this checkout has no combat data; the arena here is a deterministic
finished-PK snapshot, NOT a combat simulation. ``mail_rewards.catalog`` uses
the same static descriptor fixture ``test_netzone_events`` uses, because the
game's template XML sources are absent from this checkout.
"""
from copy import deepcopy
import json
import sqlite3
import struct
from unittest.mock import patch

from test_foundation import FoundationFixture
from characters import pstr
import battle_persistence
import character_progress
import cosmetic_shop
import inventory
import mail_rewards
import multiplayer_battle
import normal_shop
import storage
import team_pve


DAY = '2099-01-01'


class Actor:
    """The two fields the settlement/publish boundary reads off an actor."""

    def __init__(self, ident):
        self.id = ident
        self.info = dict(human=True, acct_id=ident)


class FinishedArena:
    """Deterministic finished PK snapshot; see the module docstring."""

    scene_id = team_pve.MAP_ID

    def __init__(self, winner=1, finished=True):
        self.pk = {'finished': finished, 'winner': winner, 'stats': {}, 'scores': {}}
        self.actors = {ident: Actor(ident) for ident in (1, 2)}


class CommitFailsOnce:
    """Delegating connection whose first commit() raises after the real
    settlement has executed but before the underlying commit lands."""

    def __init__(self, db):
        self._db = db
        self.failures = 1

    def __getattr__(self, name):
        return getattr(self._db, name)

    def commit(self):
        if self.failures:
            self.failures -= 1
            raise RuntimeError('simulated commit failure after settlement')
        self._db.commit()


class CoopSettlementTests(FoundationFixture):
    def setUp(self):
        super().setUp()
        with storage.connection(write=True) as db:
            db.execute('CREATE TABLE garage(profile_id INTEGER,ordinal INTEGER,'
                       'uuid TEXT,tank_id INTEGER,data TEXT)')
            db.execute('CREATE TABLE lobby_frames(ordinal INTEGER,frame BLOB)')
            db.execute('ALTER TABLE worlds ADD COLUMN arena TEXT')
            db.execute('ALTER TABLE worlds ADD COLUMN updated_ms INTEGER NOT NULL DEFAULT 0')
            db.execute(multiplayer_battle.DDL)
        # One CHAR_BASIC frame supplies the EXP/stamina bootstrap that
        # character_progress.packet and pve_stamina._load both read.
        body = bytearray(126)
        body[5] = 36
        struct.pack_into('<hh', body, 76, 100, 0)
        body = bytes(body) + pstr('P1') + pstr('1') + bytes(24)
        with storage.connection(write=True) as db:
            db.execute('INSERT INTO lobby_frames VALUES(?,?)',
                       (0, struct.pack('<HHI', len(body) + 8, 1016, 0) + body))
        descriptors = deepcopy(normal_shop.catalog()['rewards'])
        for key, (_, name) in mail_rewards.CURRENCIES.items():
            descriptors['currency:' + key] = dict(
                key='currency:' + key, kind='currency', id=key, category='currency',
                name=name, max_quantity=2_000_000_000, unique=False)
        catalog = patch.object(mail_rewards, 'catalog', return_value=descriptors)
        catalog.start(); self.addCleanup(catalog.stop)
        for ident in (1, 2):
            with storage.for_profile(ident), storage.connection(write=True) as db:
                inventory.save({str(c): [] for c in (2, 3, 4, 5, 6, 7, 9, 10)}, db)
                cosmetic_shop._set(db, cosmetic_shop.PROFILE,
                                   dict(currency=[1_000_000] * 6, avatar=1, decorate=0))
                row = json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',
                                            (ident,)).fetchone()[0])
                row.update(char_id=ident, sex=1)
                db.execute('UPDATE worlds SET state=? WHERE profile_id=?', (json.dumps(row), ident))
        team_pve.initialize()
        # _persist_many opens its own BEGIN IMMEDIATE, so the settlement
        # connection must be raw autocommit, not a write-mode storage scope.
        self.db = sqlite3.connect(self.path, isolation_level=None, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.execute('PRAGMA foreign_keys=ON')

    def tearDown(self):
        # Must close before FoundationFixture.tearDown deletes the temp dir.
        self.db.close()
        super().tearDown()

    # ---- observation helpers (read-only; no settlement logic re-implemented) ----
    def wallet(self, ident):
        with storage.for_profile(ident), storage.connection() as db:
            return cosmetic_shop.snapshot(db)['currency']

    def progress(self, ident):
        with storage.for_profile(ident), storage.connection() as db:
            return character_progress.snapshot(db, self.world(ident))

    def material(self, ident):
        with storage.for_profile(ident), storage.connection() as db:
            return sum(item['count'] for item in inventory.load(db)['3']
                       if item['template_id'] == team_pve.MATERIAL)

    def world(self, ident):
        with storage.connection() as db:
            return json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',
                                         (ident,)).fetchone()[0])

    def receipts(self, uuid):
        with storage.connection() as db:
            return {row['profile_id']: dict(outcome=row['outcome'], clear_index=row['clear_index'],
                                            delivered=row['delivered']) for row in db.execute(
                'SELECT profile_id,outcome,clear_index,delivered FROM team_pve_runs '
                'WHERE match_uuid=? ORDER BY profile_id', (uuid,))}

    def snapshot(self):
        return {ident: (self.wallet(ident), self.progress(ident), self.material(ident))
                for ident in (1, 2)}

    # ---- fixture ----
    def finished_coop(self, room_id, uuid, *, disconnected=(), finished=True):
        states = {ident: dict(char_id=ident, name=f'P{ident}', sex=1, char_uuid=str(ident),
                              level=36, char_exp=0, room=dict(camp=1),
                              battle=dict(match_uuid=uuid, entered=True, team_day=DAY))
                  for ident in (1, 2)}
        for ident in disconnected:
            states[ident]['battle']['entered'] = False
        service = multiplayer_battle.BattleService()
        service._db = self.db
        match = multiplayer_battle.Match(
            room_id=room_id,
            state=dict(room=dict(team_pve=True),
                       battle=dict(match_uuid=uuid, team_day=DAY, entered=True), bots=[]),
            states=states, objects={1: 1, 2: 2}, clock_ms=0,
            arena=FinishedArena(finished=finished), phase='battle')
        match.mailboxes = {ident: multiplayer_battle.Mailbox() for ident in states}
        match.connected = set(states) - set(disconnected)
        match.entered = set(states) - set(disconnected)
        service.matches[room_id] = match
        service.membership.update({ident: room_id for ident in states})
        self.db.execute('INSERT INTO multiplayer_matches VALUES(?,?,?,?,?,?)',
                        (room_id, uuid, 'battle', '{}', None, 0))
        return service, match

    def persist(self, service, match, db):
        service._db = db
        with patch.object(battle_persistence, 'dump_arena', return_value=None):
            service._persist_many([match])

    # ---- tests ----
    def test_finished_coop_pays_both_characters_once_through_real_settlement(self):
        before = self.snapshot()
        service, match = self.finished_coop(921, 'coop-complete')
        self.persist(service, match, self.db)
        after = self.snapshot()
        silver, exp, material = team_pve.AWARDS[0]
        for ident in (1, 2):
            self.assertEqual(after[ident][0][1], before[ident][0][1] + silver, f'P{ident} silver')
            self.assertEqual(after[ident][2], before[ident][2] + material, f'P{ident} material')
            self.assertEqual(after[ident][1]['exp'], before[ident][1]['exp'] + exp, f'P{ident} exp')
            self.assertEqual(after[ident][1]['level'], before[ident][1]['level'], f'P{ident} level')
        self.assertEqual(self.receipts('coop-complete'),
                         {1: dict(outcome='win', clear_index=1, delivered=1),
                          2: dict(outcome='win', clear_index=1, delivered=1)})
        # The persisted world carries the settlement marker and the award record.
        for ident in (1, 2):
            world = self.world(ident)
            self.assertTrue(world['battle']['completed_recorded'])
            self.assertEqual(world['battle']['team_award'],
                             dict(silver=silver, exp=exp, material=material))
        # The live states were published only after the commit, with the marker.
        for ident in (1, 2):
            self.assertTrue(match.states[ident]['battle']['completed_recorded'])

    def test_repeat_finish_and_login_retry_do_not_pay_twice(self):
        before = self.snapshot()
        service, match = self.finished_coop(922, 'coop-once')
        self.persist(service, match, self.db)
        paid = self.snapshot()
        # A second finished tick must not settle again (completed_recorded gate).
        self.persist(service, match, self.db)
        self.assertEqual(self.snapshot(), paid)
        # nor may the login-time delivery path re-grant the same receipt.
        for ident in (1, 2):
            state = self.world(ident)
            state['char_id'] = ident
            with storage.for_profile(ident):
                self.assertEqual(team_pve.deliver(self.db, state), [])
        self.assertEqual(self.snapshot(), paid)
        self.assertEqual(self.receipts('coop-once'),
                         {1: dict(outcome='win', clear_index=1, delivered=1),
                          2: dict(outcome='win', clear_index=1, delivered=1)})
        self.assertNotEqual(paid, before)

    def test_commit_failure_after_settlement_leaves_state_and_database_untouched(self):
        before = self.snapshot()
        service, match = self.finished_coop(923, 'coop-rollback', finished=False)
        # Match creation persists the daily reservation in its own transaction,
        # before a later battle-completion transaction can settle it.
        self.persist(service, match, self.db)
        reserved = {ident: dict(outcome=None, clear_index=None, delivered=0)
                    for ident in (1, 2)}
        self.assertEqual(self.receipts('coop-rollback'), reserved)
        match.arena.pk['finished'] = True
        live = deepcopy(match.states)
        with self.assertRaises(RuntimeError):
            self.persist(service, match, CommitFailsOnce(self.db))
        # Measured, not assumed: the live states must be byte-identical after
        # the rolled-back settlement, and nothing may have been credited.
        self.assertEqual(match.states, live, 'live match.states mutated before commit')
        self.assertEqual(self.snapshot(), before, 'database credited before commit')
        # The previously committed reservation survives the failed settlement
        # untouched; retry settles that same receipt exactly once.
        self.assertEqual(self.receipts('coop-rollback'), reserved)
        self.persist(service, match, self.db)
        silver, exp, material = team_pve.AWARDS[0]
        after = self.snapshot()
        for ident in (1, 2):
            self.assertEqual(after[ident][0][1], before[ident][0][1] + silver)
            self.assertEqual(after[ident][2], before[ident][2] + material)
            self.assertEqual(after[ident][1]['exp'], before[ident][1]['exp'] + exp)
        self.assertEqual(self.receipts('coop-rollback'),
                         {1: dict(outcome='win', clear_index=1, delivered=1),
                          2: dict(outcome='win', clear_index=1, delivered=1)})

    def test_explicit_leaver_is_excluded_but_a_connected_teammate_is_paid(self):
        before = self.snapshot()
        service, match = self.finished_coop(924, 'coop-leaver')
        match.left.add(2)
        match.states[2]['battle']['entered'] = False
        self.persist(service, match, self.db)
        silver, exp, material = team_pve.AWARDS[0]
        self.assertEqual(self.wallet(1)[1], before[1][0][1] + silver)
        self.assertEqual(self.material(1), before[1][2] + material)
        self.assertEqual(self.progress(1)['exp'], before[1][1]['exp'] + exp)
        # The explicit leaver keeps its consumed attempt, is never rewarded and
        # keeps its already-clean lobby world (skipped by the world-update loop).
        self.assertEqual(self.receipts('coop-leaver'),
                         {1: dict(outcome='win', clear_index=1, delivered=1),
                          2: dict(outcome='left', clear_index=None, delivered=0)})
        self.assertEqual(self.wallet(2), before[2][0])
        self.assertEqual(self.material(2), before[2][2])
        self.assertEqual(self.progress(2), before[2][1])
        self.assertNotIn('completed_recorded', self.world(2).get('battle', {}))

    def test_disconnected_player_is_ineligible_under_current_finish_filter(self):
        # The local finish filter excludes battle.entered=False. This records
        # current behavior only; the original Dark reconnect/grace payout rule
        # has not been verified and must not be inferred from this fixture.
        before = self.snapshot()
        service, match = self.finished_coop(925, 'coop-disconnect', disconnected=(2,))
        self.persist(service, match, self.db)
        silver, exp, material = team_pve.AWARDS[0]
        self.assertEqual(self.wallet(1)[1], before[1][0][1] + silver)
        self.assertEqual(self.wallet(2), before[2][0])
        self.assertEqual(self.material(2), before[2][2])
        self.assertEqual(self.receipts('coop-disconnect'),
                         {1: dict(outcome='win', clear_index=1, delivered=1),
                          2: dict(outcome='left', clear_index=None, delivered=0)})
        self.assertEqual(team_pve.daily_entries(self.db, 2, DAY), 1)


if __name__ == '__main__':
    import unittest
    unittest.main()
