from copy import deepcopy
from datetime import datetime
import json
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from test_netzone_quests import QuestFixture
import firepower_events as fire
import mail_rewards
import offline_mail
import prebattle_selection
import source_campaigns as game
import storage


def stamp(clock='12:00:00', day='2026-12-19'):
    return int(datetime.fromisoformat(day + 'T' + clock + '+07:00').timestamp())


class FirepowerTests(QuestFixture):
    def setUp(self):
        super().setUp()
        self.hub.close_room(self.room_id)
        offline_mail.initialize(start_worker=False)
        game.initialize(start_worker=False)
        self.clock = patch.object(game, 'now', return_value=stamp()).start()
        self.addCleanup(patch.stopall)
        self.tanks = [10000001, 10000003, 10000019, 10000029, 10000031]
        with storage.connection(write=True) as db:
            for ident in range(1, 11):
                if ident > 4:
                    db.execute('INSERT INTO worlds VALUES(?,?)', (ident, json.dumps(dict(char_id=ident, level=36, name='QA'+str(ident)))))
                else:
                    db.execute('UPDATE worlds SET state=? WHERE profile_id=?', (json.dumps(dict(char_id=ident, level=36, name='QA'+str(ident))), ident))
                db.execute('DELETE FROM garage WHERE profile_id=?', (ident,))
                for n, tank in enumerate(self.tanks):
                    r = dict(tank_id=tank, level=1, uuid=f'{ident}-{tank}', cont_type=0)
                    db.execute('INSERT INTO garage VALUES(?,?,?,?,?)', (ident, n, r['uuid'], tank, json.dumps(r)))
                if ident <= 4:
                    old = self.hub._peers[ident]
                    self.hub.unregister(ident, old['generation'])
                self.generations[ident] = self.hub.register(ident, dict(name='QA'+str(ident), level=36, tank_id=self.tanks[0]))
            available = mail_rewards.catalog(db)
            available['item:3000052'] = dict(key='item:3000052', kind='item', id=3000052, name='Ruby', category='material', container=3, stack_max=9999, max_quantity=1000000, unique=False, level=0)
        fire._queues.pop(self.hub, None)
        self.addCleanup(lambda: fire._queues.pop(self.hub, None))

    def act_fire(self, ident, action='join', op=None):
        self.sequence += 1
        return fire.action(ident, dict(action=action, operationId=op or 'qa-fire-'+str(self.sequence)), hub=self.hub)

    def matched(self):
        for ident in range(1, 11):
            self.act_fire(ident)
        return self.hub.room_for(1)

    def states(self, room):
        return {m['profile_id']: dict(char_id=m['profile_id'], tank_id=room['config']['firepower']['initialTanks'][str(m['profile_id'])],
            room=dict(camp=m['camp']), battle=dict(entered=True)) for m in room['members']}

    def test_schedule_boundaries_and_weekday_mask(self):
        for clock, event in [('11:59:59',None),('12:00:00',402),('12:59:59',402),('13:00:00',None),('17:00:00',401),('18:00:00',None)]:
            actual = fire.window(stamp(clock))
            self.assertEqual(actual['id'] if actual else None, event)
        self.assertIsNone(fire.window(stamp(day='2026-12-20')))
        self.assertEqual(fire.window(stamp(day='2026-12-22'))['id'],402)

    def test_source_effect_chain_and_numeric_buff_fields_are_the_runtime_basis(self):
        from decimal import Decimal
        evidence=json.loads((Path(__file__).resolve().parents[1]/'docs/evidence/FIREPOWER_SOURCE.json').read_text(encoding='utf-8'))
        buffs={int(r['nBuffId']):r for r in evidence['tables']['BuffTemplate']}
        modifiers=fire.catalog()['modifiers']
        for ident,key in [(10400234,'cooldownMultiplier'),(10400235,'hpMultiplier'),(10400236,'fireSpeedMultiplier'),(10400237,'controlMultiplier')]:
            self.assertEqual(Decimal(modifiers[key]),1+Decimal(buffs[ident]['fEffectValA']))
        effects={int(r['nId']):r for r in evidence['tables']['EffectTemplate']}
        for ident in range(10400234,10400237):
            self.assertEqual(int(effects[ident]['nNextId']),ident+1)
            self.assertEqual(int(effects[ident]['fEffectVal']),ident)

    def test_ten_authenticated_humans_select_unique_tanks_and_room_is_private(self):
        for ident in range(1, 10):
            self.act_fire(ident)
        self.assertIsNone(self.hub.room_for(1))
        self.assertEqual(fire.status(1,hub=self.hub)['queueCount'],9)
        self.act_fire(10)
        room = self.hub.room_for(1)
        self.assertEqual(room['phase'],'selecting')
        self.assertEqual(len(room['members']),10)
        self.assertFalse(room['bots'])
        self.assertNotIn('rules',room['config']['firepower']['terms'])
        self.assertLess(len(json.dumps(room['config']['firepower']['terms'])),1000)
        self.assertEqual(self.hub.list_rooms(),[])
        initial=room['config']['firepower']['initialTanks']
        for camp in (1,2):
            self.assertEqual(len({initial[str(m['profile_id'])] for m in room['members'] if m['camp']==camp}),5)
        with self.assertRaises(ValueError):
            self.hub.select(1,self.generations[1],public=dict(tank_id=initial['2']))
        self.assertEqual(self.hub._rooms[room['room_id']]['seats'][0]['public']['tank_id'],initial['1'])

    def test_cancel_retry_and_conflicting_operation_are_safe(self):
        first=self.act_fire(1,op='replay-fire-1')
        self.assertEqual(first['status']['profileId'],1)
        self.assertEqual(first['receipt'],self.act_fire(1,op='replay-fire-1')['receipt'])
        self.act_fire(1,'cancel')
        self.act_fire(1,op='replay-fire-1')
        self.assertFalse(fire.status(1,hub=self.hub)['queued'])
        with self.assertRaises(ValueError):self.act_fire(1,'cancel',op='replay-fire-1')
        for request in [{},dict(action='result',operationId='invalid-request'),dict(action='join',operationId='invalid-request',score=999)]:
            with self.assertRaises(ValueError):fire.action(1,request,hub=self.hub)

    def test_expired_disconnected_changed_connection_and_closed_window_leave_queue(self):
        self.act_fire(1)
        self.clock.return_value+=180
        self.assertFalse(fire.status(1,hub=self.hub)['queued'])
        self.act_fire(1)
        self.hub.unregister(1,self.generations[1])
        self.generations[1]=self.hub.register(1,dict(name='QA1',level=36))
        self.assertFalse(fire.status(1,hub=self.hub)['queued'])
        self.act_fire(1)
        self.clock.return_value=stamp('13:00:00')
        self.assertFalse(fire.status(1,hub=self.hub)['queued'])
        with self.assertRaises(ValueError):self.act_fire(2)

    def test_level_ownership_and_native_connection_are_server_requirements(self):
        with storage.connection(write=True) as db:
            db.execute('UPDATE worlds SET state=? WHERE profile_id=1',(json.dumps(dict(char_id=1,level=7)),))
        with self.assertRaises(ValueError):self.act_fire(1)
        with storage.connection(write=True) as db:db.execute('DELETE FROM garage WHERE profile_id=2 AND tank_id=?',(self.tanks[0],))
        with self.assertRaises(ValueError):self.act_fire(2)
        self.hub.unregister(3,self.generations[3])
        with self.assertRaises(ValueError):self.act_fire(3)

    def test_start_revalidates_tanks_roster_and_event_window(self):
        room=self.matched();states=self.states(room)
        with storage.connection() as db:
            context=fire.validate_start(db,room['config'],states,stamp())
            self.assertEqual(len(context['participants']),10)
            with self.assertRaises(ValueError):fire.validate_start(db,room['config'],states,stamp('13:00:00'))
            states[2]['tank_id']=states[1]['tank_id']
            with self.assertRaises(ValueError):fire.validate_start(db,room['config'],states,stamp())
            states[2]['tank_id']=99999
            with self.assertRaises(ValueError):fire.validate_start(db,room['config'],states,stamp())

    def test_initial_selection_preserves_primary_and_uses_assigned_owned_tank(self):
        room=self.matched()
        state=dict(char_id=2,tank_id=self.tanks[0],selected_tank_uuid='2-'+str(self.tanks[0]),room=room['config'])
        with storage.for_profile(2):records=storage.garage()
        prebattle_selection.begin(state,records)
        self.assertEqual(state['tank_id'],room['config']['firepower']['initialTanks']['2'])
        self.assertEqual(state['selected_tank_uuid'],'2-'+str(self.tanks[0]))
        prebattle_selection.restore_primary(state,records)
        self.assertEqual(state['tank_id'],self.tanks[0])

    def test_authoritative_award_idempotency_limits_forfeit_and_delivery(self):
        room=self.matched();states=self.states(room)
        with storage.connection() as db:context=fire.validate_start(db,room['config'],states,stamp())
        for state in states.values():state['battle']['firepower']=deepcopy(context)
        arena=SimpleNamespace(pk=dict(finished=True),human_states={i:s for i,s in states.items()})
        summary=dict(match_uuid='f'*32,forfeit=False,duration=60,started_at=stamp(),ended_at=stamp()+60)
        with storage.connection(write=True) as db:
            states[2]['battle']['forfeit']=True
            fire.record(db,1,states[1],arena,summary)
            self.assertEqual(db.execute('SELECT count(*) FROM bb_fire_awards').fetchone()[0],0)
            states[2]['battle']['forfeit']=False
            for n in range(4):
                for attempt in range(2):fire.record(db,1,states[1],arena,dict(summary,match_uuid=str(n)*32))
            self.assertEqual(db.execute('SELECT count(*) FROM bb_fire_awards').fetchone()[0],3)
            self.assertEqual(fire.maintain(db,stamp()+61),{1})
            self.assertEqual(fire.maintain(db,stamp()+62),set())
            self.assertTrue(all(r[0] for r in db.execute('SELECT mail_id FROM bb_fire_awards')))
