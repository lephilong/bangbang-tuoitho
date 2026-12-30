"""Rank rows expose current public VIP facts without changing earned standings."""
import json
import struct
from unittest.mock import patch

import test_foundation
import guilds
import ranked_matches
import storage


class RankPublicVipTests(test_foundation.FoundationFixture):
    def setUp(self):
        super().setUp()
        with storage.connection(write=True) as db:
            self.season = ranked_matches.maintain(db, ranked_matches.ANCHOR + 1)
            for ident in range(1, 5):
                state = guilds.state_for(db, ident)
                state.update(char_id=ident, tank_id=10000056, tank_level=5,
                             char_vip_time=0, char_vippoint=0, char_super_vip_time=0)
                if ident == 1:
                    state.update(char_vip_time=2_000_000_001, char_vippoint=54321,
                                 char_super_vip_time=2_000_000_002)
                if ident == 2:
                    state.update(char_vip_time=123, char_vippoint=77, char_super_vip_time=456)
                db.execute('UPDATE worlds SET state=? WHERE profile_id=?', (json.dumps(state), ident))

    def entry(self, db, ident, rating=1000, *, bot=False, owner=None, vip=None):
        data = dict(char_oid=ident, char_uuid=str(ident), char_name=f'P{ident}',
                    char_level=36, char_maintank=10000056, char_maintank_l=5)
        if vip:
            data.update(zip(('char_vip_time', 'char_vippoint', 'char_super_vip_time'), vip))
        db.execute('INSERT INTO rank_entries '
                   '(season_id,entry_key,profile_id,owner_id,is_bot,object_id,rating,updated_ms,data) '
                   'VALUES(?,?,?,?,?,?,?,?,?)',
                   (self.season, f'bot:{owner}:{ident}' if bot else f'player:{ident}',
                    ident, owner if owner is not None else ident, int(bot), ident if bot else 0,
                    rating, 1, json.dumps(data)))

    def values(self, row):
        return [row.get(k) for k in ('char_vip_time', 'char_vippoint', 'char_super_vip_time')]

    def test_current_owner_values_refresh_without_writing_or_changing_rank(self):
        with storage.connection(write=True) as db:
            self.entry(db, 1, 1500)
            self.entry(db, 2, 1400)
        with storage.connection() as db:
            before = db.total_changes
            rows = ranked_matches.rank_list(db, self.season, owner=2)
            self.assertEqual([(r['char_oid'], r['char_rank'], r['char_point']) for r in rows],
                             [(1, 1, 1500), (2, 2, 1400)])
            self.assertEqual(self.values(rows[0]), [2_000_000_001, 54321, 2_000_000_002])
            self.assertEqual(self.values(rows[1]), [123, 77, 456])
            self.assertEqual(db.total_changes, before)
        with storage.connection(write=True) as db:
            state = guilds.state_for(db, 1)
            state.update(char_vip_time=0, char_vippoint=9, char_super_vip_time=0)
            db.execute('UPDATE worlds SET state=? WHERE profile_id=1', (json.dumps(state),))
        with storage.connection() as db:
            self.assertEqual(self.values(ranked_matches.rank_list(db, self.season)[0]), [0, 9, 0])

    def test_private_bots_never_inherit_the_viewing_humans_vip(self):
        with storage.connection(write=True) as db:
            self.entry(db, 1, 1500)
            self.entry(db, 500, 1400, bot=True, owner=1, vip=[2_000_000_001, 54321, 2_000_000_002])
        with storage.connection() as db:
            rows = ranked_matches.rank_list(db, self.season, owner=1)
            self.assertEqual(self.values(rows[1]), [0, 0, 0])
            self.assertTrue(rows[1]['is_bot'])
            self.assertEqual([r['char_oid'] for r in ranked_matches.rank_list(db, self.season, owner=2)], [1])

    def test_missing_or_removed_owner_cannot_reuse_cached_vip(self):
        with storage.connection(write=True) as db:
            self.entry(db, 3, 1400, vip=[2_000_000_001, 54321, 2_000_000_002])
            self.entry(db, 4, 1300, vip=[2_000_000_001, 54321, 2_000_000_002])
            state = guilds.state_for(db, 3)
            for key in ('char_vip_time', 'char_vippoint', 'char_super_vip_time'):
                state.pop(key)
            state['vip_level'] = 15
            db.execute('UPDATE worlds SET state=? WHERE profile_id=3', (json.dumps(state),))
            db.execute('DELETE FROM worlds WHERE profile_id=4')
        with storage.connection() as db:
            self.assertEqual([self.values(row) for row in ranked_matches.rank_list(db, self.season, owner=1)],
                             [[0, 0, 0], [0, 0, 0]])

    def test_legacy_fallback_uses_row_owner_not_viewer(self):
        with storage.connection(write=True) as db:
            self.entry(db, 1, 1500)
            self.entry(db, 3, 1400)
            state = guilds.state_for(db, 3)
            for key in ('char_vip_time', 'char_vippoint', 'char_super_vip_time'):
                state.pop(key)
            db.execute('UPDATE worlds SET state=? WHERE profile_id=3', (json.dumps(state),))
            db.execute('CREATE TABLE lobby_frames(ordinal INTEGER PRIMARY KEY,frame BLOB)')
            frame = bytearray(80)
            struct.pack_into('<H', frame, 2, 1016)
            for offset, value in ((6, 6789), (46, 1234), (68, 9876)):
                struct.pack_into('<I', frame, 8 + offset, value)
            db.execute('INSERT INTO lobby_frames VALUES(0,?)', (bytes(frame),))
            with patch.object(storage, 'PROFILE_ID', 3):
                rows = ranked_matches.rank_list(db, self.season, owner=1)
                self.assertEqual(self.values(rows[0]), [2_000_000_001, 54321, 2_000_000_002])
                self.assertEqual(self.values(rows[1]), [6789, 1234, 9876])
