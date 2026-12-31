"""Authenticated directory is public metadata; joining remains authoritative."""
import json
import unittest

import multiplayer_rooms as rooms
import team_pve


class RoomDirectoryTests(unittest.TestCase):
    def setUp(self):
        self.codes = iter(range(400001, 401000))
        self.hub = rooms.RoomHub(code_factory=lambda: next(self.codes))
        self.peers = {p: self.hub.register(p, {'name': f'P{p}', 'level': 36},
                      private={'secret': f'private-{p}'}) for p in range(1, 9)}
        self.sequence = 0

    def command(self, who=8, action='directory', **fields):
        self.sequence += 1
        return self.hub.command(who, self.peers[who], dict(
            v=1, request_id=f'qa-{self.sequence}', action=action, **fields))

    def create(self, who, *, kind='team_pve', password=''):
        return self.hub.create(who, self.peers[who], team_pve.room(), kind=kind, password=password)

    def test_lists_real_team_rooms_only_with_bounded_public_fields(self):
        room = self.create(1, password='locked123')
        free = dict(map_id=7, room_type=2, mode=2)
        self.hub.create(2, self.peers[2], free)
        reply = self.command(kind='team_pve', offset=0, limit=8)
        self.assertTrue(reply['ok'])
        directory = reply['directory']
        self.assertEqual((directory['kind'], directory['total'], directory['offset'], directory['limit']),
                         ('team_pve', 1, 0, 8))
        row, = directory['rows']
        self.assertEqual(row['code'], room['code'])
        self.assertEqual((row['human_count'], row['capacity'], row['locked'], row['room_type']), (1, 2, True, 3))
        self.assertEqual(set(row), {'room_id', 'code', 'kind', 'name', 'map_id', 'room_type',
                                   'mode', 'human_count', 'capacity', 'locked', 'revision', 'joinable'})
        encoded = json.dumps(directory)
        for forbidden in ['locked123', 'private-', 'access', 'seats', 'owner_id', 'salt', 'digest']:
            self.assertNotIn(forbidden, encoded)

    def test_full_rooms_update_and_join_revalidates_instead_of_trusting_a_row(self):
        room = self.create(1)
        self.assertTrue(self.command(kind='team_pve', offset=0, limit=8)['directory']['rows'][0]['joinable'])
        self.hub.join(2, self.peers[2], room['code'])
        row = self.command(kind='team_pve', offset=0, limit=8)['directory']['rows'][0]
        self.assertEqual(row['human_count'], 2)
        self.assertFalse(row['joinable'])
        denied = self.command(who=3, action='join', code=room['code'], kind='team_pve')
        self.assertFalse(denied['ok'])
        self.assertIsNone(denied['room'])

    def test_join_kind_is_authoritative_and_password_guard_stays_enabled(self):
        free = self.hub.create(1, self.peers[1], dict(map_id=7, room_type=2, mode=2))
        denied = self.command(who=2, action='join', code=free['code'], kind='team_pve')
        self.assertFalse(denied['ok'])
        self.assertEqual(denied['error']['code'], 'invalid_kind')
        self.assertIsNone(denied['room'])
        locked = self.create(3, password='secret123')
        wrong = self.command(who=2, action='join', code=locked['code'], kind='team_pve', password='wrong')
        self.assertFalse(wrong['ok'])
        self.assertTrue(self.command(who=2, action='join', code=locked['code'], kind='team_pve', password='secret123')['ok'])

    def test_pagination_and_repeat_query_reflect_current_membership(self):
        first, second = self.create(1), self.create(2)
        query = dict(v=1, request_id='same-read', action='directory', kind='team_pve', offset=1, limit=1)
        reply = self.hub.command(8, self.peers[8], query)['directory']
        self.assertEqual((reply['total'], [r['code'] for r in reply['rows']]), (2, [second['code']]))
        self.hub.leave(1, self.peers[1])
        reply = self.hub.command(8, self.peers[8], query)['directory']
        self.assertEqual((reply['total'], reply['rows']), (1, []))
        self.assertNotEqual(first['code'], second['code'])

    def test_disconnected_owner_and_started_room_are_not_advertised(self):
        first, second = self.create(1), self.create(2)
        self.hub.unregister(1, self.peers[1])
        self.hub.join(3, self.peers[3], second['code'])
        self.command(who=3, action='ready', ready=True)
        self.command(who=2, action='team_pve_start')
        self.assertEqual(self.command(kind='team_pve', offset=0, limit=8)['directory']['rows'], [])

    def test_directory_requires_session_and_strict_bounds(self):
        with self.assertRaises(rooms.RoomError):
            self.hub.command(8, 'stale-generation', dict(v=1, request_id='stale', action='directory', kind='team_pve', offset=0, limit=8))
        for fields in [dict(kind='ranked'), dict(offset=-1), dict(offset=True), dict(limit=0),
                       dict(limit=51), dict(limit=True), dict(password='leak')]:
            with self.subTest(fields=fields), self.assertRaises(ValueError):
                rooms.validate_request(dict(v=1, request_id='bad', action='directory', kind='team_pve', offset=0, limit=8) | fields)


if __name__ == '__main__':
    unittest.main()
