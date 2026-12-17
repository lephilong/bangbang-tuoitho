"""Actual Canvas/WebGL native convolution against original Flash source wrappers."""
import sys,json,struct,asyncio,threading,importlib.util
from pathlib import Path
from http.server import ThreadingHTTPServer
from PIL import Image
import numpy as np
from playwright.async_api import async_playwright
import argparse
REPO=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--workspace',type=Path,required=True);parser.add_argument('--prepare',action='store_true');parser.add_argument('--output',type=Path);parser.add_argument('--catalog-file',choices=['m848_native_body_catalog.json','m850_native_body_catalog.json','m851_native_body_catalog.json'],default='m848_native_body_catalog.json');args=parser.parse_args();ROOT=args.workspace.resolve()
sys.path.insert(0,str(REPO/'tests'))
from audit_skill_mask_pixels import tag,read_tags,serialize_place
OUT=args.output.resolve() if args.output else ROOT/'outputs/m848-stone-pixels';OUT.mkdir(parents=True,exist_ok=True)
GRAY=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,0,0,0,1,0]
def prepare():
 cases=[]
 filters=bytes([2,5,3,3])+struct.pack('<2f9f',5,100,-2,-1,-1,0,1,0,1,2,0)+b'\0\0\0\0'+bytes([3,6])+struct.pack('<20f',*GRAY)
 for label,folder in [('m846','m846-skin-pixel-repro'),('m847','m847-complex-pixels')]:
  p=ROOT/'outputs'/folder;entries=json.loads((p/'cases.json').read_bytes())
  for c in entries:
   if c['filter'] is not None or not(c['tick'] in [0,5,19,39] or c['angle']!=0):continue
   # Focus the four old skins on tick5 at all angles, plus source phases.
   if c['tick'] not in [0,5,19,39]:continue
   key=label+'-'+c['key'].rsplit('-',1)[0]+'-stone';raw=(p/(c['key']+'.swf')).read_bytes();d=raw[8:];pos=(5+4*(d[0]>>3)+7)//8;defs=[];controls=[]
   for k,v in read_tags(d,pos+4):
    if k in [26,70,28]:controls.append(tag(k,v))
    elif k not in [0,1]:defs.append(tag(k,v))
   defs.append(tag(39,struct.pack('<HH',60001,1)+b''.join(controls)+tag(1,b'')+tag(0,b'')))
   payload=d[:pos+4]+b''.join(defs)+serialize_place(1,{'char':struct.pack('<H',60001),'matrix':b'\0','filters':filters})+tag(1,b'')+tag(0,b'')
   (OUT/(key+'.swf')).write_bytes(b'FWS'+raw[3:4]+struct.pack('<I',len(payload)+8)+payload)
   cases.append({**c,'key':key,'label':label})
 (OUT/'cases.json').write_text(json.dumps(cases));return cases
HTML='''<!doctype html><style>body{margin:0}#host{width:512px;height:512px}</style><div id="host"></div><script type="module">
import {BattleView} from '/html5/battle_view.js';import {SpriteSurface} from '/html5/sprite_surface.js';import {NativeEffectClock} from '/html5/m83_effect_timeline.js';import {nativeStaticFilter,nativeRenderableFilter} from '/html5/m72_status_presentation.js';
const cases=await(await fetch('/__qa/stone/cases.json')).json(),catalogs={m846:await(await fetch('/html5/m846_skin_effects_catalog.json')).json(),m847:await(await fetch('/html5/m848_native_body_catalog.json')).json()};let surface;const images=new Map();
window.show=async(i,mode)=>{
 if(surface){surface.dispose();if(surface.gl)surface.gl.getExtension('WEBGL_lose_context')?.loseContext();surface=null;}
 const c=cases[i],host=document.querySelector('#host');host.replaceChildren();const d=catalogs[c.label].bindings[c.sourceIndex].derived;
 for(const a of d.assets){if(!images.has(a.url)){const img=new Image();img.src=a.url;await img.decode();images.set(a.url,img);}}
 const canvas=document.createElement('canvas');host.append(canvas);surface=new SpriteSurface(canvas,{forceCanvas:mode==='canvas'});surface.resize(512,512,1);
 const view={width:512,height:512,animationStart:0,camera:{zoom:1},screenPoint:(x,y)=>({x:x+256,y:y+256}),surface,store:{image:a=>images.get(a.url),recordMissing(){}},bodyTimelines:new Map(),nestedBodyStarts:new Map(),effects:{normalClock:new NativeEffectClock()}};view.drawFrame=(...a)=>BattleView.prototype.drawFrame.call(view,...a);
 const pass=nativeRenderableFilter(nativeStaticFilter(2));if(!pass.complete||!pass.convolution)throw Error('Stone convolution not active');let result;
 for(let t=0;t<=c.tick;t++){surface.clear();const draw=alpha=>BattleView.prototype.drawPart.call(view,{kind:'body',format:'swf-derived',source:{},derived:d},0,0,c.angle,false,t*1000/24,null,alpha,{key:'1:1:0',native:{frame:c.bodyFrame-1,generation:1,timeline:{state:'freeze'}}});result=surface.withColorMatrix(pass.matrix,()=>draw(1),{alpha:1,key:'qa',convolution:pass.convolution});}
 if(surface.gl)surface.gl.finish();const copy=document.createElement('canvas');copy.width=copy.height=512;copy.getContext('2d').drawImage(surface.canvas,0,0);host.replaceChildren(copy);
 const stats=surface.colorFilters.snapshot();if(!result.applied||stats.failures||stats.convolutionPasses!==c.tick+1)throw Error('Convolution pass failed');return {backend:surface.backend,result,stats};
};window.ready=true;</script>'''
async def main():
 cases=prepare()
 if '--prepare' in sys.argv:print(json.dumps({'sourceStoneWrappers':len(cases)}));return
 spec=importlib.util.spec_from_file_location('preview',REPO/'tests/preview_lobby_hud.py');preview=importlib.util.module_from_spec(spec);spec.loader.exec_module(preview)
 class Handler(preview.Handler):
  def do_GET(self):
   if self.path=='/qa.html':return self.send(HTML.encode(),'text/html')
   if self.path.startswith('/__qa/stone/'):
    file=OUT/Path(self.path).name
    if file.is_file():return self.send(file.read_bytes(),'application/json' if file.suffix=='.json' else 'application/octet-stream')
   return super().do_GET()
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  async with async_playwright() as p:
   browser=await p.chromium.launch(channel='chrome',headless=True);page=await browser.new_page(viewport={'width':600,'height':600},device_scale_factor=1);errors=[];states=[];page.on('pageerror',lambda e:errors.append(str(e)))
   await page.goto(f'http://127.0.0.1:{server.server_port}/qa.html');await page.wait_for_function('window.ready')
   for i,c in enumerate(cases):
    for mode in ['canvas','webgl']:
     state=await page.evaluate('([i,m])=>show(i,m)',[i,mode]);await page.locator('#host').screenshot(path=str(OUT/(c['key']+'-'+mode+'.png')),omit_background=True);states.append({'key':c['key'],'mode':mode,**state})
    if i%25==0:print(f'HTML5 stone {i+1}/{len(cases)}',flush=True)
   await browser.close();assert not errors,errors
 finally:server.shutdown();server.server_close()
 rows=[]
 for c in cases:
  native=ROOT/'outputs/m848-adobe-medium-filters'/('stone-'+c['key']+'.png')
  a=np.asarray(Image.open(native).convert('RGBA'),float);expected=a[:,:,:3]*a[:,:,3:4]/255+np.array([9,14,18])*(1-a[:,:,3:4]/255);mask=a[:,:,3]>16
  for mode in ['canvas','webgl']:
   b=np.asarray(Image.open(OUT/(c['key']+'-'+mode+'.png')).convert('RGB'),float);diff=np.abs(expected-b);obj=float(diff[mask].mean());whole=float(diff.mean());rows.append({'key':c['key'],'backend':mode,'objectMeanError':obj,'wholeMeanError':whole,'passed':obj<8 and whole<2})
 result={'scope':'Adobe Flash source convolution+gray snapshots versus actual HTML5 source parts; not live match','comparisons':len(rows),'passed':all(r['passed'] for r in rows),'maximumObjectMeanError':max(r['objectMeanError'] for r in rows),'failures':[r for r in rows if not r['passed']],'frames':rows,'pageErrors':errors}
 (OUT/'result.json').write_text(json.dumps(result,indent=2));(OUT/'backends.json').write_text(json.dumps(states,indent=2));print(json.dumps({k:v for k,v in result.items() if k not in ['frames','failures']}));print(json.dumps({'failureCount':len(result['failures']),'firstFailures':result['failures'][:4]}));assert result['passed']
if __name__=='__main__':
 HTML=HTML.replace('m848_native_body_catalog.json',args.catalog_file)
 asyncio.run(main())
