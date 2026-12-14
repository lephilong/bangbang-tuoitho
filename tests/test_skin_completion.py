from copy import deepcopy
from pathlib import Path
import json,sqlite3,struct,sys,unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'server'))
import skin_catalog_m821 as skins
import tank_skins,skin_effects

class SkinCompletionTests(unittest.TestCase):
 def test_legacy_states_open_only_the_exact_two_identities(self):
  support={str(t):{str(e):skins.LEGACY[e]} for t,e in skins.ITEMS};effects={};original=deepcopy(support)
  result,maps=skins.effective_settings(support,effects)
  self.assertEqual(support,original);self.assertEqual(effects,{})
  self.assertEqual(maps,{'10648':skins.MIKASA_EFFECTS})
  for (tank,ext),item in skins.ITEMS.items():
   self.assertEqual(result[str(tank)][str(ext)],'ready');self.assertTrue(skins.item_matches(item,tank,ext))
   self.assertFalse(skins.item_matches(item+1,tank,ext));self.assertFalse(skins.item_matches(item,tank+1,ext))
 def test_custom_state_and_fire_dance_mapping_remain_closed(self):
  with self.assertRaises(ValueError):skins.effective_settings({'10000078':{'10648':'custom-block'}},{})
  with self.assertRaises(ValueError):skins.effective_settings({}, {'10701':{'tank':10000074,'skill':{'348100':648100}}})
 def test_wire_translation_changes_only_mikasa_presentation_and_keeps_state(self):
  state={'tank_id':10000078,'tank_ext':10648,'damage':100};original=deepcopy(state)
  # S1583 keeps the owner at pos0 and translates only the skill at pos4.
  source=struct.pack('<II',1,352301)+bytes(30)
  with patch.object(skin_effects,'_maps',{10648:{**skins.MIKASA_EFFECTS,**{k:{int(a):b for a,b in skins.MIKASA_EFFECTS.get(k,{}).items()} for k in ['skill','buff','scene','npc']}}}):
   translated=skin_effects.translate_packets([(1583,source)],state)
  self.assertEqual(state,original)
  self.assertEqual(struct.unpack_from('<I',translated[0][1],4)[0],474301)
  self.assertEqual(translated[0][1][:4],source[:4]);self.assertEqual(translated[0][1][8:],source[8:])
  wrong=dict(state,tank_id=10000052)
  with patch.object(skin_effects,'_maps',{10648:skins.MIKASA_EFFECTS}):self.assertEqual(skin_effects.translate_packets([(1583,source)],wrong),[(1583,source)])
 def equip(self,*,owned=True,battle=False,wrong_tank=False):
  db=sqlite3.connect(':memory:');db.executescript('CREATE TABLE garage(profile_id INTEGER,uuid TEXT,data TEXT);CREATE TABLE worlds(profile_id INTEGER,state TEXT,updated_ms INTEGER);')
  record={'tank_id':10000078,'level':1,'cont_type':0,'external_id':0,'ext_flag':0};state={'tank_id':10000078,'tank_ext':603,'selected_tank_uuid':'tank','battle':battle}
  db.execute('INSERT INTO garage VALUES (1,?,?)',('tank',json.dumps(record)));db.execute('INSERT INTO worlds VALUES (1,?,0)',(json.dumps(state),));db.commit()
  payload=b''.join(struct.pack('<H',len(x))+x for x in [b'tank',b'skin'])+b'\0'
  inventory={'6':[{'uuid':'skin','template_id':2907813,'count':1,'life_time':0}]} if owned else {'6':[]}
  item={'nType':'29','iReuseA':'10000052' if wrong_tank else '10000078','iReuseB':'10648'}
  with patch.object(tank_skins.storage,'profile_id',return_value=1),patch.object(tank_skins.inventory,'load',return_value=inventory),patch.object(tank_skins.skin_catalog_overrides,'item_template',return_value=item),patch.object(tank_skins.skin_catalog_overrides,'load',return_value=skins.effective_settings({},{})),patch.object(tank_skins,'tank_instance_payload',return_value=b'ack'):
   result=tank_skins.apply(state,payload,db)
  saved=json.loads(db.execute('SELECT data FROM garage').fetchone()[0]);db.close();return result,saved,state
 def test_owned_skin_equips_and_persists_native_ack(self):
  result,saved,state=self.equip();self.assertIsNone(result[2]);self.assertEqual(result[1][0][0],1151);self.assertEqual(saved['external_id'],10648);self.assertEqual(state['tank_ext'],10648)
 def test_unowned_wrong_tank_and_in_battle_are_rejected_without_equipping(self):
  for values in [{'owned':False},{'battle':True},{'wrong_tank':True}]:
   with self.subTest(values=values):
    result,saved,state=self.equip(**values);self.assertIsNotNone(result[2]);self.assertEqual(saved['external_id'],0);self.assertEqual(state['tank_ext'],603)
if __name__=='__main__':unittest.main()
