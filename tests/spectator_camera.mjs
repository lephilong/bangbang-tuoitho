import test from 'node:test';
import assert from 'node:assert/strict';
import {SpectatorCamera} from '../www/html5/spectator.js';
const actor=(objectId,camp,extra={})=>({objectId,accountId:100+objectId,camp,hp:100,lifeEpoch:1,...extra});
const scene=()=>({selfObjectId:1,actors:{1:actor(1,1,{hp:0,dead:true,deathAt:1000}),2:actor(2,1),3:actor(3,2),4:actor(4,1,{removed:true}),5:actor(5,1,{dead:true,hp:0}),6:actor(6,1)}});
test('dead camera waits two seconds and follows only a living ally',()=>{
 const camera=new SpectatorCamera(),state=scene();assert.equal(camera.update(state,2999).canSwitch,false);
 const view=camera.update(state,3000);assert.equal(view.mode,'spectating');assert.deepEqual(view.eligibleObjectIds,[2,6]);assert.equal(view.followObjectId,2);
});
test('camera selection rejects enemies and never changes gameplay actors',()=>{
 const camera=new SpectatorCamera(),state=scene(),original=JSON.stringify(state);camera.update(state,3000);
 assert.equal(camera.selectAccount(state,103,3100),false);assert.equal(camera.selectAccount(state,106,3100),true);assert.equal(camera.snapshot().followObjectId,6);
 assert.equal(camera.next(state,3200),true);assert.equal(camera.snapshot().followObjectId,2);assert.equal(JSON.stringify(state),original);
});
test('ally death, own revival and a result stop stale spectator controls',()=>{
 const camera=new SpectatorCamera(),state=scene();camera.update(state,3000);state.actors[2].dead=true;state.actors[2].hp=0;
 assert.equal(camera.update(state,3100).followObjectId,6);state.actors[1].dead=false;state.actors[1].hp=100;
 assert.equal(camera.update(state,3200).mode,'self');assert.equal(camera.snapshot().followObjectId,1);assert.equal(camera.next(state,3300),false);
 state.result={};assert.equal(camera.update(state,3400).mode,'result');assert.equal(camera.selectAccount(state,106,3400),false);
});
test('a new checkpoint cannot keep another scene camera even when its ID is reused',()=>{
 const camera=new SpectatorCamera(),old=scene();old.sceneId=7;camera.update(old,3000);camera.selectAccount(old,106,3000);
 const current=scene();current.sceneId=7;delete current.actors[1].deathAt;
 const view=camera.update(current,10000);assert.equal(view.mode,'death-delay');assert.equal(view.followObjectId,1);assert.equal(view.enabledAt,12000);
});
