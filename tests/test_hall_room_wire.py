"""Hall integration must use the production native serializer, not a wire mock."""
import struct
import sys
from pathlib import Path
from types import SimpleNamespace
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import sixcube_server as wire
from multiplayer_gate import MultiplayerGate
from multiplayer_rooms import RoomHub, RoomError

class HallRoomWireTests(unittest.TestCase):
 def test_real_hall_serializer_lists_open_and_locked_rooms_without_dropping_gate(self):
  for password in ('','OnlyQa123'):
   with self.subTest(locked=bool(password)):
    hub=RoomHub(code_factory=lambda:123456)
    generations={i:hub.register(i,dict(name=f'P{i}')) for i in (1,2)}
    room=hub.create(1,generations[1],dict(map_id=19,mode=3,room_type=2,name='PvP QA'),password=password)
    frames=[]
    gate=object.__new__(MultiplayerGate)
    gate.hub=hub;gate.profile=2;gate.generation=generations[2]
    gate.state={'room':None};gate.wire=wire;gate.conn=SimpleNamespace(sendall=frames.append)
    gate._room=lambda:None
    self.assertTrue(gate.handle(607,b''))
    self.assertEqual(len(frames),1)
    expected=wire.make_hall_display_list(rooms=[wire.serialize_room_info(room_id=room['room_id'],num=1,
      max_num=room['capacity'],map_id=19,mode=3,state=0,is_validate=1,room_type=2,name='PvP QA')])
    self.assertEqual(frames[0],expected)
    self.assertEqual(struct.unpack_from('<H',frames[0],2)[0],1724)
    self.assertEqual(hub.room_for(1)['locked'],bool(password))
    self.assertNotIn(b'OnlyQa123',frames[0])
    if password:
     with self.assertRaises(RoomError):hub.join(2,generations[2],room['code'])
    hub.join(2,generations[2],room['code'],password=password)
    self.assertEqual(hub.room_for(2)['room_id'],room['room_id'])

if __name__=='__main__':unittest.main()
