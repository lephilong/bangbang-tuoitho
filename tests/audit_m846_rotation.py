"""Read-only QA: original root placements, component rotation and filters."""
import argparse,asyncio,hashlib,importlib.util,json,math,struct,sys,threading
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.async_api import async_playwright
REPO=Path(__file__).resolve().parent.parent
SOURCE_ROOT=REPO/'.work/m846/source'
OUT=REPO/'.work/m846/rotation-audit'
sys.path.insert(0,str(REPO/'tests'))
import audit_complex_body as original
from audit_skill_mask_pixels import read_tags,tag,place,serialize_place
original.SOURCE_ROOT=SOURCE_ROOT
VP=original.VP

def matrix(a,b,c,d,x,y):
    bits=''
    def signed(values):
        n=max(abs(v).bit_length()+1 for v in values)
        return format(n,'05b')+''.join(format(v&((1<<n)-1),f'0{n}b') for v in values)
    if a!=1 or d!=1:bits+='1'+signed([round(a*65536),round(d*65536)])
    else:bits+='0'
    if b or c:bits+='1'+signed([round(b*65536),round(c*65536)])
    else:bits+='0'
    bits+=signed([round(x*20),round(y*20)]);bits+='0'*((-len(bits))%8)
    return int(bits,2).to_bytes(len(bits)//8,'big')

def rotated(raw,angle,shadow_only=False,filter_matrix=None):
    # Input is an audited, script-free frozen source wrapper, not replacement art.
    data=raw[8:];pos=(5+4*(data[0]>>3)+7)//8;defs=[];controls=[]
    for kind,p in read_tags(data,pos+4):
        if kind in (26,70):
            depth,move,f=place(kind,p)
            if shadow_only and depth!=1:continue
            x,y=(10,9) if depth==1 else (0,0)
            f['matrix']=matrix(math.cos(angle),math.sin(angle),-math.sin(angle),math.cos(angle),x,y)
            controls.append(serialize_place(depth,f))
        elif kind not in (0,1):defs.append(tag(kind,p))
    if filter_matrix:
        defs.append(tag(39,struct.pack('<HH',60000,1)+b''.join(controls)+tag(1,b'')+tag(0,b'')))
        controls=[serialize_place(1,{'char':struct.pack('<H',60000),'matrix':b'\0','filters':bytes([1,6])+struct.pack('<20f',*filter_matrix)})]
    body=data[:pos+2]+struct.pack('<H',1)+b''.join(defs+controls)+tag(1,b'')+tag(0,b'')
    return b'FWS'+raw[3:4]+struct.pack('<I',len(body)+8)+body

HTML='''<!doctype html><meta charset="utf-8"><style>body{margin:0;background:transparent}#host{width:240px;height:240px}</style><div id="host"></div>
<script type="module">
import {loadLocalRuffleRuntime,destroyLocalRufflePlayer} from '/html5/m82_swf_player.js';
import {BattleView} from '/html5/battle_view.js';
import {NativeEffectClock} from '/html5/m83_effect_timeline.js';
import {SpriteSurface} from '/html5/sprite_surface.js';
const cases=await(await fetch('/__qa/rotation/cases.json')).json();let player,surface;
window.showCase=async(i,mode)=>{
 if(player){destroyLocalRufflePlayer(player);player=null;}
 if(surface){surface.dispose();if(surface.gl)surface.gl.getExtension('WEBGL_lose_context')?.loseContext();surface=null;}
 const c=cases[i],host=document.querySelector('#host');host.replaceChildren();
 if(mode==='native'){
  const runtime=await loadLocalRuffleRuntime();player=runtime.createPlayer();host.append(player);Object.assign(player.style,{display:'block',width:'240px',height:'240px'});
  const data=await(await fetch('/__qa/rotation/'+c.key+'.swf')).arrayBuffer();await player.ruffle(1).load({data,swfFileName:c.key+'.swf',autoplay:'on',unmuteOverlay:'hidden',splashScreen:false,contextMenu:'off',allowScriptAccess:false,allowNetworking:'none',openUrlMode:'deny',wmode:'transparent',letterbox:'off',scale:'showAll',salign:'LT',forceScale:true,forceAlign:true,logLevel:'error'});
  await new Promise(r=>setTimeout(r,150));return;
 }
 const d=(await(await fetch('/html5/m846_groot_rotation_catalog.json')).json()).derived,images=new Map();
 for(const l of d.layers){if(c.shadowOnly&&l.name!=='shadow')continue;for(const a of l.assets){const img=new Image();img.src=a.url;await img.decode();images.set(a.url,img);}}
 const canvas=document.createElement('canvas');host.append(canvas);surface=new SpriteSurface(canvas,{forceCanvas:mode==='canvas'});surface.resize(240,240,1);
 const view={width:240,height:240,animationStart:0,camera:{zoom:1},screenPoint:(x,y)=>({x:x+120,y:y+110}),surface,store:{image:a=>images.get(a.url),requestImage(){},recordMissing(){}},bodyTimelines:new Map(),nestedBodyStarts:new Map(),effects:{normalClock:new NativeEffectClock()}};
 view.drawFrame=(...args)=>BattleView.prototype.drawFrame.call(view,...args);let result;
 for(let t=0;t<=c.tick;t++){
  surface.clear();const draw=alpha=>{result=BattleView.prototype.drawPart.call(view,{kind:'body',format:'swf-derived',source:{},derived:d},0,0,c.angle,false,t*1000/24,null,alpha,{key:'1:1:0',native:{frame:c.bodyFrame-1,generation:1,timeline:{state:'freeze'}}});};
  if(c.filter)surface.withColorMatrix(c.filter,()=>draw(1),{alpha:1,key:'qa'});else draw(1);
 }
 if(surface.gl)surface.gl.finish();const copy=document.createElement('canvas');copy.width=240;copy.height=240;copy.getContext('2d').drawImage(surface.canvas,0,0);host.replaceChildren(copy);
 return {backend:surface.backend,filter:surface.filterStats?.(),result};
};window.qaReady=true;
</script>'''

def prepare():
    raw=original.source_bytes('zh_CN/tank/body/shuren_pf01_body.swf',original.BODY_SHA,'/rez/zh_CN/tank/body/044013ae110afec96d6ffc3488a96e8a.swf')
    cases=[]
    for degrees in [0,45,90,135,180,225,270,315]:
        angle=degrees*math.pi/180;key='shadow-'+str(degrees)
        (OUT/(key+'.swf')).write_bytes(rotated(original.wrapper(raw,1,0),angle,True))
        cases.append({'key':key,'angle':angle,'bodyFrame':1,'tick':0,'shadowOnly':True,'filter':None})
    filters={'none':None,'freeze':[.3086,.6094,.082,-.5,0,.3086,.6094,.082,-.1,20,.3086,.6094,.082,.1,30,0,0,0,1,0],
      'golden':[1,0,0,0,107,0,1,0,0,73,0,0,1,0,-111,0,0,0,1,0]}
    for name,color_filter in filters.items():
        for degrees in [0,45,90,135,180,225,270,315]:
            angle=degrees*math.pi/180;key=f'body-{name}-{degrees}'
            (OUT/(key+'.swf')).write_bytes(rotated(original.wrapper(raw,40,12),angle,False,color_filter))
            cases.append({'key':key,'angle':angle,'bodyFrame':40,'tick':12,'shadowOnly':False,'filter':color_filter})
    (OUT/'cases.json').write_text(json.dumps(cases))
    return cases

async def main():
    cases=prepare();spec=importlib.util.spec_from_file_location('preview',REPO/'tests/preview_lobby_hud.py');preview=importlib.util.module_from_spec(spec);spec.loader.exec_module(preview)
    class Handler(preview.Handler):
        def do_GET(self):
            path=self.path.split('?')[0]
            if path=='/__qa/rotation.html':return self.send(HTML.encode(),'text/html')
            if path.startswith('/__qa/rotation/'):
                p=OUT/Path(path).name
                if p.is_file():return self.send(p.read_bytes(),'application/json' if p.suffix=='.json' else 'application/octet-stream')
            return super().do_GET()
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        async with async_playwright() as p:
            browser=await p.chromium.launch(channel='chrome',headless=True);page=await browser.new_page(viewport={'width':400,'height':400},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            await page.goto(f'http://127.0.0.1:{server.server_port}/__qa/rotation.html');await page.wait_for_function('window.qaReady',timeout=90000)
            states=[]
            for i,c in enumerate(cases):
                for mode in ['native','canvas','webgl']:
                    state=await page.evaluate('([i,m])=>showCase(i,m)',[i,mode]);await page.locator('#host').screenshot(path=str(OUT/f'{c["key"]}-{mode}.png'),omit_background=True)
                    if state:states.append({'key':c['key'],'mode':mode,**state})
                if i%8==0:print(f'{i+1}/{len(cases)} '+c['key'],flush=True)
            (OUT/'backends.json').write_text(json.dumps(states,indent=2));await browser.close();assert not errors,errors
    finally:server.shutdown();server.server_close()
    from PIL import Image
    import numpy as np
    rows=[];yy,xx=np.indices((240,240))
    for c in cases:
        a=np.asarray(Image.open(OUT/(c['key']+'-native.png')).convert('RGBA'),float);expected=a[:,:,:3]*a[:,:,3:4]/255+np.array([9,14,18])*(1-a[:,:,3:4]/255)
        for mode in ['canvas','webgl']:
            b=np.asarray(Image.open(OUT/(c['key']+'-'+mode+'.png')).convert('RGB'),float)
            def center(im):
                weight=np.maximum(0,np.array([9,14,18])-im).sum(axis=2);return [float((xx*weight).sum()/weight.sum()),float((yy*weight).sum()/weight.sum())]
            if c['shadowOnly']:
                n,r=center(expected),center(b);distance=math.hypot(n[0]-r[0],n[1]-r[1]);rows.append({'key':c['key'],'backend':mode,'nativeCenter':n,'htmlCenter':r,'centerError':distance,'passed':distance<1})
            else:
                diff=abs(expected-b);obj=a[:,:,3]>16;error=float(diff[obj].mean());whole=float(diff.mean())
                rows.append({'key':c['key'],'backend':mode,'objectMeanError':error,'wholeMeanError':whole,'passed':error<8 and whole<2})
    (OUT/'result.json').write_text(json.dumps(rows,indent=2));print(json.dumps({'cases':len(rows),'passed':all(r['passed'] for r in rows),'maximumShadowCenterError':max(r.get('centerError',0) for r in rows),'maximumObjectMeanError':max(r.get('objectMeanError',0) for r in rows),'failures':[r for r in rows if not r['passed']]}));assert all(r['passed'] for r in rows),'Rotation/filter differs from the frozen native display list'

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--source-root',type=Path,default=SOURCE_ROOT);parser.add_argument('--output',type=Path,default=OUT)
    args=parser.parse_args();SOURCE_ROOT=args.source_root.resolve();original.SOURCE_ROOT=SOURCE_ROOT;OUT=args.output.resolve();OUT.mkdir(parents=True,exist_ok=True)
    asyncio.run(main())
