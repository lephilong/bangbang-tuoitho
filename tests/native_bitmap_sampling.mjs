import test from 'node:test';
import assert from 'node:assert/strict';
import {BattleView} from '../www/html5/battle_view.js';
import {SpriteSurface} from '../www/html5/sprite_surface.js';
import fs from 'node:fs';
import {createHash} from 'node:crypto';

function capture({fill=0x41,angle=225,zoom=1,scale=1,ratio=1,placement=null}={}){
  const surface=Object.assign(Object.create(SpriteSurface.prototype),{
    transform:{scale,x:0,y:0},pixelRatio:ratio,groupCapture:[],lost:false});
  const frame={sx:1,sy:1,w:200,h:200,offsetX:-100,offsetY:-100,sourceFillType:fill};
  const view={width:600,height:600,camera:{zoom},surface,
    store:{image:()=>({width:202,height:202})},screenPoint:(x,y)=>({x,y})};
  assert.equal(BattleView.prototype.drawFrame.call(view,{},frame,300,300,angle*Math.PI/180,1,placement),true);
  return surface.groupCapture[0].options;
}

test('original bitmap crop follows native Flash diagonal phase without moving the quad',()=>{
  // Adobe phase probe: unit rotation 225 degrees, clipped bitmap fills.
  for(const fill of [0x41,0x43]){
    const o=capture({fill});
    assert.ok(Math.abs(o.sx-1.5)<1e-6);
    assert.ok(Math.abs(o.sy-(1.5-Math.SQRT1_2))<1e-6);
    assert.equal(o.x,300);assert.equal(o.y,300);assert.equal(o.width,200);assert.equal(o.height,200);
    assert.equal(o.bitmapSmoothing===false,fill===0x43);
  }
});

test('sampling gate uses combined backing-pixel scale, preserving unaudited transforms and legacy assets',()=>{
  for(const options of [{fill:undefined},{fill:0},{fill:0x40},{fill:0x42},{zoom:1.2},{scale:1.1},{ratio:2},
    {placement:{preserveMatrix:true,a:1,b:.2,c:0,d:1}},
    {placement:{preserveMatrix:true,a:-1,b:0,c:0,d:1}}]){
    const o=capture(options.fill===undefined&&'fill' in options?{fill:null}:options);
    assert.equal(o.sx,1);assert.equal(o.sy,1);
  }
  const o=capture({zoom:.5,ratio:2});assert.ok(Math.abs(o.sx-1.5)<1e-6);
  for(const angle of [0,90,180,270]){
    const o=capture({angle});assert.ok(Math.abs(o.sx-1)<1e-6);assert.ok(Math.abs(o.sy-1)<1e-6);
  }
});

test('filter capture stores the correction once and leaves the source descriptor immutable',()=>{
  const o=capture();assert.ok(o.sx>1);
  const before=structuredClone(o);let replay;
  const s=Object.assign(Object.create(SpriteSurface.prototype),{gl:null,drawCalls:0,context:{
    save(){},restore(){},translate(){},transform(){},scale(){},
    drawImage(_image,...args){replay=args;}}});
  s.drawTransformed({},o);
  assert.equal(replay[0],o.sx);assert.equal(replay[1],o.sy);assert.deepEqual(o,before);
});

test('real draw submission selects the 64 source texels recorded by independent Adobe phase controls',()=>{
  const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/m849/native_phase.json',import.meta.url)));
  for(const c of fixture.cases){
    const o=capture({fill:0x43,angle:c.angle});
    const [a,b,z,d]=o.matrix,det=a*d-b*z;
    for(const sample of c.samples){
      const dx=sample.pixel[0]+.5-256,dy=sample.pixel[1]+.5-256;
      const selected=[Math.floor((d*dx-z*dy)/det+100+o.sx-1+1e-9),
        Math.floor((-b*dx+a*dy)/det+100+o.sy-1+1e-9)];
      assert.deepEqual(selected,sample.source,`${c.angle} degrees at ${sample.pixel}`);
    }
  }
});

test('native source image fixtures remain hash-bound RGBA captures',()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('./fixtures/m849/cases.json',import.meta.url)));
  assert.equal(manifest.cases.length,4);
  for(const c of manifest.cases){
    const png=fs.readFileSync(new URL('./fixtures/m849/'+c.file,import.meta.url));
    assert.equal(createHash('sha256').update(png).digest('hex'),c.sha256);
    assert.equal(png.readUInt32BE(16),512);assert.equal(png.readUInt32BE(20),512);
  }
});
