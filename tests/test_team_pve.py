import unittest
from unittest.mock import patch

from test_foundation import FoundationFixture
import multiplayer_rooms
import storage
import team_pve


class TeamRoomTests(unittest.TestCase):
    def test_invite_and_start_keep_two_humans_on_one_team(self):
        hub = multiplayer_rooms.RoomHub()
        peers = {p:hub.register(p, dict(name=f'P{p}', level=36)) for p in (1, 2, 3)}
        room = hub.create(1, peers[1], team_pve.room(), kind='team_pve')
        self.assertEqual((room['kind'], room['capacity'], room['bot_count']), ('team_pve', 2, 0))
        with self.assertRaises(multiplayer_rooms.RoomError):
            hub.begin_selection(1, peers[1])
        def command(who, action, **fields):
            packet = dict(v=1, request_id=action, action=action, **fields)
            return hub.command(who, peers[who], packet)
        self.assertTrue(command(1, 'invite', account_id=2, camp=1)['ok'])
        invite = hub.snapshot(2, peers[2])['invites'][0]
        self.assertTrue(command(2, 'accept', invite_id=invite['invite_id'])['ok'])
        with self.assertRaises(multiplayer_rooms.RoomError):
            hub.join(3, peers[3], room['code'])
        with self.assertRaises(multiplayer_rooms.RoomError):
            hub.begin_selection(1, peers[1])
        self.assertTrue(command(2, 'ready', ready=True)['ok'])
        selected = command(1, 'team_pve_start')['room']
        self.assertEqual(selected['phase'], 'selecting')
        self.assertEqual([r['camp'] for r in selected['seats'] if r['kind']=='human'], [1, 1])


class TeamAwardTests(FoundationFixture):
    def setUp(self):
        super().setUp()
        team_pve.initialize()
        self.states={i:dict(char_id=i,name=f'P{i}') for i in (1,2)}
        self.day='2099-01-01'

    def test_clears_are_personal_and_leavers_cannot_receive_awards(self):
        def deliver(db,state):
            db.execute("UPDATE team_pve_runs SET delivered=1 WHERE profile_id=? AND outcome='win'", (state['char_id'],))
            return []
        with patch.object(team_pve, 'deliver', side_effect=deliver), storage.connection(write=True) as db:
            team_pve.reserve(db,'first',self.states,self.day)
            _, awards=team_pve.settle(db,'first',self.states,{2},True,self.day)
            self.assertEqual(awards,{1:dict(silver=2500,exp=497,material=50)})
            team_pve.reserve(db,'second',self.states,self.day)
            _, awards=team_pve.settle(db,'second',self.states,set(),True,self.day)
            self.assertEqual(awards[1],dict(silver=2000,exp=385,material=45))
            self.assertEqual(awards[2],dict(silver=2500,exp=497,material=50))
            _, retry=team_pve.settle(db,'second',self.states,set(),True,self.day)
            self.assertEqual(retry,awards)
            team_pve.reserve(db,'third',self.states,self.day)
            with self.assertRaises(ValueError):
                team_pve.reserve(db,'fourth',self.states,self.day)
            self.assertIsNone(db.execute("SELECT 1 FROM team_pve_runs WHERE match_uuid='fourth'").fetchone())
            team_pve.cancel_unstarted(db,'third')
            team_pve.reserve(db,'fourth',self.states,self.day)


    def test_experience_uses_character_checkpoint_and_does_not_leak_to_teammate(self):
        import character_progress
        with storage.connection(write=True) as db:
            db.execute("INSERT OR REPLACE INTO settings VALUES('character_progress','{\"level\":36,\"exp\":4000}')")
            for profile,initial in ((1,20000),(2,31000)):
                state=dict(level=36,char_exp=initial)
                with storage.for_profile(profile):
                    self.assertEqual(character_progress.snapshot(db,state)['exp'],initial)
                    character_progress.commit(db,character_progress.plan(db,state,497))
                    self.assertEqual(character_progress.snapshot(db,state)['exp'],initial+497)
            with storage.for_profile(1):
                self.assertEqual(character_progress.snapshot(db,dict(level=36))['exp'],20497)
            with storage.for_profile(storage.PROFILE_ID):
                self.assertEqual(character_progress.snapshot(db,dict(level=36))['exp'],4000)
