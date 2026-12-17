"""QA only: freeze audited source display lists without flattening their graphics."""
import argparse,asyncio,gzip,hashlib,importlib.util,json,struct,threading,urllib.request,zlib
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.async_api import async_playwright
REPO=Path(__file__).resolve().parent.parent
SOURCE_ROOT=REPO/'.work/skill-mask-source'
OUT=REPO/'.work/skill-mask-audit'

def rect(values):
    values=[round(v*20) for v in values]
    n=max(abs(v).bit_length()+1 for v in values)
    bits=f'{n:05b}'+''.join(f'{v&((1<<n)-1):0{n}b}' for v in values)
    bits+='0'*((-len(bits))%8)
    return int(bits,2).to_bytes(len(bits)//8,'big')

def tag(kind,payload):
    n=len(payload)
    return struct.pack('<H',(kind<<6)|min(n,63))+(struct.pack('<I',n) if n>=63 else b'')+payload

def read_tags(data,pos):
    while pos+2<=len(data):
        header=struct.unpack_from('<H',data,pos)[0];pos+=2
        kind=header>>6;n=header&63
        if n==63:n=struct.unpack_from('<I',data,pos)[0];pos+=4
        payload=data[pos:pos+n];pos+=n
        yield kind,payload
        if kind==0:break

class Bits:
    def __init__(self,data,pos):self.data=data;self.bit=pos*8
    def get(self,n):
        out=0
        for _ in range(n):out=(out<<1)|((self.data[self.bit//8]>>(7-self.bit%8))&1);self.bit+=1
        return out
    def skip(self,n):self.bit+=n
    def end(self):return (self.bit+7)//8

def matrix_end(data,pos):
    b=Bits(data,pos)
    if b.get(1):b.skip(b.get(5)*2)
    if b.get(1):b.skip(b.get(5)*2)
    b.skip(b.get(5)*2);return b.end()

def color_end(data,pos):
    b=Bits(data,pos);add=b.get(1);mul=b.get(1);n=b.get(4);b.skip((add+mul)*4*n);return b.end()

def filters_end(data,pos):
    count=data[pos];pos+=1
    for _ in range(count):
        kind=data[pos];pos+=1
        if kind in (0,1,2,3,6):pos+={0:23,1:9,2:15,3:27,6:80}[kind]
        elif kind in (4,7):pos+=20+5*data[pos]
        elif kind==5:pos+=15+4*data[pos]*data[pos+1]
        else:raise ValueError(kind)
    return pos

def place(kind,payload):
    assert kind in (26,70)
    f=payload[0];g=payload[1] if kind==70 else 0;pos=2 if kind==70 else 1
    depth=struct.unpack_from('<H',payload,pos)[0];pos+=2;fields={}
    def take(key,end):
        nonlocal pos
        fields[key]=payload[pos:end];pos=end
    if g&8 or (g&16 and f&2):take('class',payload.index(0,pos)+1)
    if f&2:take('char',pos+2)
    if f&4:take('matrix',matrix_end(payload,pos))
    if f&8:take('color',color_end(payload,pos))
    if f&16:take('ratio',pos+2)
    if f&32:take('name',payload.index(0,pos)+1)
    if f&64:take('clip',pos+2)
    if g&1:take('filters',filters_end(payload,pos))
    if g&2:take('blend',pos+1)
    if g&4:take('cache',pos+1)
    if g&32:take('visible',pos+1)
    if g&64:take('background',pos+4)
    assert not f&128,'Clip actions not allowed'
    assert not g&16,'Image class not supported'
    assert pos==len(payload),(kind,pos,len(payload))
    return depth,bool(f&1),fields

def serialize_place(depth,fields):
    f=0;g=0
    for key,flag in [('char',2),('matrix',4),('color',8),('ratio',16),('name',32),('clip',64)]:
        if key in fields:f|=flag
    for key,flag in [('filters',1),('blend',2),('cache',4),('class',8),('visible',32),('background',64)]:
        if key in fields:g|=flag
    order=['class','char','matrix','color','ratio','name','clip','filters','blend','cache','visible','background']
    return tag(70,bytes([f,g])+struct.pack('<H',depth)+b''.join(fields[key] for key in order if key in fields))

def freeze_tags(tags,target,child_frame=None,root_script_audited=False):
    defs=[];state={};frame=1
    for kind,payload in tags:
        if kind in (12,59,72,82,76):
            assert root_script_audited and kind in (82,76),'Unaudited script in QA snapshot'
            continue # Audited source only: remove root gotoAndPlay scripts and class binding.
        if kind==39:
            count=struct.unpack_from('<H',payload,2)[0]
            assert count==1 or child_frame is not None,'Animated child needs its own clock audit'
            assert not (count>1 and root_script_audited is False),'Only audited Sima child may be frozen'
            child_target=(child_frame-1)%count+1 if child_frame else 1
            payload=payload[:2]+struct.pack('<H',1)+freeze_tags(read_tags(payload,4),child_target)
        if kind==1:frame+=1
        elif kind in (4,5,26,28,70,94):
            if frame<=target:
                if kind in (26,70):
                    depth,move,fields=place(kind,payload)
                    if not move:state[depth]={}
                    state.setdefault(depth,{}).update(fields)
                elif kind==28:state.pop(struct.unpack_from('<H',payload)[0],None)
                else:raise ValueError('Unsupported display command '+str(kind))
        elif kind not in (0,9,43,86):defs.append(tag(kind,payload))
    controls=[serialize_place(depth,fields) for depth,fields in sorted(state.items())]
    return b''.join(defs+controls)+tag(1,b'')+tag(0,b'')

def freeze(raw,target,viewport,child_frame=None):
    data=zlib.decompress(raw[8:]) if raw[:3]==b'CWS' else raw[8:]
    pos=(5+4*(data[0]>>3)+7)//8
    audited=hashlib.sha256(raw).hexdigest() in {
      '2efa9589a6818b68294f5ccd899ffae15927b548958f9dee8029b03cdeca9ab0',
      'f8791690047235847243b39193b036f151638019abd418ab27c27f3d622a4906'}
    x0,y0,x1,y1=viewport
    body=rect([x0,x1,y0,y1])+data[pos:pos+2]+struct.pack('<H',1)+freeze_tags(read_tags(data,pos+4),target,child_frame,audited)
    return b'FWS'+raw[3:4]+struct.pack('<I',8+len(body))+body

def prepare():
    c=json.loads(gzip.decompress((REPO/'www/html5/m6_asset_catalog.json.gz').read_bytes()))
    cases=[]
    selected={'shuren_pojia01':15,'buff_fx':36,'shuren_dazhao_baozha01':12,'buff_simae':16,'buff_sima_pfe':16}
    for logical,source in c['assets'].items():
        name=Path(logical).stem
        if name not in selected or 'derivedRef' not in source:continue
        d=c['derivedAssets'][source['derivedRef']]
        source_file=SOURCE_ROOT/logical
        if not source_file.is_file():
            source_file.parent.mkdir(parents=True,exist_ok=True)
            request=urllib.request.Request('https://bangbang.goltong.io.vn'+source['url'],headers={'User-Agent':'Mozilla/5.0','Referer':'https://bangbang.goltong.io.vn/html5/'})
            with urllib.request.urlopen(request,timeout=30) as response:source_file.write_bytes(response.read())
        raw=source_file.read_bytes()
        assert hashlib.sha256(raw).hexdigest()==source['sha256']
        bounds=d.get('viewport') or d['layers'][0]['viewport']
        vp=[bounds[0]-32,bounds[1]-32,bounds[2]+32,bounds[3]+32]
        for frame in range(1,selected[name]+1):
            key=f'{name}-{frame}'
            nested=d['mode']=='cannon-nested'
            (OUT/f'{key}.swf').write_bytes(freeze(raw,1 if nested else frame,vp,frame if nested else None))
            cases.append({'key':key,'logical':logical,'sourceSha256':source['sha256'],'frame':frame,'viewport':vp,'derived':d})
    (OUT/'cases.json').write_text(json.dumps(cases),encoding='utf-8')
    return cases

HTML='''<!doctype html><meta charset="utf-8"><style>body{margin:0;background:transparent}#host{position:absolute;left:0;top:0}canvas{display:block}</style><div id="host"></div>
<script type="module">
import {loadLocalRuffleRuntime,destroyLocalRufflePlayer} from '/html5/m82_swf_player.js';
const cases=await (await fetch('/__qa/masks/cases.json')).json();let player;
window.showCase=async(index,mode)=>{
 if(player){destroyLocalRufflePlayer(player);player=null;}const host=document.querySelector('#host');host.replaceChildren();
 const c=cases[index],v=c.viewport,w=v[2]-v[0],h=v[3]-v[1];host.style.width=w+'px';host.style.height=h+'px';
 if(mode==='native'){
  const runtime=await loadLocalRuffleRuntime();player=runtime.createPlayer();host.append(player);Object.assign(player.style,{width:w+'px',height:h+'px',display:'block'});
  const data=await (await fetch('/__qa/masks/'+c.key+'.swf')).arrayBuffer();
  await player.ruffle(1).load({data,swfFileName:c.key+'.swf',autoplay:'on',unmuteOverlay:'hidden',splashScreen:false,contextMenu:'off',allowScriptAccess:false,allowNetworking:'none',openUrlMode:'deny',backgroundExecutionMode:'suspend',wmode:'transparent',letterbox:'off',scale:'showAll',salign:'LT',forceScale:true,forceAlign:true,logLevel:'error'});
  await new Promise(r=>setTimeout(r,200));
 }else{
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;host.append(canvas);const ctx=canvas.getContext('2d');
  const f=c.derived.frames[c.frame-1];if(!f.empty){const img=new Image();img.src=f.url||f.asset?.url||c.derived.asset.url;await img.decode();ctx.drawImage(img,f.sx,f.sy,f.w,f.h,f.offsetX-v[0],f.offsetY-v[1],f.w,f.h);}
 }
 return {key:c.key,width:w,height:h};
};window.qaReady=true;
</script>'''

async def main():
    cases=prepare()
    spec=importlib.util.spec_from_file_location('preview',REPO/'tests/preview_lobby_hud.py')
    preview=importlib.util.module_from_spec(spec);spec.loader.exec_module(preview)
    class Handler(preview.Handler):
        def do_GET(self):
            path=self.path.split('?')[0]
            if path=='/__qa/masks.html':return self.send(HTML.encode(),'text/html')
            if path.startswith('/__qa/masks/'):
                file=(OUT/Path(path).name)
                if file.is_file():return self.send(file.read_bytes(),'application/json' if file.suffix=='.json' else 'application/octet-stream')
            return super().do_GET()
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        async with async_playwright() as p:
            browser=await p.chromium.launch(channel='chrome',headless=True)
            page=await browser.new_page(viewport={'width':800,'height':800},device_scale_factor=1)
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            await page.goto(f'http://127.0.0.1:{server.server_port}/__qa/masks.html')
            await page.wait_for_function('window.qaReady',timeout=90000)
            for i,c in enumerate(cases):
                for mode in ('native','atlas'):
                    result=await page.evaluate('([i,mode])=>window.showCase(i,mode)',[i,mode])
                    await page.locator('#host').screenshot(path=str(OUT/f'{c["key"]}-{mode}.png'),omit_background=True)
                if i%10==0 or i==len(cases)-1:print(f'{i+1}/{len(cases)} '+c['key'],flush=True)
            await browser.close()
            (OUT/'result.json').write_text(json.dumps({'cases':len(cases),'pageErrors':errors,'isolatedHeadlessBrowser':True},indent=2))
            assert not errors,errors
    finally:server.shutdown();server.server_close()

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-root',type=Path,default=SOURCE_ROOT)
    parser.add_argument('--output',type=Path,default=OUT)
    args=parser.parse_args();SOURCE_ROOT=args.source_root.resolve();OUT=args.output.resolve();OUT.mkdir(parents=True,exist_ok=True)
    asyncio.run(main())
