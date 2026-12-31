from types import SimpleNamespace
from unittest.mock import Mock, patch

from test_foundation import FoundationFixture
import storage
import team_pve


class TeamPveStatusTests(FoundationFixture):
    def setUp(self):
        super().setUp()
        team_pve.initialize()

    def test_preview_follows_personal_clear_index_and_used_entries_without_writes(self):
        with storage.connection(write=True) as db:
            db.executemany('INSERT INTO team_pve_runs VALUES(?,?,?,?,?,?)', [
                ('one',1,'2026-12-31','win',1,1),('two',1,'2026-12-31','loss',None,0),
                ('other',2,'2026-12-31','win',1,0),('old',1,'2026-12-30','win',1,0)])
            changes=db.total_changes
            status=team_pve.profile_status(db,1,'2026-12-31')
            self.assertEqual((status['used'],status['remaining'],status['clears'],status['pendingDelivery']),(2,1,1,1))
            self.assertEqual(status['nextAward'],dict(clearIndex=2,silver=2000,experience=385,material=dict(itemId=3000001,quantity=45)))
            self.assertEqual(db.total_changes,changes)
            other=team_pve.profile_status(db,2,'2026-12-31')
            self.assertEqual((other['used'],other['remaining'],other['clears']),(1,2,1))

    def test_reserved_entry_counts_but_next_day_resets_without_erasing_outbox(self):
        with storage.connection(write=True) as db:
            db.executemany('INSERT INTO team_pve_runs VALUES(?,?,?,?,?,?)', [
                ('a',1,'2026-12-31','win',1,0),('b',1,'2026-12-31','left',None,0),('c',1,'2026-12-31',None,None,0)])
            full=team_pve.profile_status(db,1,'2026-12-31')
            self.assertEqual(full['remaining'],0);self.assertIsNone(full['nextAward'])
            tomorrow=team_pve.profile_status(db,1,'2027-01-01')
            self.assertEqual((tomorrow['remaining'],tomorrow['clears'],tomorrow['pendingDelivery']),(3,0,1))
            self.assertEqual(tomorrow['nextAward']['clearIndex'],1)
            self.assertEqual(full['resetAt']+86400,tomorrow['resetAt'])

    def test_handler_uses_session_owner_and_rejects_unauthenticated_request(self):
        handler=SimpleNamespace(_cookie=lambda:'cookie',_json=lambda code,body:(code,body),path='/api/team-pve/status?accountId=2')
        store=Mock();store.session_from_cookie.return_value=None
        with patch.object(team_pve,'status') as lookup:
            self.assertEqual(team_pve.handle_status(handler,store)[0],401);lookup.assert_not_called()
            store.session_from_cookie.return_value={'username':'user1'}
            lookup.return_value={'success':True,'accountId':1}
            self.assertEqual(team_pve.handle_status(handler,store),(200,lookup.return_value))
            lookup.assert_called_once_with('user1')

    def test_status_resolves_username_and_cannot_read_another_profile(self):
        with storage.connection(write=True) as db:
            db.execute('INSERT INTO team_pve_runs VALUES(?,?,?,?,?,?)',('a',2,team_pve.day_key(),'win',1,1))
        self.assertEqual((team_pve.status('user1')['accountId'],team_pve.status('user1')['used']),(1,0))
        self.assertEqual((team_pve.status('user2')['accountId'],team_pve.status('user2')['used']),(2,1))
