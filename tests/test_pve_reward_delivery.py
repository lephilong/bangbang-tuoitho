from collections import Counter
from datetime import datetime,timezone
from types import SimpleNamespace
from unittest.mock import patch
import test_foundation
import boosters,cosmetic_shop,guilds,inventory,pve_progress,storage,world_boss_store


class DeliveryTests(test_foundation.FoundationFixture):
 def setUp(self):
  super().setUp()
  self.scope=storage.for_profile(1);self.scope.__enter__();self.addCleanup(self.scope.__exit__,None,None,None)
  items={i:dict(nContType=3,iStackMax=999) for i in pve_progress.REWARD_V3}
  self.catalog=patch.object(boosters,'catalog',return_value=(items,{}, {},{}));self.catalog.start();self.addCleanup(self.catalog.stop)
  with storage.connection(write=True) as db:inventory.save({'3':[],'5':[]},db)
 def item(self,slot,ident=999,life=0):
  result=dict.fromkeys(inventory.FIELDS,0)
  result.update(uuid=f'qa-{slot}',template_id=ident,count=1,life_time=life,slot_no=slot)
  return result
 def test_permanent_reward_keeps_timed_stack_separate(self):
  timed=self.item(0,3700002,2_000_000_000);bag={'3':[timed]}
  boosters._grant(bag,3700002,2)
  self.assertEqual(timed['count'],1);self.assertEqual(len(bag['3']),2)
  self.assertEqual(bag['3'][1]['life_time'],0);self.assertEqual(bag['3'][1]['count'],2)
 def test_pve_full_bag_preserves_entire_reward_then_delivers_once(self):
  with storage.connection(write=True) as db:
   original={'3':[self.item(i) for i in range(135)],'5':[]};inventory.save(original,db)
   progress=pve_progress.profile(db);progress['pending_v3']=1
   self.assertTrue(pve_progress.deliver(db,progress));self.assertEqual(progress['pending_v3'],1)
   self.assertEqual(inventory.load(db),original);cosmetic_shop._set(db,pve_progress.SETTING,progress)
   inventory.save({'3':[],'5':[]},db)
  pve_progress.initialize();pve_progress.initialize()
  with storage.connection() as db:
   self.assertEqual(pve_progress.profile(db)['pending_v3'],0)
   actual=Counter({item['template_id']:item['count'] for item in inventory.load(db)['3']})
   self.assertEqual(actual,Counter(pve_progress.REWARD_V3))
 def test_worldboss_pending_full_bag_retries_without_partial_grant(self):
  with storage.connection(write=True) as db:
   world_boss_store.schema(db);db.execute('INSERT INTO world_boss_rewards VALUES(1,1,0)')
   original={'3':[self.item(i) for i in range(135)],'5':[]};inventory.save(original,db)
   world_boss_store.deliver(db)
   self.assertEqual(inventory.load(db),original);self.assertEqual(db.execute('SELECT delivered FROM world_boss_rewards').fetchone()[0],0)
   inventory.save({'3':[],'5':[]},db);world_boss_store.deliver(db);world_boss_store.deliver(db)
   self.assertEqual(db.execute('SELECT delivered FROM world_boss_rewards').fetchone()[0],1)
   self.assertEqual(Counter({i['template_id']:i['count'] for i in inventory.load(db)['3']}),Counter(pve_progress.REWARD_V3))
 def test_pve_receipt_blocks_a_b_a_and_rolls_back_with_world_save(self):
  arena=SimpleNamespace(geometry=SimpleNamespace(id=201),pk={'finished':True,'winner':2})
  state={'battle':{'pve_run':'run-a'}}
  with self.assertRaises(RuntimeError),storage.connection(write=True) as db:
   pve_progress.complete(db,state,arena);raise RuntimeError('world checkpoint failed')
  with storage.connection(write=True) as db:
   self.assertTrue(pve_progress.complete(db,state,arena))
   state['battle']['pve_run']='run-b';self.assertTrue(pve_progress.complete(db,state,arena))
   state['battle']['pve_run']='run-a';self.assertEqual(pve_progress.complete(db,state,arena),[])
   self.assertEqual(pve_progress.profile(db)['last_run'],'run-b')
 def test_guild_daily_limits_roll_at_vietnam_midnight_and_keep_membership(self):
  before=datetime(2026,12,16,16,59,59,tzinfo=timezone.utc).timestamp();after=before+1
  self.assertEqual(guilds.game_day(before),'2026-12-16');self.assertEqual(guilds.game_day(after),'2026-12-17')
  with storage.connection(write=True) as db:
   data=dict(day='2026-12-16',joined_day='2026-12-16',silver_donation=10,cash_donation=20,learned={'100':1},slots={},flags=0)
   guilds.save_account(db,data)
   with patch.object(guilds.time,'time',return_value=before):self.assertEqual(guilds.account(db)['silver_donation'],10)
   with patch.object(guilds.time,'time',return_value=after):
    value=guilds.account(db);self.assertEqual(value['silver_donation'],0);self.assertEqual(value['cash_donation'],0)
    self.assertEqual(value['joined_day'],'2026-12-16');self.assertEqual(value['learned'],{'100':1})
