import sys
from pathlib import Path
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
from multiplayer_rooms import RoomHub,RoomError,validate_request
from multiplayer_gate import MultiplayerGate
from types import SimpleNamespace
from multiplayer_battle import BattleService


class RematchTests(unittest.TestCase):
    def setUp(self):
        self.now=100.;self.sequence=0;self.hub=RoomHub(clock=lambda:self.now)
        self.g={i:self.hub.register(i,dict(name='P'+str(i),tank_id=10000001,tank_level=1)) for i in (1,2)}
        self.room=self.hub.create(1,self.g[1],dict(map_id=7,mode=3,camp=1),password='private')
        self.hub.join(2,self.g[2],self.room['code'],camp=2,password='private')
        self.ready(2);self.hub.begin_selection(1,self.g[1],seconds=1);self.now+=2
        self.hub.start_battle(self.room['room_id'])
    def ready(self,profile):
        self.sequence+=1
        reply=self.hub.command(profile,self.g[profile],dict(v=1,request_id='ready-test-'+str(self.sequence),action='ready',ready=True))
        if not reply['ok']:raise RoomError(reply['error']['code'],reply['error']['message'])
        return reply
    def test_return_keeps_code_password_teams_and_waits_for_result_peers(self):
        room=self.hub.return_result(1,self.g[1]);self.assertEqual(room['phase'],'waiting')
        self.assertEqual((room['room_id'],room['code'],room['locked']),(self.room['room_id'],self.room['code'],True))
        self.assertEqual([s['camp'] for s in room['seats'] if s['kind']=='human'],[1,2])
        pending=next(s for s in room['seats'] if s['account_id']==2);self.assertTrue(pending['result_pending'])
        with self.assertRaises(RoomError):self.ready(2)
        with self.assertRaises(RoomError):self.hub.begin_selection(1,self.g[1])
        self.hub.return_result(2,self.g[2]);self.ready(2)
        self.assertEqual(self.hub.begin_selection(1,self.g[1])['phase'],'selecting')
    def test_repeated_return_does_not_clear_readiness_or_advance_revision(self):
        self.hub.return_result(1,self.g[1]);self.hub.return_result(2,self.g[2]);self.ready(2)
        before=self.hub.room_for(1,self.g[1]);after=self.hub.return_result(1,self.g[1])
        self.assertEqual(before['revision'],after['revision']);self.assertTrue(next(s for s in after['seats'] if s['account_id']==2)['ready'])
        self.hub.end_battle(self.room['room_id']);self.assertEqual(after['revision'],self.hub.room_for(1,self.g[1])['revision'])
    def test_peer_can_return_first_but_owner_pending_still_blocks_start(self):
        self.hub.return_result(2,self.g[2]);self.ready(2)
        with self.assertRaises(RoomError):self.hub.begin_selection(1,self.g[1])
        self.hub.return_result(1,self.g[1]);self.assertEqual(self.hub.begin_selection(1,self.g[1])['phase'],'selecting')
    def test_request_requires_completed_scene_id_and_exact_fields(self):
        base=dict(v=1,request_id='close-result',action='result_close',scene_uuid='1'*32)
        for fields in [dict(),dict(scene_id=True),dict(scene_id=0),dict(scene_id=1,rewards=[]),dict(scene_id=-1)]:
            with self.assertRaises(ValueError):validate_request(dict(base,**fields))
        self.assertEqual(validate_request(dict(base,scene_id=123))['scene_id'],123)


class ResultGuardTests(unittest.TestCase):
    def gate(self,status=None):
        calls=[];gate=object.__new__(MultiplayerGate);gate.profile=1;gate.started_room=123456 if status else None
        gate.state={'last_result_close':dict(scene_id=77,room_id=123456,match_uuid='1'*32)}
        gate.battles=SimpleNamespace(status=lambda profile:status,leave=lambda *args,**kw:calls.append(('leave',args,kw)))
        gate._send=lambda packets:calls.append(('packets',packets));gate._send_room=lambda room:calls.append(('room',room['room_id']))
        return gate,calls
    def test_unfinished_or_stale_scene_cannot_close_or_leave(self):
        for status,scene in [(dict(scene_id=77,finished=False),77),(dict(scene_id=88,finished=True),77),(dict(scene_id=77,finished=True,match_uuid='2'*32),77)]:
            gate,calls=self.gate(status)
            with self.assertRaises(ValueError):gate._close_result(scene,'1'*32)
            self.assertEqual(calls,[])
    def test_exact_retry_resends_waiting_room_without_resetting_or_touching_new_selection(self):
        gate,calls=self.gate();room=dict(room_id=123456,phase='waiting',ready=True);gate._room=lambda:room
        gate._close_result(77,'1'*32);self.assertEqual(calls,[('packets',[(1017,b'')]),('room',123456)]);self.assertTrue(room['ready'])
        calls.clear();room['phase']='selecting'
        with self.assertRaises(ValueError):gate._close_result(77,'1'*32)
        self.assertEqual(calls,[])
    def test_retiring_kicked_result_peer_requires_same_completed_room(self):
        for status,expected in [(dict(room_id=123456,finished=False),0),(dict(room_id=999999,finished=True),0),(dict(room_id=123456,finished=True),1)]:
            gate,calls=self.gate(status);gate._retire_completed_peer(2,123456);self.assertEqual(len(calls),expected)

class SceneIdentityTests(unittest.TestCase):
    def test_each_round_gets_distinct_bounded_scene_id_and_wrap_avoids_active_scene(self):
        service=BattleService();values={service._fresh_scene_id() for _ in range(1000)}
        self.assertEqual(len(values),1000);self.assertTrue(all(0<n<=0x7fffffff for n in values))
        service._scene_sequence=0x7ffffffe;service.matches={1:SimpleNamespace(arena=SimpleNamespace(scene_id=1))}
        self.assertEqual(service._fresh_scene_id(),2)
