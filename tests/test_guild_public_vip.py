"""Guild HTTP views must expose the same public VIP facts as character inspect."""
import json
import struct
from unittest.mock import patch

import test_foundation
import character_info
import character_progress
import characters
import cosmetic_shop
import guild_protocol
import guild_war
import guilds
import military_rank
import native_event_tools
import pve_stamina
import storage


class GuildPublicVipTests(test_foundation.FoundationFixture):
    def setUp(self):
        super().setUp()
        capacity = patch.object(guilds, 'config', return_value=({}, {1: {'nTeamCount': 1}}))
        capacity.start()
        self.addCleanup(capacity.stop)
        guild_war.initialize()
        with storage.connection(write=True) as db:
            db.execute('CREATE TABLE lobby_frames(ordinal INTEGER PRIMARY KEY,frame BLOB)')
            for ident in range(1, 5):
                self.saved(db, ident, char_id=ident, sex=1)
            for ident in (1, 2):
                row = guilds.guild(db, ident)
                row.update(coin=100, settings=0, recruit='')
                guilds.save(db, 'guilds', row)
                team = guilds.team(db, ident)
                team.update(glory=0, coin=100, merit=0)
                guilds.save(db, 'guild_teams', team)
            for ident in (1, 2, 3):
                member = guilds.member(db, ident)
                member.update(merit=0, all_merit=0)
                guilds.save(db, 'guild_members', member)
            self.saved(db, 1, char_vip_time=2_000_000_001, char_vippoint=54321,
                       char_super_vip_time=2_000_000_002, vip_level=6)
            self.saved(db, 2, char_vip_time=0, char_vippoint=17,
                       char_super_vip_time=0, vip_level=15)
            self.saved(db, 3, char_vip_time=123, char_vippoint=77,
                       char_super_vip_time=456, vip_level=6)

    def saved(self, db, ident, **values):
        state = guilds.state_for(db, ident)
        state.update(values)
        db.execute('UPDATE worlds SET state=? WHERE profile_id=?',
                   (json.dumps(state), ident))
        return state

    def assert_public(self, row, prefix, expected):
        self.assertEqual([row[prefix + key] for key in ('vip', 'vippoint', 'super_vip')], expected)

    def test_ranked_lists_use_each_leaders_saved_public_vip_facts(self):
        with storage.connection() as db:
            for ident, expected in ((1, [2_000_000_001, 54321, 2_000_000_002]),
                                    (2, [0, 17, 0])):
                self.assert_public(guild_protocol.list_row(db, guilds.guild(db, ident)),
                                   'guild_leader_', expected)
                self.assert_public(guild_protocol.team_row(db, guilds.team(db, ident)),
                                   'team_leader_', expected)

    def test_detail_and_member_views_preserve_owner_and_expired_timestamps(self):
        with storage.connection() as db:
            detail = guild_protocol.detail(db, guilds.guild(db, 1))['allTeams'][0]
            self.assertEqual([detail[k] for k in ('nTeamLeaderViptime',
                             'nTeamLeaderVippoint', 'nTeamLeaderSuperViptime')],
                             [2_000_000_001, 54321, 2_000_000_002])
            members = {row['char_oid']: row for row in guild_protocol.team_members(db, 1)}
            for ident in (1, 3):
                public = character_info._public(db, ident, guilds.state_for(db, ident))
                self.assertEqual([members[ident][key] for key in
                                  ('char_viptime', 'char_vippoints', 'char_superviptime')],
                                 [public[key] for key in
                                  ('char_vip_time', 'char_vippoint', 'char_super_vip_time')])

    def test_native_fallback_is_legacy_owner_only_and_explicit_zero_wins(self):
        with storage.connection(write=True) as db:
            frame = bytearray(8 + 72)
            struct.pack_into('<H', frame, 2, 1016)
            for offset, value in ((6, 6789), (46, 1234), (68, 9876)):
                struct.pack_into('<I', frame, 8 + offset, value)
            db.execute('INSERT INTO lobby_frames VALUES (0,?)', (bytes(frame),))
            state = guilds.state_for(db, 1)
            for key in ('char_vip_time', 'char_vippoint', 'char_super_vip_time'):
                state.pop(key)
            db.execute('UPDATE worlds SET state=? WHERE profile_id=1', (json.dumps(state),))
            self.assert_public(guild_protocol.list_row(db, guilds.guild(db, 1)),
                               'guild_leader_', [0, 0, 0])
            public = character_info._public(db, 1, state)
            self.assertEqual([public[k] for k in ('char_vip_time', 'char_vippoint',
                                                 'char_super_vip_time')], [0, 0, 0])
            with patch.object(storage, 'PROFILE_ID', 1):
                self.assert_public(guild_protocol.list_row(db, guilds.guild(db, 1)),
                                   'guild_leader_', [6789, 1234, 9876])
            # Stored zero is not replaced by a shared seed or the room VIP badge.
            self.assert_public(guild_protocol.list_row(db, guilds.guild(db, 2)),
                               'guild_leader_', [0, 17, 0])

    def native_body(self, db):
        body = bytearray(126)
        for offset, value in ((6, 6789), (46, 1234), (68, 9876)):
            struct.pack_into('<I', body, offset, value)
        body = bytes(body) + characters.pstr('Captured owner') + characters.pstr('captured-uuid') + b'native-tail'
        frame = struct.pack('<HHI', len(body) + 8, 1016, 0) + body
        db.execute('INSERT OR REPLACE INTO lobby_frames VALUES(0,?)', (frame,))
        return body

    def vip_values(self, body):
        return [struct.unpack_from('<I', body, offset)[0] for offset in (6, 46, 68)]

    def test_login_char_basic_uses_own_values_and_never_seed_vip_for_a_guest(self):
        with storage.connection(write=True) as db:
            body = self.native_body(db)
            states = {i: guilds.state_for(db, i) for i in (1, 2, 3, 4)}
        for ident, expected in ((1, [2_000_000_001, 54321, 2_000_000_002]),
                                (2, [0, 17, 0]), (3, [123, 77, 456]), (4, [0, 0, 0])):
            with storage.for_profile(ident):
                result = characters.login_payload(1016, body, states[ident])
            self.assertEqual(self.vip_values(result), expected)
            self.assertTrue(result.endswith(b'native-tail'))

    def test_progress_packet_and_vip_tool_gate_use_the_same_owner(self):
        with storage.connection(write=True) as db:
            self.native_body(db)
        with storage.connection() as db:
            guest = guilds.state_for(db, 4)
            entitled = guilds.state_for(db, 1)
            self.assertFalse(native_event_tools.vip_entitlement(db, guest, 5000)['ready'])
            self.assertTrue(native_event_tools.vip_entitlement(db, entitled, 5000)['ready'])
            # Other packet overlays are unrelated to VIP ownership in this seam.
            with patch.object(cosmetic_shop, 'snapshot', return_value={}), \
                 patch.object(cosmetic_shop, 'login_payload', side_effect=lambda mid,b,p:b), \
                 patch.object(military_rank, 'stars', return_value=0), \
                 patch.object(military_rank, 'login_payload', side_effect=lambda b,v:b), \
                 patch.object(pve_stamina, 'snapshot', return_value={}), \
                 patch.object(pve_stamina, 'login_payload', side_effect=lambda b,v:b):
                for state, expected in ((guest, [0, 0, 0]),
                                        (entitled, [2_000_000_001, 54321, 2_000_000_002])):
                    mid, result = character_progress.packet(db, state, dict(level=36, exp=1))
                    self.assertEqual(mid, 1016)
                    self.assertEqual(self.vip_values(result), expected)

    def test_team_without_a_leader_never_inherits_native_entitlements(self):
        with storage.connection(write=True) as db:
            team = guilds.team(db, 1)
            team['leader'] = 0
            guilds.save(db, 'guild_teams', team)
            self.assert_public(guild_protocol.team_row(db, team), 'team_leader_', [0, 0, 0])
            detail = guild_protocol.detail(db, guilds.guild(db, 1))['allTeams'][0]
            self.assertEqual([detail[k] for k in ('nTeamLeaderViptime',
                             'nTeamLeaderVippoint', 'nTeamLeaderSuperViptime')], [0, 0, 0])
