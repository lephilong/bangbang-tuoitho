from test_foundation import FoundationFixture
import social_quests
import storage

class PrivateChatTests(FoundationFixture):
    def send(self, sender, recipient, text='Tin riêng'):
        return social_quests.post_chat(sender, f'P{sender}', 'private', text, recipient_id=recipient)

    def read(self, who, recipient=None, since=0):
        return social_quests.get_chat('private', since=since, profile_id=who, recipient_id=recipient)

    def test_only_the_two_participants_receive_the_message(self):
        message = self.send(1, 2)
        self.assertEqual(self.read(1)['messages'], [message])
        self.assertEqual(self.read(2)['messages'], [message])
        self.assertEqual(self.read(3)['messages'], [])
        self.assertEqual(self.read(3, 2)['messages'], [])
        self.assertEqual(social_quests.get_chat('world', profile_id=1)['messages'], [])
        self.assertEqual(social_quests.get_chat('guild', profile_id=1)['messages'], [])

    def test_replies_share_the_same_pair_without_exposing_other_conversations(self):
        a = self.send(1, 2);b = self.send(2, 1);c = self.send(1, 3)
        self.assertEqual(self.read(1, 2)['messages'], [a, b])
        self.assertEqual(self.read(2, 1)['messages'], [a, b])
        self.assertEqual(self.read(1)['messages'], [a, b, c])
        self.assertEqual(self.read(1, 3)['messages'], [c])
        self.assertEqual(self.read(2)['selfId'], 2)

    def test_unknown_self_boolean_and_oversized_recipients_do_not_create_threads(self):
        for recipient in (None, 0, -1, 1, True, '2', 999, 2**70):
            with self.subTest(recipient=recipient), self.assertRaises(ValueError):self.send(1, recipient)
        self.assertEqual(social_quests._chat_channels, {})

    def test_deleted_recipients_are_not_available(self):
        with storage.connection(write=True) as db:
            db.execute('CREATE TABLE admin_account_deleted_v1(username TEXT,deleted INTEGER)')
            db.execute("INSERT INTO admin_account_deleted_v1 VALUES('user2',1)")
        with self.assertRaises(ValueError):self.send(1, 2)
        with self.assertRaises(ValueError):self.read(1, 2)

    def test_cursor_and_bounded_inbox_are_independent_of_world_chat(self):
        first = self.send(1, 2)
        social_quests.post_chat(3, 'P3', 'world', 'Công khai')
        last = self.send(2, 1)
        self.assertEqual(self.read(1, since=first['id'])['messages'], [last])
        for i in range(120):self.send(1, 2, str(i))
        self.assertEqual(len(self.read(2)['messages']), 50)
        self.assertEqual(len(social_quests._chat_channels['private-inbox:2']), 100)

    def test_sender_recipient_and_sanitized_text_come_from_server_validated_values(self):
        message = self.send(1, 2, '  Xin\n chào  '+('x'*240))
        self.assertEqual(message['senderId'], 1);self.assertEqual(message['recipientId'], 2)
        self.assertEqual(message['recipient'], 'P2');self.assertEqual(len(message['text']), 200)
        self.assertNotIn('\n', message['text'])
