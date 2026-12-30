import test from 'node:test';
import assert from 'node:assert/strict';
import {M82MenuAnimations} from '../www/html5/m82_menu_animation.js';

function fixture({connected=true,reduced=false}={}) {
 const host={isConnected:connected,dataset:{}},calls=[];
 const manager=Object.assign(Object.create(M82MenuAnimations.prototype),{
  enabled:true,items:new Map(),externals:new Map(),cleanupFrame:0,maxNativeMovies:12,
  motion:{matches:reduced},observer:null
 });
 const unregister=manager.registerExternal(host,{
  play(){calls.push('play');},pause(){calls.push('pause');},dispose(){calls.push('dispose');}
 });
 return {host,manager,calls,unregister};
}

test('external animation registered before attachment starts on the manager refresh',()=>{
 const {host,manager,calls}=fixture({connected:false});
 assert.deepEqual(calls,[]);host.isConnected=true;manager.refresh();
 assert.deepEqual(calls,['play']);assert.equal(manager.externals.size,1);
});

test('external animation follows manager enabled and reduced-motion state',()=>{
 const {manager,calls}=fixture();manager.refresh();manager.setEnabled(false);
 assert.deepEqual(calls,['play','pause']);manager.setEnabled(true);
 assert.deepEqual(calls,['play','pause','play']);manager.motion.matches=true;manager.refresh();
 assert.deepEqual(calls,['play','pause','play','pause']);
});

test('detached external animation pauses, disposes and unregisters on refresh',()=>{
 const {host,manager,calls}=fixture();manager.refresh();host.isConnected=false;manager.refresh();
 assert.deepEqual(calls,['play','pause','dispose']);assert.equal(manager.externals.size,0);
});

test('external release and manager disposal cancel active playback exactly once',()=>{
 const {manager,calls,unregister}=fixture();manager.refresh();unregister();
 assert.deepEqual(calls,['play','pause','dispose']);assert.equal(manager.externals.size,0);
 const next=fixture();next.manager.refresh();next.manager.dispose();
 assert.deepEqual(next.calls,['play','pause','dispose']);assert.equal(next.manager.externals.size,0);
});
