import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeSkinGallery} from '../www/html5/m85_tank_ui.js';
import {ownedDistinctSkinCount} from '../www/html5/m8_garage.js';

test('skin count follows distinct owned item identity, not quality or stack count',()=>{
  const rows=[
    {itemId:29001,quality:5,owned:true},
    {itemId:29001,quality:5,owned:true}, // duplicate inventory stack/template
    {itemId:29002,quality:5,owned:true}, // different skin at the same quality
    {itemId:29003,quality:4,owned:false},
    {itemId:0,quality:0,owned:true}, // base appearance
    {itemId:29004,quality:0,owned:true,levelLook:true}, // level-based appearance
  ];
  assert.equal(ownedDistinctSkinCount(rows),2);
});

test('native skin gallery count excludes base appearance and keeps same-quality skins distinct',()=>{
  const catalog={
    tanks:{1:{name:'Tank'}},
    items:{29001:{name:'Skin A'},29002:{name:'Skin B'}},
    skins:[
      {itemId:29001,tankId:1,externalId:101,ready:true},
      {itemId:29002,tankId:1,externalId:102,ready:true},
    ],
    levels:{'1:1':{externalId:100}},
  };
  const presentation={skinCandidates:{'1':[
    {itemId:29001,externalId:101,quality:5},
    {itemId:29002,externalId:102,quality:5},
  ]}};
  const meta={containers:{'6':{items:[
    {uuid:'stack-a',templateId:29001,count:1,lifeTime:0},
    {uuid:'stack-b',templateId:29001,count:2,lifeTime:0},
    {uuid:'skin-b',templateId:29002,count:1,lifeTime:0},
  ]}}};
  const tank={tankId:1,level:1,externalId:100};
  const gallery=nativeSkinGallery(catalog,meta,tank,presentation,null);
  assert.equal(gallery.filter(row=>row.itemId===29001).length,1);
  assert.equal(gallery.filter(row=>row.itemId===29002).length,1);
  assert.equal(gallery.filter(row=>row.itemId===0).length,1);
  assert.equal(ownedDistinctSkinCount(gallery),2);
});
