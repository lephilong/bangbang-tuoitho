import json
import struct
from unittest.mock import patch

import test_netzone_events as event_fixtures
import character_progress
import cosmetic_shop
import mail_rewards
import netzone_meta
import netzone_quests as quests
import pve_stamina
import storage
from characters import pstr


class QuestFixture(event_fixtures.NativeEventTests):
    def setUp(self):
        super().setUp();quests.initialize()
        # Existing fixture supplies the shop reward subset. Add the seven
        # source helper descriptors; real template consumers are checked on stage.
        for key,row in quests.catalog()['items'].items():
            if row['nContType']==5:
                mail_rewards.catalog()['item:'+key]=dict(key='item:'+key,kind='item',id=int(key),category='helper',name=row['szName'],max_quantity=135,unique=False,level=1,container=5,stack_max=1)
        body=bytearray(126);body[5]=36;struct.pack_into('<hh',body,76,100,0)
        body=bytes(body)+pstr('P1')+pstr('1')+bytes(24)
        with storage.connection(write=True) as db:
            db.execute('INSERT INTO lobby_frames VALUES(?,?)',(0,struct.pack('<HHI',len(body)+8,1016,0)+body))
            for ident in (1,2):
                row=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=?',(ident,)).fetchone()[0]);row.update(char_id=ident,sex=1)
                db.execute('UPDATE worlds SET state=? WHERE profile_id=?',(json.dumps(row),ident))
                with storage.for_profile(ident):
                    wallet=cosmetic_shop.snapshot(db);wallet.update(avatar=1,decorate=0);cosmetic_shop._set(db,cosmetic_shop.PROFILE,wallet)
    def claim(self,ident,user='user1',op=None,**extra):
        self.sequence+=1
        return quests.perform(user,dict(action='quest_claim',questId=ident,operationId=op or 'quest-test-'+str(self.sequence),**extra))


class QuestTests(QuestFixture):
    def setUp(self):
        super().setUp();netzone_meta.initialize()

    def test_claim_crossing_midnight_records_the_day_that_was_checked(self):
        # The next status response may already belong to a new day.
        dates=iter(['2099-01-01','2099-01-02','2099-01-02'])
        with patch.object(quests.events,'_day',side_effect=lambda: next(dates)):
            result=self.claim(9907104,op='stamina-midnight')
        with storage.connection() as db:
            day=db.execute('SELECT day_key FROM bb_native_quest_claims WHERE profile_id=1 AND quest_id=9907104').fetchone()[0]
        self.assertEqual(day,'2099-01-01')
        self.assertEqual(result['status']['dayKey'],'2099-01-02')
        self.assertTrue(next(q for q in result['status']['quests'] if q['id']==9907104)['ready'])

    def test_daily_stamina_real_packet_retry_and_account_scope(self):
        first=self.claim(9907104,op='stamina-retry')
        self.assertEqual(first['receipt'],self.claim(9907104,op='stamina-retry')['receipt'])
        with storage.for_profile(1),storage.connection() as db:self.assertEqual(pve_stamina.snapshot(db)['thew'],200)
        with self.assertRaises(ValueError):self.claim(9907104)
        self.assertTrue(self.claim(9907104,user='user2')['success'])
        with patch.object(quests.events,'_day',return_value='2099-01-02'):self.claim(9907104)
        with storage.for_profile(1),storage.connection() as db:self.assertEqual(pve_stamina.snapshot(db)['thew'],300)

    def test_incomplete_pve_cannot_claim_and_cleared_normal_does_not_unlock_hard_reward(self):
        q=next(q for q in quests.catalog()['quests'] if q.get('nCheckId')==211)
        hard=next(q for q in quests.catalog()['quests'] if q.get('nCheckId')==5211)
        with self.assertRaises(ValueError):self.claim(q['nQuestId'])
        with storage.for_profile(1),storage.connection(write=True) as db:cosmetic_shop._set(db,'pve_progress',dict(clears=0,last_run='',pending=0,maps={'211':dict(clears=1,best_grade=1)}))
        self.claim(q['nQuestId'])
        with self.assertRaises(ValueError):self.claim(hard['nQuestId'])
        with self.assertRaises(ValueError):self.claim(q['nQuestId'])

    def test_ranked_stats_deduplicate_ignore_forfeit_and_survive_history_pruning(self):
        with storage.connection(write=True) as db:
            for n in range(3):
                row=dict(ranked=True,match_uuid='q-match-'+str(n),outcome='win',roster=[dict(account_id=1,kills=4,assists=3)])
                quests.record_match(db,1,row);quests.record_match(db,1,row)
            quests.record_match(db,1,dict(ranked=True,match_uuid='forfeit',forfeit=True,outcome='win'))
        state=quests.status('user1');rows={q['id']:q for q in state['quests']}
        self.assertEqual([rows[n]['progress'] for n in (9907101,9907102,9907103)],[3,3,21])
        for n in (9907101,9907102,9907103):self.claim(n)
        self.assertEqual(self.count(3000051),300)

    def test_character_level_exp_packet_and_reconnect_use_canonical_progress(self):
        with storage.for_profile(1),storage.connection(write=True) as db:
            value=character_progress.plan(db,dict(level=1),350)
            self.assertEqual(value,dict(level=2,exp=0));character_progress.commit(db,value)
            stale=dict(level=36,char_exp=999);character_progress.sync(db,stale)
            self.assertEqual((stale['level'],stale['char_exp']),(2,0))
            state=json.loads(db.execute('SELECT state FROM worlds WHERE profile_id=1').fetchone()[0])
            _,body=character_progress.packet(db,state,value)
            self.assertEqual(body[5],2);self.assertEqual(struct.unpack_from('<i',body,10)[0],0)

    def test_failed_character_serialization_rolls_back_every_reward_and_claim(self):
        with patch.object(character_progress,'packet',side_effect=RuntimeError('test failure')):
            with self.assertRaises(RuntimeError):self.claim(9907104)
        with storage.for_profile(1),storage.connection() as db:self.assertEqual(pve_stamina.snapshot(db)['thew'],100)
        self.assertFalse(next(q for q in quests.status('user1')['quests'] if q['id']==9907104)['claimed'])


    def ranked(self, profile, count, day=None):
        day=day or quests.events._day()
        self.sequence+=1;batch=self.sequence
        with storage.connection(write=True) as db:
            db.executemany('INSERT INTO bb_lucky_matches VALUES(?,?,?,?)',
                ((profile,f'local-wood-{profile}-{batch}-{n}',day,1) for n in range(count)))

    def local_row(self, user='user1'):
        return next(q for q in quests.status(user)['quests']
                    if q['id']==quests.LOCAL_WOOD_QUEST_ID)

    def test_local_wood_quest_is_explicitly_configured_in_native_activity_group(self):
        ids=[q['nQuestId'] for q in quests.catalog()['quests']]
        ids += [q['nQuestId'] for q in quests.events.catalog()['growthQuests']]
        ids += [q['nQuestId'] for q in netzone_meta.catalog()['bonfireQuests']]
        ids += [q['nQuestId'] for q in netzone_meta.catalog()['bonfireMilestones']]
        self.assertNotIn(quests.LOCAL_WOOD_QUEST_ID,ids)
        row=self.local_row()
        self.assertEqual((row['group'],row['daily'],row['progress'],row['need'],row['ready']),
                         (2,True,0,10,False))
        self.assertEqual(row['provenance'],quests.LOCAL_WOOD_QUEST_SOURCE)
        self.assertEqual([(r['kind'],r['id'],r['quantity']) for r in row['rewards']],
                         [('item',netzone_meta.SHARD,10)])

    def test_local_wood_reward_requires_ten_matches_and_receipt_retry_is_once(self):
        operation='local-wood-claim-once'
        self.ranked(1,9)
        self.assertEqual(self.local_row()['progress'],9)
        before=self.count(netzone_meta.SHARD)
        with self.assertRaises(ValueError):self.claim(quests.LOCAL_WOOD_QUEST_ID,op=operation)
        self.assertEqual(self.count(netzone_meta.SHARD),before)
        self.ranked(1,1)
        self.assertTrue(self.local_row()['ready'])
        first=self.claim(quests.LOCAL_WOOD_QUEST_ID,op=operation)
        retry=self.claim(quests.LOCAL_WOOD_QUEST_ID,op=operation)
        self.assertEqual(first['receipt'],retry['receipt'])
        self.assertEqual(first['receipt']['intent'],{'action':'wood_quest'})
        self.assertEqual(first['receipt']['rewards'][0]['quantity'],10)
        self.assertEqual(self.count(netzone_meta.SHARD),before+10)
        row=next(q for q in first['status']['quests'] if q['id']==quests.LOCAL_WOOD_QUEST_ID)
        self.assertTrue(row['claimed']);self.assertFalse(row['ready'])
        with self.assertRaises(ValueError):self.claim(quests.LOCAL_WOOD_QUEST_ID,op='local-wood-second-op')
        self.assertEqual(self.count(netzone_meta.SHARD),before+10)

    def test_local_wood_claims_and_rewards_are_profile_scoped(self):
        operation='local-wood-profile-scope'
        self.ranked(1,10);self.ranked(2,10)
        self.claim(quests.LOCAL_WOOD_QUEST_ID,user='user1',op=operation)
        self.assertTrue(self.local_row('user1')['claimed'])
        self.assertFalse(self.local_row('user2')['claimed'])
        self.claim(quests.LOCAL_WOOD_QUEST_ID,user='user2',op=operation)
        self.assertEqual(self.count(netzone_meta.SHARD,1),10)
        self.assertEqual(self.count(netzone_meta.SHARD,2),10)

    def test_growth_in_quest_list_shares_existing_claim_and_receipt(self):
        import netzone_events
        status=quests.status('user1');self.assertEqual(len(status['quests']),157)
        first=self.claim(9907215,op='shared-growth')
        self.assertEqual(first['receipt'],self.claim(9907215,op='shared-growth')['receipt'])
        with self.assertRaises(ValueError):self.act('growth',questId=9907215)
        self.assertTrue(next(q for q in quests.status('user1')['quests'] if q['id']==9907215)['claimed'])

    def test_stamina_full_or_tampered_payload_preserves_claim(self):
        with storage.for_profile(1),storage.connection(write=True) as db:pve_stamina._save(db,dict(version=1,thew=32700,thew_buy=0,thew_vip=0))
        with self.assertRaises(ValueError):self.claim(9907104)
        with self.assertRaises(ValueError):self.claim(9907104,rewards=[dict(kind='currency',id='cash',quantity=999)])
        with self.assertRaises(ValueError):self.claim(True)
        self.assertFalse(next(q for q in quests.status('user1')['quests'] if q['id']==9907104)['claimed'])


for _name in list(vars(event_fixtures.NativeEventTests)):
    if _name.startswith('test_'):setattr(QuestFixture,_name,None)
