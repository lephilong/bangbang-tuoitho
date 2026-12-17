import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BattleView} from '../www/html5/battle_view.js';
import {SpriteSurface} from '../www/html5/sprite_surface.js';
import {M847_CATALOG_FILE} from '../www/html5/m847_body_timelines.js';

test('Thor source blend13 retains the overlay mode returned by Adobe',()=>{
 const native=JSON.parse(fs.readFileSync(new URL('./fixtures/m850/thor_blends.json',import.meta.url)));
 assert.deepEqual(native.nativeDisplayList.filter(n=>n.blend!=='normal').map(n=>n.blend),['overlay','overlay']);
 const catalog=JSON.parse(fs.readFileSync(new URL('../www/html5/'+M847_CATALOG_FILE,import.meta.url)));
 const source=catalog.bindings.find(b=>b.sha256===native.sourceSha256);
 assert.deepEqual(source.derived.layers.filter(l=>[8,12].includes(l.sourceDepth)).map(l=>l.nativeBlend),['overlay','overlay']);
});

test('the real sprite submission retains overlay independently of normal and additive modes',()=>{
 const s=Object.assign(Object.create(SpriteSurface.prototype),{transform:{scale:1,x:0,y:0},groupCapture:[],pixelRatio:1});
 const view={camera:{zoom:1},width:200,height:200,surface:s,store:{image:()=>({})},screenPoint:(x,y)=>({x,y})};
 BattleView.prototype.drawFrame.call(view,{}, {sx:0,sy:0,w:20,h:20},30,30,0,1,null,'overlay');
 assert.equal(s.groupCapture[0].options.overlay,true);assert.equal(s.groupCapture[0].options.additive,false);
});
