import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'server'))
from multiplayer_rooms import RoomHub, RoomError, validate_request


class RandomAccessTests(unittest.TestCase):
    def setUp(self):
        self.now = 100.0
        self.hub = RoomHub(clock=lambda: self.now)
        self.g = {i:self.hub.register(i, dict(name=f'P{i}', tank_id=10000001, tank_level=1))
                  for i in range(1, 13)}
        self.config = dict(map_id=19, mode=3, room_type=2, name='Test')
        self.seq = 0

    def create(self, who=1, **kw):
        return self.hub.create(who, self.g[who], self.config, **kw)

    def command(self, who, action, **values):
        self.seq += 1
        return self.hub.command(who, self.g[who], dict(v=1, request_id=f't{self.seq}', action=action, **values))

    def test_locked_room_rejects_missing_wrong_and_old_password(self):
        r = self.create(password='Room123')
        for pwd in ('', 'wrong'):
            reply = self.command(2, 'join', code=r['code'], password=pwd)
            self.assertFalse(reply['ok'])
            self.assertIsNone(reply['room'])
        self.assertEqual(self.hub.room_data(r['room_id'])['human_count'], 1)
        self.assertTrue(self.command(2, 'join', code=r['code'], password='Room123')['ok'])

    def test_public_data_contains_lock_flag_without_secret_material(self):
        r = self.create(password='Room123')
        self.assertTrue(r['locked'])
        public = json.dumps([self.hub.list_rooms(), self.hub.snapshot(2, self.g[2])])
        self.assertNotIn('Room123', public)
        self.assertNotIn('password_hash', public)
        self.assertNotIn('password_record', self.hub.room_data(r['room_id'])['config'])

    def test_only_owner_can_change_password_with_current_revision(self):
        r = self.create()
        self.hub.join(2, self.g[2], r['code'], camp=2)
        r = self.hub.room_for(1)
        self.assertFalse(self.command(2,'password',password='new',revision=r['revision'])['ok'])
        self.assertFalse(self.command(1,'password',password='new',revision=1)['ok'])
        changed = self.command(1,'password',password='new',revision=r['revision'])
        self.assertTrue(changed['ok']);self.assertTrue(changed['room']['locked'])
        r = changed['room']
        self.assertFalse(self.command(3,'join',code=r['code'],password='old')['ok'])
        self.assertTrue(self.command(3,'join',code=r['code'],password='new')['ok'])

    def test_throttles_wrong_attempts_without_mutating_room(self):
        r = self.create(password='abc')
        for _ in range(5):self.assertFalse(self.command(2,'join',code=r['code'],password='bad')['ok'])
        self.assertEqual(self.command(2,'join',code=r['code'],password='abc')['error']['code'], 'password_rate_limited')
        self.now += 31
        self.assertTrue(self.command(2,'join',code=r['code'],password='abc')['ok'])

    def test_invitation_still_requires_room_password(self):
        r = self.create(password='secret')
        self.command(1,'invite',account_id=2,camp=2)
        invitation = self.hub.snapshot(2,self.g[2])['invites'][0]
        self.assertTrue(invitation['locked'])
        self.assertFalse(self.command(2,'accept',invite_id=invitation['invite_id'])['ok'])
        self.assertTrue(self.command(2,'accept',invite_id=invitation['invite_id'],password='secret')['ok'])

    def test_random_teams_match_once_on_same_map_without_rank_or_bots(self):
        a,b = self.create(kind='random'),self.create(2,kind='random')
        self.assertTrue(self.command(1,'random_queue')['room']['matching'])
        result = self.command(2,'random_queue')
        self.assertTrue(result['ok']);r = result['room']
        self.assertEqual(r['kind'],'random_match');self.assertEqual(r['phase'],'selecting')
        self.assertFalse(r['ranked']);self.assertEqual(r['bot_count'],0)
        self.assertIn(r['map_id'],(1,4,17,18,19,20,21,34,35,36))
        self.assertEqual(self.hub.room_for(1)['room_id'],r['room_id'])
        self.assertEqual({s['camp'] for s in r['seats'] if s['kind']=='human'}, {1,2})
        self.assertEqual(self.hub.list_rooms(),[])
        self.assertFalse(self.command(2,'random_queue')['ok'])

    def test_cancel_disconnect_and_membership_change_remove_queue(self):
        a,b = self.create(kind='random'),self.create(2,kind='random')
        self.command(1,'random_queue');self.command(1,'random_cancel')
        self.command(2,'random_queue')
        self.assertTrue(self.hub.room_for(2)['matching'])
        self.hub.unregister(2,self.g[2])
        self.assertEqual(len(self.hub._random_queue),0)
        self.command(1,'random_queue')
        self.hub.unregister(1,self.g[1])
        self.assertEqual(len(self.hub._random_queue),0)

    def test_team_size_readiness_and_owner_are_enforced(self):
        a,b = self.create(kind='random'),self.create(2,kind='random')
        self.hub.join(3,self.g[3],a['code'])
        self.assertFalse(self.command(3,'random_queue')['ok'])
        self.assertFalse(self.command(1,'random_queue')['ok'])
        self.command(3,'ready',ready=True)
        self.assertTrue(self.command(1,'random_queue')['ok'])
        self.command(2,'random_queue')
        self.assertEqual(self.hub.room_for(1)['kind'],'random')
        self.assertTrue(self.hub.room_for(1)['matching'])
        self.assertFalse(self.command(3,'ready',ready=False)['ok'])

    def test_five_per_team_and_no_manual_camp_bot_or_start(self):
        a = self.create(kind='random')
        for who in range(2,6):self.hub.join(who,self.g[who],a['code'])
        with self.assertRaises(RoomError):self.hub.join(6,self.g[6],a['code'])
        with self.assertRaises(RoomError):self.hub.begin_selection(1,self.g[1])
        r=self.hub.room_for(1)
        self.assertFalse(self.command(1,'team',camp=2,revision=r['revision'])['ok'])
        self.assertFalse(self.command(1,'add_bot',camp=1,level=1,revision=r['revision'])['ok'])

    def test_full_parties_join_same_shared_selection(self):
        a,b=self.create(kind='random'),self.create(6,kind='random')
        for who in range(2,6):self.hub.join(who,self.g[who],a['code']);self.command(who,'ready',ready=True)
        for who in range(7,11):self.hub.join(who,self.g[who],b['code']);self.command(who,'ready',ready=True)
        # A join resets peers' readiness, so ready every member after the roster is complete.
        for who in [2,3,4,5,7,8,9,10]:self.command(who,'ready',ready=True)
        self.command(1,'random_queue');r=self.command(6,'random_queue')['room']
        self.assertEqual(r['human_count'],10);self.assertEqual(r['phase'],'selecting')
        self.assertEqual(len({self.hub.room_for(i)['room_id'] for i in range(1,11)}),1)

    def test_password_validation_rejects_bad_wire_types(self):
        for value in (123,True,'a b','x'*17):
            with self.assertRaises(ValueError):validate_request(dict(v=1,request_id='bad',action='join',code='123456',password=value))

    def test_native_join_and_quick_join_cannot_bypass_lock(self):
        import struct
        from types import SimpleNamespace
        from multiplayer_gate import MultiplayerGate
        r=self.create(password='12345')
        gate=object.__new__(MultiplayerGate)
        gate.hub=self.hub;gate.profile=2;gate.generation=self.g[2];gate.state={'room':None}
        gate._refresh_profile=lambda **kw:None
        gate.poll=lambda **kw:None
        errors=[];gate._tip=lambda mid,error:errors.append(str(error))
        created=[];gate._create=lambda:created.append(True) or True
        payload=lambda number,password:struct.pack('<IBBIII',number,2,3,19,password,0)
        gate.handle(601,payload(r['room_id'],0))
        self.assertIsNone(self.hub.room_for(2));self.assertTrue(errors)
        gate.handle(601,payload(0,0))
        self.assertEqual(created,[True]);self.assertIsNone(self.hub.room_for(2))
        gate.handle(601,payload(r['room_id'],12345))
        self.assertEqual(self.hub.room_for(2)['room_id'],r['room_id'])

    def test_waiting_roster_change_cancels_random_search(self):
        r=self.create(kind='random')
        self.hub.join(2,self.g[2],r['code']);self.command(2,'ready',ready=True)
        self.command(1,'random_queue')
        self.hub.leave(2,self.g[2])
        self.assertFalse(self.hub.room_for(1)['matching']);self.assertEqual(len(self.hub._random_queue),0)

    def test_random_does_not_consume_rank_queue(self):
        self.create(kind='random');self.command(1,'random_queue')
        self.hub.enqueue_rank(2,self.g[2]);self.hub.enqueue_rank(3,self.g[3])
        self.assertEqual(len(self.hub.claim_rank_groups()),1)
        self.assertTrue(self.hub.room_for(1)['matching'])

    def test_host_departure_transfers_owner_and_resets_ready(self):
        r = self.create()                                   # peer 1 owner, joined=100
        self.now += 10; self.hub.join(2, self.g[2], r['code'], camp=2)  # joined=110
        self.now += 10; self.hub.join(3, self.g[3], r['code'], camp=1)  # joined=120
        for who in (2, 3):
            self.assertTrue(self.command(who, 'ready', ready=True)['ok'])
        left = self.hub.detach(1, self.g[1], reason='left')
        self.assertIsNotNone(left)
        self.assertEqual(left['owner_id'], 2)               # earliest-joined survivor
        self.assertEqual(left['human_count'], 2)
        seats = {s['account_id']: s for s in left['seats'] if s['kind'] == 'human'}
        self.assertTrue(seats[2]['ready'])                  # new owner stays ready
        self.assertFalse(seats[3]['ready'])                 # other survivor reset
        room = self.hub.room_for(2)
        self.assertTrue(self.command(2, 'password', password='newhost', revision=room['revision'])['ok'])

    def test_last_member_departure_deletes_room(self):
        r = self.create()
        self.assertIsNone(self.hub.detach(1, self.g[1], reason='left'))
        self.assertEqual(self.hub.list_rooms(), [])


if __name__=='__main__':unittest.main()
