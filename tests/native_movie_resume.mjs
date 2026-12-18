import test from 'node:test';
import assert from 'node:assert/strict';
import {M82OriginalMenuMovie} from '../www/html5/m82_swf_player.js';
import {M82MenuAnimations} from '../www/html5/m82_menu_animation.js';

function fixture(){
 const host={isConnected:true,dataset:{}},calls=[];
 const api={readyState:2,resume(){calls.push('resume');},suspend(){calls.push('suspend');}};
 const movie=Object.assign(new M82OriginalMenuMovie(host,{nativeMovie:{}}),{active:true,player:{ruffle:()=>api,isConnected:true,remove(){calls.push('remove');}}});
 const item={host,movie,asset:{nativeMovie:{}},animate:true,visible:true,nativePriority:100};
 const manager=Object.assign(Object.create(M82MenuAnimations.prototype),{items:new Map([[host,item]]),enabled:true,motion:{matches:false},maxNativeMovies:12});
 return {host,movie,item,manager,api,calls};
}
test('a visible active native skin resumes its existing renderer after browser suspension',()=>{
 const {manager,movie,calls}=fixture(),player=movie.player,serial=movie.serial;
 manager.refresh();assert.deepEqual(calls,['resume']);assert.equal(movie.player,player);assert.equal(movie.serial,serial);
});
test('an active native skin still loading is not resumed before readiness',()=>{
 const {manager,api,calls}=fixture();api.readyState=0;manager.refresh();assert.deepEqual(calls,[]);
});
test('an unmounted native skin cannot resume a retired player',()=>{
 const {host,movie,calls}=fixture();host.isConnected=false;assert.equal(movie.resume(),false);assert.deepEqual(calls,[]);
});
test('a failed native resume retires the frozen renderer and exposes fallback',()=>{
 const {movie,api,calls,host}=fixture(),states=[];movie.onState=state=>states.push(state);api.resume=()=>{throw Error('renderer lost');};
 assert.equal(movie.resume(),false);assert.equal(movie.active,false);assert.equal(movie.failed,true);assert.equal(movie.player,null);
 assert.deepEqual(calls,['suspend','remove']);assert.deepEqual(states,['still','fallback']);assert.equal(host.dataset.nativeMovieError,'renderer lost');
});

test('removing a still-connected selection tile does not request a fallback atlas',()=>{
 const {manager,item,host,movie}=fixture(),reasons=[];
 Object.assign(item,{image:{style:{}},fallbackElement:{},onFallbackState:(_,reason)=>reasons.push(reason)});
 movie.onState=state=>{item.state=state;manager.showImage(item,false);};
 manager.release(host);
 assert.ok(reasons.length);assert.ok(reasons.every(reason=>reason==='hidden'));
 assert.equal(manager.items.size,0);
});
