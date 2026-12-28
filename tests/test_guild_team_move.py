"""Focused regression coverage for the native guild team-move flows (mid 669/670/665).

Audit context: a "stale invite" candidate claimed that disbanding a team (mid 665)
leaves a guild_invites row pointing at the dead team, so a later accept (mid 670)
would reach move() with dest=None and raise TypeError, which guild_protocol.apply
re-raises (BaseException) and sixcube_server dispatch does not catch.

Verified disproof: storage.connection() always sets PRAGMA foreign_keys=ON and
guild_invites.team carries ON DELETE CASCADE, so the invite dies with the team and
the dangling reference cannot even be re-inserted. mid 670 therefore answers with a
clean tip. These tests lock that behavior in, including the happy path
(invite -> accept -> move, merit halving, 24h cooldown, persistence) and the
permission checks around accept and disband.
"""
import json
import sqlite3
import struct
import unittest

import test_foundation
import guild_protocol
import guild_war
import guilds
import storage
from characters import pstr


class GuildTeamMoveTests(test_foundation.FoundationFixture):
    def setUp(self):
        super().setUp()
        guild_war.initialize()
        with storage.connection(write=True) as db:
            for ident in range(1, 5):
                db.execute('UPDATE worlds SET state=? WHERE profile_id=?',
                           (json.dumps(dict(level=36, char_uuid=str(ident), name=f'P{ident}',
                                            sex=1, vip_level=0)), ident))
            db.execute('INSERT INTO guild_teams VALUES (3,1,?,?)',
                       ('Team3', json.dumps(dict(level=1, leader=1, created=0, coin=0, glory=0, merit=0))))
            # Normalize fixture rows to the shapes guilds.create/join write, so
            # snapshot()/buddy() can pack native guild packets in the test.
            now = 1_700_000_000
            for gid in (1, 2):
                data = dict(level=1, coin=1000, leader=gid, vice=0, created=now, settings=0,
                            min_level=1, min_ladder=0, notice='', recruit='', channel='', research={})
                db.execute('UPDATE guilds SET data=? WHERE id=?', (json.dumps(data), gid))
            for tid, gid in ((1, 1), (2, 2), (3, 1)):
                data = dict(leader=gid, created=now, level=1, coin=1000, glory=0, merit=0)
                db.execute('UPDATE guild_teams SET data=? WHERE id=?', (json.dumps(data), tid))
            for ident, merit in ((1, 2000), (2, 2000), (3, 100)):
                db.execute('UPDATE guild_members SET data=? WHERE profile=?',
                           (json.dumps(dict(joined=now, transferred=0, merit=merit,
                                            all_merit=merit)), ident))

    def act(self, profile, mid, payload):
        """Run one native guild mid through the real transactional apply()."""
        with storage.connection() as db:
            state = json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',
                                          (profile,)).fetchone()[0])
            with storage.for_profile(profile):
                return guild_protocol.apply(state, mid, payload, db)

    def invite(self, inviter, target, tid):
        packets, message = self.act(inviter, 669, struct.pack('<I', tid) + pstr(f'P{target}'))
        self.assertIsNone(message)

    def member(self, profile):
        with storage.connection() as db:
            return guilds.member(db, profile)

    def invites(self):
        with storage.connection() as db:
            return [(row[0], row[1], row[2]) for row in
                    db.execute('SELECT profile,guild,team FROM guild_invites ORDER BY team')]

    def test_stale_team_invite_is_unreachable_after_disband(self):
        self.invite(1, 3, 3)
        self.assertEqual(self.invites(), [(3, 1, 3)])
        _, message = self.act(1, 665, struct.pack('<I', 3))
        self.assertIsNone(message)
        # FK cascade removes the invite together with the disbanded team.
        self.assertEqual(self.invites(), [])
        # The dangling reference cannot even be recreated while FKs are on.
        with storage.connection() as db:
            with self.assertRaises(sqlite3.IntegrityError):
                db.execute('INSERT INTO guild_invites VALUES (3,1,3,1,0)')
        # A late accept for the dead team is a clean tip, never an escaping TypeError.
        _, message = self.act(3, 670, struct.pack('<I', 3) + pstr('3'))
        self.assertEqual(message, 'Không có lời mời chuyển đội này.')
        self.assertEqual(self.member(3)['team'], 1)

    def test_valid_invite_moves_member_halves_merit_and_cooldown_holds(self):
        self.invite(1, 3, 3)
        _, message = self.act(3, 670, struct.pack('<I', 3) + pstr('3'))
        self.assertIsNone(message)
        member = self.member(3)
        self.assertEqual((member['guild'], member['team']), (1, 3))
        self.assertEqual(member['merit'], 50)
        self.assertGreater(member['transferred'], 0)
        self.assertEqual(self.invites(), [])
        # Persistence after reload: the row is re-read from a fresh connection above.
        # Cooldown: a second move inside 24h is refused with a clean tip.
        self.invite(1, 3, 1)
        _, message = self.act(3, 670, struct.pack('<I', 1) + pstr('3'))
        self.assertEqual(message, 'Chưa đủ 1 ngày từ lần chuyển đội trước.')
        self.assertEqual(self.member(3)['team'], 3)

    def test_accept_requires_the_invitee_identity(self):
        self.invite(1, 3, 3)
        _, message = self.act(3, 670, struct.pack('<I', 3) + pstr('1'))
        self.assertEqual(message, 'Chỉ người nhận được chấp nhận lời mời chuyển đội.')
        self.assertEqual(self.member(3)['team'], 1)
        # The invite survives a rejected acceptance.
        self.assertEqual(self.invites(), [(3, 1, 3)])

    def test_disband_requires_officer_and_an_empty_team(self):
        _, message = self.act(3, 665, struct.pack('<I', 3))
        self.assertEqual(message, 'Bạn không có quyền thực hiện thao tác này.')
        _, message = self.act(1, 665, struct.pack('<I', 1))
        self.assertEqual(message, 'Hãy chuyển hết thành viên trước khi giải tán đội.')
        _, message = self.act(1, 665, struct.pack('<I', 3))
        self.assertIsNone(message)
        with storage.connection() as db:
            self.assertIsNone(db.execute('SELECT 1 FROM guild_teams WHERE id=3').fetchone())


if __name__ == '__main__':
    unittest.main()