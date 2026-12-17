import {test} from 'node:test';
import assert from 'node:assert/strict';
import {M832Meta} from '../www/html5/m832_meta.js';

test('mystery refresh retries after a failed request at the period boundary',()=>{
 let now=10000,calls=0;
 const original=globalThis.performance;
 Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>now}});
 try{
  const panel={data:{mystery:{period:10,next:10,now:10}},mysteryReceived:10000,t(){},load(){calls++;}};
  M832Meta.prototype.countdown.call(panel);assert.equal(calls,1);
  now+=1000;M832Meta.prototype.countdown.call(panel);assert.equal(calls,1);
  now+=5000;M832Meta.prototype.countdown.call(panel);assert.equal(calls,2);
  panel.loading=true;now+=6000;M832Meta.prototype.countdown.call(panel);assert.equal(calls,2);
  panel.loading=false;panel.busy=true;M832Meta.prototype.countdown.call(panel);assert.equal(calls,2);
  panel.busy=false;M832Meta.prototype.countdown.call(panel);assert.equal(calls,3);
 }finally{Object.defineProperty(globalThis,'performance',{configurable:true,value:original});}
});
