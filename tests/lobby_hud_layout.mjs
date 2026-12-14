import assert from 'node:assert/strict';
import test from 'node:test';
import {fitNativeViewport,clientToStage} from '../www/html5/m814_viewport.js';
import {flashOutsideLayout} from '../www/html5/m83_flash_layout.js';
import {RoboCamera} from '../www/html5/m7_robo_camera.js';

const sizes=[[1280,800],[1366,768],[1024,768],[1000,600],[1920,1080],[2560,1080],[844,390],[508,848],[390,844],[320,568]];
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,`${actual} != ${expected}`);
for(const [width,height] of sizes){
  test(`complete native battle frame fits ${width}×${height}`,()=>{
    const frame=fitNativeViewport(width,height);
    assert.ok(frame.scale>0&&frame.scale<=1);
    assert.ok(frame.width>=1000&&frame.height>=600);
    assert.ok(frame.x>=0&&frame.y>=0);
    assert.ok(frame.x+frame.width*frame.scale<=width+1e-7);
    assert.ok(frame.y+frame.height*frame.scale<=height+1e-7);
    if(width>=1000&&height>=600){assert.equal(frame.scale,1);assert.equal(frame.width,width);assert.equal(frame.height,height);}
    const bounds={left:frame.x,top:frame.y,width:frame.width*frame.scale,height:frame.height*frame.scale};
    for(const [x,y] of [[0,0],[frame.width/2,frame.height/2],[frame.width-1,frame.height-1],[173,321]]){
      const input=clientToStage(bounds.left+x*frame.scale,bounds.top+y*frame.scale,bounds,frame.width,frame.height);
      close(input.x,x);close(input.y,y);
    }
    const camera=new RoboCamera({stageWidth:frame.width,stageHeight:frame.height,mapWidth:2400,mapHeight:2400});
    const state=camera.follow(1280,1260);assert.equal(state.zoom,1);
    assert.ok(state.beginX>=0&&state.beginY>=0);
  });
  test(`lobby footer and modal corners fit ${width}×${height}`,()=>{
    for(const panel of [{width:1000,height:600},{width:1020,height:620},{width:1018,height:618}]){
      const layout=flashOutsideLayout(width,height,panel);
      for(const rect of [layout.panel,layout.menu]){
        assert.ok(layout.x+rect.x*layout.scale>=-1e-7);
        assert.ok(layout.y+rect.y*layout.scale>=-1e-7);
        assert.ok(layout.x+(rect.x+rect.width)*layout.scale<=width+1e-7);
        assert.ok(layout.y+(rect.y+rect.height)*layout.scale<=height+1e-7);
      }
    }
  });
}
