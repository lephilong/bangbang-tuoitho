import json
from contextlib import closing
import os
from pathlib import Path
import sqlite3
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'server'))
import auth_store
import guilds
import multiplayer_rooms
import social_quests
import storage


class FoundationFixture(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.path = Path(self.directory.name) / 'test.sqlite3'
        self.environment = patch.dict(os.environ, BB_DATABASE=str(self.path))
        self.environment.start()
        with closing(sqlite3.connect(self.path)) as db:
            db.executescript('''PRAGMA user_version=1;
                CREATE TABLE users(username TEXT PRIMARY KEY,salt TEXT,pw TEXT,created INTEGER);
                CREATE TABLE sessions(token TEXT PRIMARY KEY,username TEXT,cookie TEXT,exp REAL);
                CREATE TABLE worlds(profile_id INTEGER PRIMARY KEY,state TEXT);
                CREATE TABLE characters(profile_id INTEGER PRIMARY KEY,username TEXT);
                CREATE TABLE settings(name TEXT PRIMARY KEY,value TEXT);''')
            for ident in range(1, 5):
                db.execute('INSERT INTO worlds VALUES (?,?)',
                           (ident, json.dumps(dict(level=36, char_uuid=str(ident), name=f'P{ident}'))))
                db.execute('INSERT INTO characters VALUES (?,?)', (ident, f'user{ident}'))
            db.commit()
        guilds.initialize()
        with storage.connection(write=True) as db:
            for ident in (1, 2):
                data = dict(leader=ident, vice=0, level=1, min_level=1, min_ladder=1000)
                db.execute('INSERT INTO guilds VALUES (?,?,?)', (ident, f'Guild{ident}', json.dumps(data)))
                db.execute('INSERT INTO guild_teams VALUES (?,?,?,?)',
                           (ident, ident, f'Team{ident}', json.dumps(dict(level=1, leader=ident))))
            for ident, guild in ((1, 1), (2, 2), (3, 1)):
                db.execute('INSERT INTO guild_members VALUES (?,?,?,?)', (ident, guild, guild, '{}'))
        self.hub = multiplayer_rooms.RoomHub()
        self.generations = {i: self.hub.register(i, dict(name=f'P{i}', level=36)) for i in range(1, 5)}
        room = self.hub.create(1, self.generations[1], dict(map_id=7, mode=3, camp=1))
        self.room_id = room['room_id']
        self.hub.join(2, self.generations[2], room['code'], camp=2)
        self.hub.join(3, self.generations[3], room['code'], camp=1)
        self.hub_patch = patch.object(multiplayer_rooms, 'HUB', self.hub)
        self.hub_patch.start()
        social_quests._chat_channels.clear()

    def tearDown(self):
        self.hub_patch.stop()
        self.environment.stop()
        self.directory.cleanup()

    def read_chat(self, profile, channel, room=None):
        return social_quests.get_chat(channel, room, profile_id=profile)


class FoundationTests(FoundationFixture):

    def test_guild_messages_do_not_reach_world_or_other_guild(self):
        social_quests.post_chat(1, 'P1', 'guild', 'private')
        self.assertEqual(self.read_chat(2, 'world')['messages'], [])
        self.assertEqual(self.read_chat(2, 'guild')['messages'], [])
        self.assertEqual(len(self.read_chat(3, 'guild')['messages']), 1)

    def test_team_messages_do_not_reach_opponent(self):
        social_quests.post_chat(1, 'P1', 'team', 'tactics', self.room_id)
        self.assertEqual(self.read_chat(2, 'team', self.room_id)['messages'], [])
        self.assertEqual(len(self.read_chat(3, 'team', self.room_id)['messages']), 1)
        self.assertEqual(self.read_chat(3, 'room', self.room_id)['messages'], [])

    def test_outsider_cannot_read_or_write_room_chat(self):
        with self.assertRaises(ValueError):
            self.read_chat(4, 'room', self.room_id)
        with self.assertRaises(ValueError):
            social_quests.post_chat(4, 'P4', 'room', 'intruder', self.room_id)

    def test_login_unknown_account_does_not_register(self):
        result = auth_store.Store().login('unknown-user', 'test-password')
        self.assertFalse(result['success'])
        with storage.connection() as db:
            self.assertEqual(db.execute('SELECT count(*) FROM users').fetchone()[0], 0)

    def test_existing_login_and_explicit_registration(self):
        store = auth_store.Store()
        self.assertTrue(store.register('registered', 'test-password', 'test-password')['success'])
        self.assertFalse(store.login('registered', 'wrong-password')['success'])
        self.assertTrue(store.login('registered', 'test-password')['success'])

    def test_guild_admits_player_meeting_current_rank(self):
        with storage.connection(write=True) as db:
            guilds.join(db, guilds.guild(db, 1), 4, 1, 100)
            self.assertEqual(guilds.member(db, 4)['guild'], 1)


if __name__ == '__main__':
    unittest.main()


class NativePveRoomTypeTests(unittest.TestCase):
    def test_unavailable_native_team_and_double_rooms_cannot_fall_back_to_solo_or_pk(self):
        from pve_catalog import native_pve_room_error, solo_room
        for room_type in (3, 8):
            for joining in (False, True):
                self.assertIn('nhiều người', native_pve_room_error(room_type, joining=joining))
        for room_type in (1, 2):
            self.assertIsNone(native_pve_room_error(room_type, joining=True))
        room_type = solo_room(201)['room_type']
        self.assertEqual(room_type, 4)
        self.assertIsNone(native_pve_room_error(room_type))
        self.assertIn('PvE đơn', native_pve_room_error(room_type, joining=True))
