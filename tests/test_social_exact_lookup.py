"""Exact-name adapter for the native Friends input; never choose an ambiguous peer."""
import json
from types import SimpleNamespace
from unittest.mock import patch

from test_foundation import FoundationFixture
import netzone_events
import netzone_social
import social_quests
import storage


class ExactFriendLookupTests(FoundationFixture):
    def setUp(self):
        super().setUp()
        social_quests.initialize()
        netzone_events.initialize()

    def rename(self, ident, name):
        with storage.connection(write=True) as db:
            state = json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?', (ident,)).fetchone()[0])
            state['name'] = name
            db.execute('UPDATE worlds SET state=? WHERE profile_id=?', (json.dumps(state), ident))

    def search(self, name):
        return social_quests.search_players('user1', name, exact=True)

    def test_exact_name_is_not_lost_behind_twenty_five_newer_substring_matches(self):
        self.rename(2, 'Người Bạn')
        with storage.connection(write=True) as db:
            for ident in range(10, 45):
                db.execute('INSERT INTO characters VALUES (?,?)', (ident, 'new-' + str(ident)))
                db.execute('INSERT INTO worlds VALUES (?,?)', (ident, json.dumps(dict(name=f'Người Bạn {ident}'))))
        self.assertNotIn(2, [r['id'] for r in social_quests.search_players('user1', 'Người Bạn')['players']])
        result = self.search('  người BẠN  ')
        self.assertEqual(result['profileId'], 1)
        self.assertEqual([r['id'] for r in result['players']], [2])

    def test_exact_lookup_never_treats_username_id_or_partial_display_name_as_name(self):
        self.rename(2, 'Tên Nhân Vật')
        for value in ('user2', '2', 'Tên Nhân', '', ' '):
            self.assertEqual(self.search(value)['players'], [], value)
        self.assertEqual([r['id'] for r in social_quests.search_players('user1', 'user2')['players']], [2])
        self.assertEqual(self.search('x' * 33)['players'], [])

    def test_ambiguous_names_remain_ambiguous_instead_of_selecting_newest_account(self):
        self.rename(2, 'Trùng Tên')
        self.rename(3, 'trùng tên')
        self.assertEqual({r['id'] for r in self.search('Trùng Tên')['players']}, {2, 3})
        self.assertEqual(netzone_social.status('user1')['friends'], [])

    def test_own_block_state_is_exposed_without_creating_or_changing_relations(self):
        netzone_social.perform('user1', dict(action='relation_block', targetId=2, operationId='exact-lookup-block'))
        before = netzone_social.status('user1')
        self.assertTrue(self.search('P2')['players'][0]['blocked'])
        self.assertFalse(self.search('P3')['players'][0]['blocked'])
        self.assertEqual(netzone_social.status('user1'), before)
        self.assertEqual(self.search('P1')['players'], [])

    def test_http_exact_flag_is_opt_in_and_authentication_is_preserved(self):
        import app
        for suffix, exact in (('&exact=1', True), ('', False), ('&exact=0', False)):
            replies = []
            handler = SimpleNamespace(path='/api/friends/search?q=P2' + suffix,
                                      _cookie=lambda: 'qa-cookie', _json=lambda *args: replies.append(args))
            with patch.object(app.STORE, 'session_from_cookie', return_value={'username': 'user1'}), \
                    patch.object(social_quests, 'search_players', return_value={'success': True}) as lookup:
                app.Handler.do_GET(handler)
            lookup.assert_called_once_with('user1', 'P2', exact=exact)
            self.assertEqual(replies, [(200, {'success': True})])
        replies = []
        handler = SimpleNamespace(path='/api/friends/search?q=P2&exact=1', _cookie=lambda: None,
                                  _json=lambda *args: replies.append(args))
        with patch.object(app.STORE, 'session_from_cookie', return_value=None), \
                patch.object(social_quests, 'search_players') as lookup:
            app.Handler.do_GET(handler)
        lookup.assert_not_called()
        self.assertEqual(replies[0][0], 401)
