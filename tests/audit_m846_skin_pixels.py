"""Original source snapshots versus the deployed independent-effect compositor."""
import argparse,asyncio,hashlib,importlib.util,json,math,struct,sys,threading
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.async_api import async_playwright
from PIL import Image
import numpy as np
REPO=Path(__file__).resolve().parent.parent
SOURCE_ROOT=REPO/'.work/m846/source'
from extract_m846_bitmaps import SPECS
from audit_m846_rotation import matrix
from audit_complex_body import snapshot
import urllib.request,zlib
from audit_skill_mask_pixels import rect
def wrapper(raw,spec,body_frame,effect_frame):
    d=zlib.decompress(raw[8:]) if raw[:3]==b'CWS' else raw[8:];pos=(5+4*(d[0]>>3)+7)//8
    payload=rect([-256,256,-256,256])+d[pos:pos+2]+struct.pack('<H',1)+snapshot(read_tags(d,pos+4),1,{spec[1]:body_frame,spec[2]:effect_frame})
    return b'FWS'+raw[3:4]+struct.pack('<I',len(payload)+8)+payload
from audit_skill_mask_pixels import read_tags,tag,place,serialize_place
OUT=REPO/'.work/m846/skin-pixel-audit'
NATIVE=None
FILTERS={'none':None,'freeze':[.3086,.6094,.082,-.5,0,.3086,.6094,.082,-.1,20,.3086,.6094,.082,.1,30,0,0,0,1,0],
  'golden':[1,0,0,0,107,0,1,0,0,73,0,0,1,0,-111,0,0,0,1,0]}

def transform(frozen,angle,placements,color_filter):
    d=frozen[8:];pos=(5+4*(d[0]>>3)+7)//8;defs=[];controls=[]
    for kind,p in read_tags(d,pos+4):
        if kind in (26,70):
            depth,move,f=place(kind,p);name=f['name'].rstrip(b'\0').decode();m=placements[name]
            assert m['a']==m['d']==1 and m['b']==m['c']==0
            f['matrix']=matrix(math.cos(angle),math.sin(angle),-math.sin(angle),math.cos(angle),m['x'],m['y']);controls.append(serialize_place(depth,f))
        elif kind not in (0,1):defs.append(tag(kind,p))
    if color_filter:
        defs.append(tag(39,struct.pack('<HH',60000,1)+b''.join(controls)+tag(1,b'')+tag(0,b'')))
        controls=[serialize_place(1,{'char':struct.pack('<H',60000),'matrix':b'\0','filters':bytes([1,6])+struct.pack('<20f',*color_filter)})]
    payload=d[:pos+2]+struct.pack('<H',1)+b''.join(defs+controls)+tag(1,b'')+tag(0,b'')
    return b'FWS'+frozen[3:4]+struct.pack('<I',len(payload)+8)+payload

def prepare():
    rows=json.loads((REPO/'tests/fixtures/m846_legacy_parts.json').read_text(encoding='utf-8'));cases=[]
    for index,spec in enumerate(SPECS):
        row=next(r for r in rows if r['name']==spec[0]);file=SOURCE_ROOT/(row['part']['source']['sha256']+'.swf')
        if not file.is_file():
            SOURCE_ROOT.mkdir(parents=True,exist_ok=True);request=urllib.request.Request('https://bangbang.goltong.io.vn'+row['part']['source']['url'],headers={'User-Agent':'Mozilla/5.0','Referer':'https://bangbang.goltong.io.vn/html5/'})
            with urllib.request.urlopen(request,timeout=35) as response:file.write_bytes(response.read())
        raw=file.read_bytes();assert hashlib.sha256(raw).hexdigest()==row['part']['source']['sha256']
        placements={l['name']:l['placement'] for l in row['part']['derived']['layers']}
        entries=[(1,t,0,'none') for t in range(spec[4])]
        entries += [(min(8,spec[3]),min(5,spec[4]-1),degree,name) for degree in [0,45,90,135,180,225,270,315] for name in FILTERS]
        for body,tick,degrees,name in entries:
            key=f's{index}-b{body}-t{tick}-r{degrees}-{name}';angle=degrees*math.pi/180
            (OUT/(key+'.swf')).write_bytes(transform(wrapper(raw,spec,body,tick+1),angle,placements,FILTERS[name]))
            cases.append({'key':key,'sourceIndex':index,'bodyFrame':body,'tick':tick,'angle':angle,'filter':FILTERS[name]})
    cases=list({c['key']:c for c in cases}.values())
    (OUT/'cases.json').write_text(json.dumps(cases));(OUT/'legacy.json').write_text(json.dumps(rows))
    return cases

HTML='''<!doctype html><style>body{margin:0}#host{width:512px;height:512px}</style><div id="host"></div><script type="module">
import {loadLocalRuffleRuntime,destroyLocalRufflePlayer} from '/html5/m82_swf_player.js';import {BattleView} from '/html5/battle_view.js';import {SpriteSurface} from '/html5/sprite_surface.js';import {NativeEffectClock} from '/html5/m83_effect_timeline.js';
const cases=await(await fetch('/__qa/extra-pixels/cases.json')).json(),catalog=await(await fetch('/html5/m846_skin_effects_catalog.json')).json(),legacy=await(await fetch('/__qa/extra-pixels/legacy.json')).json();let player,surface;const images=new Map();
window.show=async(i,mode)=>{
 if(player){destroyLocalRufflePlayer(player);player=null;}if(surface){surface.dispose();if(surface.gl)surface.gl.getExtension('WEBGL_lose_context')?.loseContext();surface=null;}
 const c=cases[i],host=document.querySelector('#host');host.replaceChildren();
 if(mode==='native'){
  player=(await loadLocalRuffleRuntime()).createPlayer();host.append(player);player.style.width='512px';player.style.height='512px';await player.ruffle(1).load({data:await(await fetch('/__qa/extra-pixels/'+c.key+'.swf')).arrayBuffer(),swfFileName:c.key+'.swf',autoplay:'on',unmuteOverlay:'hidden',splashScreen:false,contextMenu:'off',allowScriptAccess:false,allowNetworking:'none',openUrlMode:'deny',wmode:'transparent',letterbox:'off',scale:'showAll',salign:'LT',forceScale:true,forceAlign:true,logLevel:'error'});await new Promise(r=>setTimeout(r,100));return;
 }
 const d=mode==='legacy'?legacy[c.sourceIndex].part.derived:catalog.bindings[c.sourceIndex].derived;
 for(const l of d.layers)for(const a of l.assets||[l.asset]){if(!images.has(a.url)){const img=new Image();img.src=a.url;await img.decode();images.set(a.url,img);}}
 const canvas=document.createElement('canvas');host.append(canvas);surface=new SpriteSurface(canvas,{forceCanvas:mode!=='webgl'});surface.resize(512,512,1);
 const view={width:512,height:512,animationStart:0,camera:{zoom:1},screenPoint:(x,y)=>({x:x+256,y:y+256}),surface,store:{image:a=>images.get(a.url),recordMissing(){}},bodyTimelines:new Map(),nestedBodyStarts:new Map(),effects:{normalClock:new NativeEffectClock()}};view.drawFrame=(...a)=>BattleView.prototype.drawFrame.call(view,...a);
 let result;
 for(let t=0;t<=c.tick;t++){surface.clear();const draw=alpha=>{result=BattleView.prototype.drawPart.call(view,{kind:'body',format:'swf-derived',source:{},derived:d},0,0,c.angle,false,t*1000/24,null,alpha,{key:'1:1:0',native:{frame:c.bodyFrame-1,generation:1,timeline:{state:'freeze'}}});};if(c.filter)surface.withColorMatrix(c.filter,()=>draw(1),{alpha:1,key:'qa'});else draw(1);}
 if(surface.gl)surface.gl.finish();const copy=document.createElement('canvas');copy.width=512;copy.height=512;copy.getContext('2d').drawImage(surface.canvas,0,0);host.replaceChildren(copy);return {backend:surface.backend,result};
};window.ready=true;</script>'''

async def main():
    cases=prepare();spec=importlib.util.spec_from_file_location('preview',REPO/'tests/preview_lobby_hud.py');preview=importlib.util.module_from_spec(spec);spec.loader.exec_module(preview)
    class Handler(preview.Handler):
        def do_GET(self):
            path=self.path.split('?')[0]
            if path=='/__qa/extra-pixels.html':return self.send(HTML.encode(),'text/html')
            if path.startswith('/__qa/extra-pixels/'):
                file=OUT/Path(path).name
                if file.is_file():return self.send(file.read_bytes(),'application/json' if file.suffix=='.json' else 'application/octet-stream')
            return super().do_GET()
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        async with async_playwright() as p:
            browser=await p.chromium.launch(channel='chrome',headless=True);page=await browser.new_page(viewport={'width':600,'height':600},device_scale_factor=1);errors=[];states=[];page.on('pageerror',lambda e:errors.append(str(e)))
            await page.goto(f'http://127.0.0.1:{server.server_port}/__qa/extra-pixels.html');await page.wait_for_function('window.ready',timeout=90000)
            for i,c in enumerate(cases):
                modes=['canvas','webgl'] if NATIVE else ['native','canvas','webgl']
                if c['bodyFrame']==1 and c['angle']==0 and c['filter'] is None and c['tick'] in [0,5]:modes+=['legacy']
                for mode in modes:
                    state=await page.evaluate('([i,m])=>show(i,m)',[i,mode]);await page.locator('#host').screenshot(path=str(OUT/f'{c["key"]}-{mode}.png'),omit_background=True)
                    if state:
                        assert state['backend']==('WebGL' if mode=='webgl' else 'Canvas2D');states.append({'key':c['key'],'mode':mode,**state})
                if i%20==0:print(f'{i+1}/{len(cases)} '+c['key'],flush=True)
            await browser.close();assert not errors,errors
    finally:server.shutdown();server.server_close()
    rows=[]
    for c in cases:
        reference=NATIVE/('m846-'+c['key']+'.png') if NATIVE else OUT/(c['key']+'-native.png')
        a=np.asarray(Image.open(reference).convert('RGBA'),float);expected=a[:,:,:3]*a[:,:,3:4]/255+np.array([9,14,18])*(1-a[:,:,3:4]/255);mask=a[:,:,3]>16
        for mode in ['canvas','webgl']:
            b=np.asarray(Image.open(OUT/(c['key']+'-'+mode+'.png')).convert('RGB'),float);diff=np.abs(expected-b);obj=float(diff[mask].mean());whole=float(diff.mean());rows.append({'key':c['key'],'backend':mode,'objectMeanError':obj,'wholeMeanError':whole,'passed':obj<8 and whole<2})
    result={'scope':'Original frozen source display lists versus actual renderer; offline Ruffle, not Adobe Flash/reference server','comparisons':len(rows),'passed':all(r['passed'] for r in rows),'maximumObjectMeanError':max(r['objectMeanError'] for r in rows),'failures':[r for r in rows if not r['passed']],'frames':rows,'pageErrors':errors}
    if NATIVE:result['scope']='Adobe Flash 32.0.0.465 MEDIUM original frozen source snapshots versus current Canvas/WebGL; not live server'
    (OUT/'result.json').write_text(json.dumps(result,indent=2));(OUT/'backends.json').write_text(json.dumps(states,indent=2));known={f's{index}-b{body}-t5-r{degree}-{name}' for index,body,angles in [(0,1,[45,225]),(2,8,[45,225]),(3,8,[45,135,225,315])] for degree in angles for name in ['freeze','golden']}
    result['unexpectedFailures']=[r for r in result['failures'] if r['key'] not in known or r['objectMeanError']>=16 or r['wholeMeanError']>=2]
    (OUT/'result.json').write_text(json.dumps(result,indent=2));print(json.dumps({k:v for k,v in result.items() if k not in ['frames','failures']}));assert not result['unexpectedFailures']
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--source-root',type=Path,default=SOURCE_ROOT);parser.add_argument('--output',type=Path,default=OUT);parser.add_argument('--native-captures',type=Path)
    args=parser.parse_args();SOURCE_ROOT=args.source_root.resolve();OUT=args.output.resolve();OUT.mkdir(parents=True,exist_ok=True)
    if args.native_captures:
        NATIVE=args.native_captures.resolve();manifest=json.loads((NATIVE/'result.json').read_bytes())
        assert manifest['quality']=='MEDIUM' and manifest['runtimeTransforms'] and manifest['sourceSnapshotsScriptFree'] and not manifest['errors']
        assert manifest['projectorSha256']=='9d51df0c26e9ec4717a3da2e184cde831ca139d49e4a7c2f9e26028f8c4dfa52'
        for c in manifest['cases']:
            if c['label']=='m846':assert hashlib.sha256((NATIVE/(c['id']+'.png')).read_bytes()).hexdigest()==c['pngSha256']
    asyncio.run(main())
