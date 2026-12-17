"""QA source snapshots for Groot's masked, independently playing descendants."""
import argparse,asyncio,gzip,hashlib,importlib.util,json,struct,sys,threading,urllib.request,zlib
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.async_api import async_playwright
REPO=Path(__file__).resolve().parent.parent
SOURCE_ROOT=REPO/'.work/complex-mask-source'
OUT=REPO/'.work/complex-body-audit'
sys.path.insert(0,str(REPO/'tests'))
from audit_skill_mask_pixels import read_tags,tag,rect,place,serialize_place
BODY_SHA='568dae39787bf5fb72d14febe7c82c4dcf14890d88eb8cb428b0b7b4affac1a4'
VP=[-120,-110,120,130]
GROUPS={'shadow':(None,None),'base':(1,1),'leaves':(2,2),'masked-add':(32,47),'glow':(48,48),'masked-top':(50,72)}

def source_bytes(logical,sha,url):
    file=SOURCE_ROOT/logical
    if not file.is_file():
        file.parent.mkdir(parents=True,exist_ok=True)
        request=urllib.request.Request('https://bangbang.goltong.io.vn'+url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://bangbang.goltong.io.vn/html5/'})
        with urllib.request.urlopen(request,timeout=30) as response:file.write_bytes(response.read())
    raw=file.read_bytes();assert hashlib.sha256(raw).hexdigest()==sha
    return raw

def snapshot(tags,target,overrides,group=None,context=0,live=False,alpha=1):
    defs=[];state={};frame=1
    for kind,p in tags:
        assert kind not in (12,59,72,82,76),'No scripts allowed in this source snapshot'
        if kind==39:
            sid,count=struct.unpack_from('<HH',p)
            if not live or sid==36:
                p=p[:2]+struct.pack('<H',1)+snapshot(read_tags(p,4),overrides.get(sid,1),overrides,group,sid,live)
        if kind==1:frame+=1
        elif kind in (26,70,28):
            if frame<=target:
                if kind==28:state.pop(struct.unpack_from('<H',p)[0],None)
                else:
                    dep,move,fields=place(kind,p)
                    if not move:state[dep]={}
                    state.setdefault(dep,{}).update(fields)
        elif kind in (4,5,94):raise ValueError('Unsupported display command')
        elif kind not in (0,9,43,86):defs.append(tag(kind,p))
    if alpha!=1 and context==0:
        bits='01'+format(10,'04b')+''.join(format(v,'010b') for v in [256,256,256,round(256*alpha)])
        bits+='0'*((-len(bits))%8);color=int(bits,2).to_bytes(len(bits)//8,'big')
        for fields in state.values():fields['color']=color
    if group and context==0:state={k:v for k,v in state.items() if k==(1 if group=='shadow' else 3)}
    if group and context==36:
        lo,hi=GROUPS[group]
        state={k:v for k,v in state.items() if lo is not None and lo<=k<=hi}
    return b''.join(defs+[serialize_place(d,f) for d,f in sorted(state.items())])+tag(1,b'')+tag(0,b'')

def wrapper(raw,body_frame,tick,group=None,live=False,alpha=1):
    assert hashlib.sha256(raw).hexdigest()==BODY_SHA
    data=zlib.decompress(raw[8:]) if raw[:3]==b'CWS' else raw[8:];pos=(5+4*(data[0]>>3)+7)//8
    overrides={36:body_frame,11:tick%20+1,12:tick%20+1,13:tick%20+1,14:tick%40+1,29:tick%25+1}
    body=rect([VP[0],VP[2],VP[1],VP[3]])+data[pos:pos+2]+struct.pack('<H',1)+snapshot(read_tags(data,pos+4),1,overrides,group,live=live,alpha=alpha)
    return b'FWS'+raw[3:4]+struct.pack('<I',len(body)+8)+body

def prepare(groups=False):
    raw=source_bytes('zh_CN/tank/body/shuren_pf01_body.swf',BODY_SHA,'/rez/zh_CN/tank/body/044013ae110afec96d6ffc3488a96e8a.swf')
    c=json.loads(gzip.decompress((REPO/'www/html5/m6_asset_catalog.json.gz').read_bytes()))
    source=c['assets']['zh_CN/tank/body/shuren_pf01_body.swf'];d=c['derivedAssets'][source['derivedRef']]
    cases=[]
    for body,tick,alpha in [(1,0,1),(1,5,1),(1,12,1),(1,24,1),(40,0,1),(40,12,1),(99,33,1),(1,12,.5),(40,12,.5),(99,33,.5)]:
        key=f'body{body}-tick{tick}'+('-alpha50' if alpha==.5 else '');(OUT/(key+'.swf')).write_bytes(wrapper(raw,body,tick,alpha=alpha))
        entry={'key':key,'kind':'body','bodyFrame':body,'tick':tick,'alpha':alpha,'viewport':VP,'derived':d,'source':source}
        if groups:
            entry['groups']=[]
            for group in GROUPS:
                name=f'{key}-{group}';(OUT/(name+'.swf')).write_bytes(wrapper(raw,body,tick,group))
                entry['groups'].append({'key':name,'additive':group=='masked-add'})
        cases.append(entry)
    if '--cannon' in sys.argv:
        raw_cannon=source_bytes('zh_CN/tank/cannon/shuren_pf01_cannon.swf','ae71388c01886563829c04e4a317dd9650ce585a3e24feb9861d285063efbab1','/rez/zh_CN/tank/cannon/224f4e6963f6d6ef0d74c5b702300bd1.swf')
        assert hashlib.sha256(raw_cannon).hexdigest()=='ae71388c01886563829c04e4a317dd9650ce585a3e24feb9861d285063efbab1'
        data=zlib.decompress(raw_cannon[8:]) if raw_cannon[:3]==b'CWS' else raw_cannon[8:];pos=(5+4*(data[0]>>3)+7)//8
        tags=list(read_tags(data,pos+4));scripts=[p for k,p in tags if k==82]
        assert len(scripts)==1
        # MainTimeline frame2/frame7 only gotoAndPlay(1), exported before audit.
        no_scripts=[(k,p) for k,p in tags if k not in (82,76)]
        src=c['assets']['zh_CN/tank/cannon/shuren_pf01_cannon.swf'];der=c['derivedAssets'][src['derivedRef']]
        for root_frame,child in [(1,f) for f in range(1,51)]+[(r,f) for r in range(3,7) for f in [1,13,25,50]]:
            key=f'cannon-root{root_frame}-child{child}';payload=rect([VP[0],VP[2],VP[1],VP[3]])+data[pos:pos+2]+struct.pack('<H',1)+snapshot(no_scripts,root_frame,{15:child})
            (OUT/(key+'.swf')).write_bytes(b'FWS'+raw_cannon[3:4]+struct.pack('<I',len(payload)+8)+payload)
            cases.append({'key':key,'kind':'cannon','bodyFrame':1,'tick':0,'alpha':1,'viewport':VP,'derived':der,'source':src,'cannon':{'elapsed':0,'childElapsed':(child-1)*1000/24,'fireAge':None if root_frame==1 else (root_frame-3)*1000/24}})
    (OUT/'live.swf').write_bytes(wrapper(raw,1,0,live=True))
    (OUT/'cases.json').write_text(json.dumps(cases),encoding='utf-8')
    return cases

HTML='''<!doctype html><meta charset="utf-8"><style>body{margin:0;background:transparent}#host{width:240px;height:240px}canvas{display:block}</style><div id="host"></div>
<script type="module">
import {loadLocalRuffleRuntime,destroyLocalRufflePlayer} from '/html5/m82_swf_player.js';
import {BattleView} from '/html5/battle_view.js';
import {NativeEffectClock} from '/html5/m83_effect_timeline.js';
import {SpriteSurface} from '/html5/sprite_surface.js';
const cases=await(await fetch('/__qa/complex/cases.json')).json();let player,surface;
window.showCase=async(i,mode,group)=>{
 if(surface){surface.dispose();if(surface.gl)surface.gl.getExtension('WEBGL_lose_context')?.loseContext();surface=null;}
 if(player){destroyLocalRufflePlayer(player);player=null;}const host=document.querySelector('#host');host.replaceChildren();
 const c=cases[i],v=c.viewport,w=v[2]-v[0],h=v[3]-v[1];
 if(mode==='native'||mode==='live'){
  const runtime=await loadLocalRuffleRuntime();player=runtime.createPlayer();host.append(player);Object.assign(player.style,{display:'block',width:w+'px',height:h+'px'});
  const file=mode==='live'?'live':group||c.key;const data=await(await fetch('/__qa/complex/'+file+'.swf')).arrayBuffer();
  await player.ruffle(1).load({data,swfFileName:file+'.swf',autoplay:'on',unmuteOverlay:'hidden',splashScreen:false,contextMenu:'off',allowScriptAccess:false,allowNetworking:'none',openUrlMode:'deny',wmode:'transparent',letterbox:'off',scale:'showAll',salign:'LT',forceScale:true,forceAlign:true,logLevel:'error'});
  await new Promise(r=>setTimeout(r,150));
 }else{
  const after=mode.startsWith('after'),d=after&&c.kind==='body'?(await(await fetch('/html5/m846_groot_rotation_catalog.json')).json()).derived:c.derived;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;host.append(canvas);const images=new Map();
  for(const layer of d.layers)for(const a of layer.assets||[layer.asset]){if(!a||images.has(a.url))continue;const img=new Image();img.src=a.url;await img.decode();images.set(a.url,img);}
  if(after){
   surface=new SpriteSurface(canvas,{forceCanvas:mode==='after-canvas'});surface.resize(w,h,1);
   const view={width:w,height:h,animationStart:0,camera:{zoom:1},screenPoint:(x,y)=>({x:x-v[0],y:y-v[1]}),surface,store:{image:a=>images.get(a.url),recordMissing(){}},bodyTimelines:new Map(),nestedBodyStarts:new Map(),effects:{normalClock:new NativeEffectClock()}};
   view.drawFrame=(...args)=>BattleView.prototype.drawFrame.call(view,...args);
   let result;
   for(let tick=0;tick<=c.tick;tick++){surface.clear();result=BattleView.prototype.drawPart.call(view,{kind:c.kind,format:'swf-derived',source:c.source,derived:d},0,0,0,false,tick*1000/24,null,c.alpha,{key:'1:1:0',cannon:c.cannon,native:{frame:c.bodyFrame-1,generation:1,timeline:{state:'freeze'}}});}
   if(surface.gl)surface.gl.finish();
   // Copy synchronously before preserveDrawingBuffer=false is cleared.
   const copy=document.createElement('canvas');copy.width=w;copy.height=h;copy.getContext('2d').drawImage(surface.canvas,0,0);host.replaceChildren(copy);
   return {backend:surface.backend,fallbackReason:surface.fallbackReason,result};
  }
  const ctx=canvas.getContext('2d');
  const view={store:{recordMissing(){}},bodyTimelines:new Map(),
   drawFrame:(asset,f,x,y,angle,alpha,p)=>{if(f.empty)return false;ctx.save();ctx.translate(-v[0]+(p?.x||0),-v[1]+(p?.y||0));ctx.globalAlpha=alpha;ctx.drawImage(images.get(asset.url),f.sx,f.sy,f.w,f.h,f.offsetX,f.offsetY,f.w,f.h);ctx.restore();return true;}};
  BattleView.prototype.drawPart.call(view,{kind:c.kind,format:'swf-derived',source:c.source,derived:c.derived},0,0,0,false,c.tick*1000/24,null,c.alpha,{cannon:c.cannon,native:{frame:c.bodyFrame-1,timeline:{state:'freeze'}}});
 }
};window.qaReady=true;
</script>'''

async def main():
    groups='--groups' in sys.argv;cases=prepare(groups)
    spec=importlib.util.spec_from_file_location('preview',REPO/'tests/preview_lobby_hud.py');preview=importlib.util.module_from_spec(spec);spec.loader.exec_module(preview)
    class Handler(preview.Handler):
        def do_GET(self):
            path=self.path.split('?')[0]
            if path=='/__qa/complex.html':return self.send(HTML.encode(),'text/html')
            if path.startswith('/__qa/complex/'):
                p=OUT/Path(path).name
                if p.is_file():return self.send(p.read_bytes(),'application/json' if p.suffix=='.json' else 'application/octet-stream')
            return super().do_GET()
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        async with async_playwright() as p:
            browser=await p.chromium.launch(channel='chrome',headless=True);page=await browser.new_page(viewport={'width':500,'height':500},device_scale_factor=1)
            errors=[];backends=[];page.on('pageerror',lambda e:errors.append(str(e)))
            await page.goto(f'http://127.0.0.1:{server.server_port}/__qa/complex.html');await page.wait_for_function('window.qaReady',timeout=90000)
            for i,c in enumerate(cases):
                for mode in (['native','atlas','after-canvas','after-webgl'] if '--after' in sys.argv else ['native','atlas']):
                    state=await page.evaluate('([i,mode])=>showCase(i,mode)',[i,mode]);await page.locator('#host').screenshot(path=str(OUT/f'{c["key"]}-{mode}.png'),omit_background=True)
                    if state:
                        expected='Canvas2D' if mode=='after-canvas' else 'WebGL'
                        assert state['backend']==expected,state
                        backends.append({'key':c['key'],'mode':mode,**state})
                if groups:
                    for group in c['groups']:
                        await page.evaluate('([i,key])=>showCase(i,"native",key)',[i,group['key']]);await page.locator('#host').screenshot(path=str(OUT/(group['key']+'.png')),omit_background=True)
                if i%10==0 or i==len(cases)-1:print(f'{i+1}/{len(cases)} '+c['key'],flush=True)
            await page.evaluate('showCase(0,"live")');await page.locator('#host').screenshot(path=str(OUT/'live-1.png'),omit_background=True);await page.wait_for_timeout(320);await page.locator('#host').screenshot(path=str(OUT/'live-2.png'),omit_background=True)
            await browser.close();assert not errors,errors
            (OUT/'runtime-backends.json').write_text(json.dumps(backends,indent=2))
    finally:server.shutdown();server.server_close()
    from PIL import Image,ImageChops
    def different(a,b):return ImageChops.difference(Image.open(OUT/a).convert('RGB'),Image.open(OUT/b).convert('RGB')).getbbox() is not None
    result={'nativeHeldParentChildrenMove':different('live-1.png','live-2.png'),'nativeSnapshotsMove':different('body1-tick0-native.png','body1-tick12-native.png'),'atlasHeldParentChildrenMove':different('body1-tick0-atlas.png','body1-tick12-atlas.png'),'pageErrors':errors}
    (OUT/'motion-result.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
    if '--after' in sys.argv:
        result['afterCanvasHeldParentChildrenMove']=different('body1-tick0-after-canvas.png','body1-tick12-after-canvas.png')
        result['afterWebGLHeldParentChildrenMove']=different('body1-tick0-after-webgl.png','body1-tick12-after-webgl.png')
        assert result['afterCanvasHeldParentChildrenMove'] and result['afterWebGLHeldParentChildrenMove']
        (OUT/'motion-result.json').write_text(json.dumps(result,indent=2))
    if not groups and '--after' not in sys.argv:assert result['atlasHeldParentChildrenMove'],'Groot body frame held: source descendants move but atlas freezes them'

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--after',action='store_true');parser.add_argument('--groups',action='store_true');parser.add_argument('--cannon',action='store_true')
    parser.add_argument('--source-root',type=Path,default=SOURCE_ROOT);parser.add_argument('--output',type=Path,default=OUT)
    args=parser.parse_args();SOURCE_ROOT=args.source_root.resolve();OUT=args.output.resolve();OUT.mkdir(parents=True,exist_ok=True)
    asyncio.run(main())
