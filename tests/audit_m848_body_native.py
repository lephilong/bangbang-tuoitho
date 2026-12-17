"""Native frozen display lists versus the actual source-depth compositor."""
import sys,json,struct,zlib,hashlib,math,asyncio,threading,importlib.util
from pathlib import Path
from http.server import ThreadingHTTPServer
from PIL import Image
import numpy as np
from playwright.async_api import async_playwright
from build_m847_complex import REPO,SPECS
import argparse
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--workspace',type=Path,required=True);parser.add_argument('--full',action='store_true');parser.add_argument('--output',type=Path);parser.add_argument('--catalog-file',choices=['m848_native_body_catalog.json','m850_native_body_catalog.json','m851_native_body_catalog.json'],default='m848_native_body_catalog.json');args=parser.parse_args();TASK=args.workspace.resolve();SOURCE=TASK/'work/remaining-native-source'
sys.path.insert(0,str(REPO/'tests'))
from audit_complex_body import snapshot
from audit_skill_mask_pixels import rect,read_tags,place
from extract_m846_bitmaps import matrix
from audit_m846_skin_pixels import transform,FILTERS
OUT=args.output.resolve() if args.output else TASK/'outputs/m848-body-medium-pixels';OUT.mkdir(parents=True,exist_ok=True)
FULL='--full' in sys.argv
def prepare():
 catalog=json.loads((REPO/'www/html5'/args.catalog_file).read_bytes());cases=[]
 for index,b in enumerate(catalog['bindings']):
  raw=(SOURCE/(b['sha256']+'.swf')).read_bytes();assert hashlib.sha256(raw).hexdigest()==b['sha256']
  d=zlib.decompress(raw[8:]) if raw[:3]==b'CWS' else raw[8:];pos=(5+4*(d[0]>>3)+7)//8;tags=list(read_tags(d,pos+4))
  counts={struct.unpack_from('<H',p)[0]:struct.unpack_from('<H',p,2)[0] for k,p in tags if k==39}
  placements={}
  for k,p in tags:
   if k in [26,70]:
    _,_,f=place(k,p);placements[f['name'].rstrip(b'\0').decode()]=matrix(f.get('matrix',b'\0'),0)[0]
  states=[(1,t,0,'none') for t in (range(50) if FULL else [0,5,19,39,49])]
  states += [(min(8,b['bodyFrames']),5,r,name) for r in ([0,45,90,135,180,225,270,315] if FULL else [45,90]) for name in FILTERS]
  if FULL:states += [(f,11,0,'none') for f in range(1,b['bodyFrames']+1)]
  for body,tick,degrees,name in states:
   key=f's{index}-b{body}-t{tick}-r{degrees}-{name}'
   if any(c['key']==key for c in cases):continue
   overrides={sid:tick%count+1 for sid,count in counts.items()};overrides[b['bodyClip']]=body;overrides[3]=body if counts[3]>1 else 1
   payload=rect([-256,256,-256,256])+d[pos:pos+2]+struct.pack('<H',1)+snapshot(tags,1,overrides)
   frozen=b'FWS'+raw[3:4]+struct.pack('<I',len(payload)+8)+payload
   (OUT/(key+'.swf')).write_bytes(transform(frozen,degrees*math.pi/180,placements,FILTERS[name]))
   cases.append({'key':key,'sourceIndex':index,'bodyFrame':body,'tick':tick,'angle':degrees*math.pi/180,'filter':FILTERS[name]})
 (OUT/'cases.json').write_text(json.dumps(cases));return cases
HTML='''<!doctype html><style>body{margin:0}#host{width:512px;height:512px}</style><div id="host"></div><script type="module">
import {loadLocalRuffleRuntime,destroyLocalRufflePlayer} from '/html5/m82_swf_player.js';
import {BattleView} from '/html5/battle_view.js';import {SpriteSurface} from '/html5/sprite_surface.js';import {NativeEffectClock} from '/html5/m83_effect_timeline.js';
const cases=await(await fetch('/__qa/pixels/cases.json')).json(),catalog=await(await fetch('/html5/m848_native_body_catalog.json')).json();let player,surface;const images=new Map();
window.show=async(i,mode)=>{
 if(player){destroyLocalRufflePlayer(player);player=null;}if(surface){surface.dispose();if(surface.gl)surface.gl.getExtension('WEBGL_lose_context')?.loseContext();surface=null;}
 const c=cases[i],host=document.querySelector('#host');host.replaceChildren();
 if(mode==='native'){
  player=(await loadLocalRuffleRuntime()).createPlayer();host.append(player);player.style.width=player.style.height='512px';await player.ruffle(1).load({data:await(await fetch('/__qa/pixels/'+c.key+'.swf')).arrayBuffer(),swfFileName:c.key+'.swf',autoplay:'on',unmuteOverlay:'hidden',splashScreen:false,contextMenu:'off',allowScriptAccess:false,allowNetworking:'none',openUrlMode:'deny',wmode:'transparent',letterbox:'off',scale:'showAll',salign:'LT',forceScale:true,forceAlign:true,logLevel:'error'});await new Promise(r=>setTimeout(r,80));return;
 }
 const d=catalog.bindings[c.sourceIndex].derived;
 for(const a of d.assets){if(!images.has(a.url)){const img=new Image();img.src=a.url;await img.decode();images.set(a.url,img);}}
 const canvas=document.createElement('canvas');host.append(canvas);surface=new SpriteSurface(canvas,{forceCanvas:mode!=='webgl'});surface.resize(512,512,1);
 const view={width:512,height:512,animationStart:0,camera:{zoom:1},screenPoint:(x,y)=>({x:x+256,y:y+256}),surface,store:{image:a=>images.get(a.url),recordMissing(){}},bodyTimelines:new Map(),nestedBodyStarts:new Map(),effects:{normalClock:new NativeEffectClock()}};view.drawFrame=(...a)=>BattleView.prototype.drawFrame.call(view,...a);
 let result;
 for(let t=0;t<=c.tick;t++){surface.clear();const draw=alpha=>{result=BattleView.prototype.drawPart.call(view,{kind:'body',format:'swf-derived',source:{},derived:d},0,0,c.angle,false,t*1000/24,null,alpha,{key:'1:1:0',native:{frame:c.bodyFrame-1,generation:1,timeline:{state:'freeze'}}});};if(c.filter)surface.withColorMatrix(c.filter,()=>draw(1),{alpha:1,key:'qa'});else draw(1);}
 if(surface.gl)surface.gl.finish();const copy=document.createElement('canvas');copy.width=copy.height=512;copy.getContext('2d').drawImage(surface.canvas,0,0);host.replaceChildren(copy);return {backend:surface.backend,result};
};window.ready=true;</script>'''
async def main():
 cases=prepare()
 spec=importlib.util.spec_from_file_location('preview',REPO/'tests/preview_lobby_hud.py');preview=importlib.util.module_from_spec(spec);spec.loader.exec_module(preview)
 class Handler(preview.Handler):
  def do_GET(self):
   path=self.path.split('?')[0]
   if path=='/qa.html':return self.send(HTML.encode(),'text/html')
   if path.startswith('/__qa/pixels/'):
    file=OUT/Path(path).name
    if file.is_file():return self.send(file.read_bytes(),'application/json' if file.suffix=='.json' else 'application/octet-stream')
   return super().do_GET()
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  async with async_playwright() as p:
   browser=await p.chromium.launch(channel='chrome',headless=True);page=await browser.new_page(viewport={'width':600,'height':600},device_scale_factor=1);errors=[];states=[];page.on('pageerror',lambda e:errors.append(str(e)))
   await page.goto(f'http://127.0.0.1:{server.server_port}/qa.html');await page.wait_for_function('window.ready',timeout=90000)
   for i,c in enumerate(cases):
    for mode in ['canvas','webgl']:
     state=await page.evaluate('([i,m])=>show(i,m)',[i,mode]);await page.locator('#host').screenshot(path=str(OUT/f'{c["key"]}-{mode}.png'),omit_background=True)
     if state:assert state['backend']==('WebGL' if mode=='webgl' else 'Canvas2D');states.append({'key':c['key'],'mode':mode,**state})
    if i%25==0:print(f'{i+1}/{len(cases)}',flush=True)
   await browser.close();assert not errors,errors
 finally:server.shutdown();server.server_close()
 rows=[]
 for c in cases:
  a=np.asarray(Image.open(TASK/'outputs/m848-adobe-medium-filters'/('m847-'+c['key']+'.png')).convert('RGBA'),float);expected=a[:,:,:3]*a[:,:,3:4]/255+np.array([9,14,18])*(1-a[:,:,3:4]/255);mask=a[:,:,3]>16
  for mode in ['canvas','webgl']:
   b=np.asarray(Image.open(OUT/(c['key']+'-'+mode+'.png')).convert('RGB'),float);diff=np.abs(expected-b);obj=float(diff[mask].mean());whole=float(diff.mean())
   rows.append({'key':c['key'],'backend':mode,'objectMeanError':obj,'wholeMeanError':whole,'passed':obj<8 and whole<2})
 result={'scope':'Adobe Flash 32.0.0.465 MEDIUM runtime transforms/filters versus actual source-depth compositor; not live match','passed':all(r['passed'] for r in rows),'comparisons':len(rows),'maximumObjectMeanError':max(r['objectMeanError'] for r in rows),'failures':[r for r in rows if not r['passed']],'frames':rows,'pageErrors':errors}
 (OUT/'result.json').write_text(json.dumps(result,indent=2));print(json.dumps({k:v for k,v in result.items() if k not in ['frames','failures']}));print(json.dumps({'firstFailures':result['failures'][:6]}))
 assert result['passed']
if __name__=='__main__':
 HTML=HTML.replace('m848_native_body_catalog.json',args.catalog_file)
 asyncio.run(main())
