import test from 'node:test';
import assert from 'node:assert/strict';
import {RenderFrameRate} from '../www/html5/m824_runtime_metrics.js';
test('the HUD reports the completed render cadence rather than a fixed FPS',()=>{
  for(const rate of [24,30,60,144]){const meter=new RenderFrameRate();for(let n=0;n<=rate*2;n++)meter.sample(n*1000/rate);assert.equal(meter.value,rate);}
});
test('a resumed tab starts a fresh measurement and duplicate timestamps are ignored',()=>{
  const meter=new RenderFrameRate();for(let n=0;n<=60;n++)meter.sample(n*1000/60);
  assert.equal(meter.sample(1000),60);assert.equal(meter.sample(5000),null);assert.equal(meter.sample(5000),null);
  for(let n=1;n<=30;n++)meter.sample(5000+n*1000/30);assert.equal(meter.value,30);
});
test('the recent measurement follows a real slowdown without retaining an entire match',()=>{
  const meter=new RenderFrameRate();for(let n=0;n<=120;n++)meter.sample(n*1000/60);
  for(let n=1;n<=60;n++)meter.sample(2000+n*1000/30);
  assert.equal(meter.value,30);assert.ok(meter.times.length<=32);meter.reset();assert.equal(meter.value,null);
});
