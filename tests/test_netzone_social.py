import json
from test_foundation import FoundationFixture
import netzone_events
import netzone_social as relations
import social_quests
import storage


class RelationTests(FoundationFixture):
    def setUp(self):
        super().setUp();social_quests.initialize();netzone_events.initialize();self.sequence=0
    def act(self,action,target=2,user='user1',op=None):
        self.sequence+=1
        return relations.perform(user,dict(action='relation_'+action,targetId=target,operationId=op or 'relation-'+str(self.sequence)))

    def test_online_filter_uses_only_own_guild_and_excludes_blocks_in_both_directions(self):
        self.assertEqual(relations.status('user1')['guildMemberIds'],[3])
        self.assertEqual(relations.status('user2')['guildMemberIds'],[])
        self.act('block',target=1,user='user3')
        for user in ('user1','user3'):
            self.assertEqual(relations.status(user)['guildMemberIds'],[])
        self.act('unblock',target=1,user='user3')
        self.assertEqual(relations.status('user3')['guildMemberIds'],[1])
        with storage.connection(write=True) as db:
            db.execute('DELETE FROM guild_members WHERE profile=3')
        self.assertEqual(relations.status('user1')['guildMemberIds'],[])

    def test_friend_retry_is_scoped_and_remove_does_not_touch_other_owner(self):
        first=self.act('add_friend',op='relation-retry')
        self.assertEqual(first['receipt'],self.act('add_friend',op='relation-retry')['receipt'])
        self.act('add_friend',user='user3',op='relation-retry')
        self.act('remove_friend')
        self.assertEqual(relations.status('user1')['friends'],[])
        self.assertEqual([r['id'] for r in relations.status('user3')['friends']],[2])

    def test_block_removes_friend_hides_existing_messages_and_prevents_mutual_private_send(self):
        self.act('add_friend');social_quests.post_chat(2,'P2','private','old',recipient_id=1)
        social_quests.post_chat(2,'P2','world','world-old')
        self.act('block')
        self.assertEqual(relations.status('user1')['friends'],[])
        self.assertEqual([r['id'] for r in relations.status('user1')['blocked']],[2])
        self.assertEqual(social_quests.get_chat('private',profile_id=1)['messages'],[])
        self.assertEqual(social_quests.get_chat('world',profile_id=1)['messages'],[])
        for a,b in [(1,2),(2,1)]:
            with self.assertRaises(ValueError):social_quests.post_chat(a,'P','private','blocked',recipient_id=b)
        with self.assertRaises(ValueError):self.act('add_friend')
        self.act('unblock');self.act('add_friend')
        self.assertTrue(social_quests.post_chat(2,'P2','private','new',recipient_id=1))

    def test_self_invalid_target_and_operation_conflict_leave_lists_unchanged(self):
        for target in (True,1,9999):
            with self.assertRaises(ValueError):self.act('block',target)
        self.act('add_friend',op='relation-conflict')
        with self.assertRaises(ValueError):self.act('block',op='relation-conflict')
        self.assertEqual(relations.status('user1')['blocked'],[])

    def test_search_finds_old_player_after_more_than_hundred_accounts(self):
        with storage.connection(write=True) as db:
            for ident in range(10,135):
                db.execute('INSERT INTO characters VALUES(?,?)',(ident,'new-'+str(ident)))
                db.execute('INSERT INTO worlds VALUES(?,?)',(ident,json.dumps(dict(name='New'+str(ident),level=1))))
        self.assertEqual([r['id'] for r in social_quests.search_players('user1','P2')['players']],[2])
