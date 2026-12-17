"""Original subclips, independent phases and authored parent matrices."""
import sys,json,struct,zlib,hashlib,asyncio,threading,copy,importlib.util
import io
from pathlib import Path
from http.server import ThreadingHTTPServer
from PIL import Image
import numpy as np
from playwright.async_api import async_playwright
REPO=Path(__file__).resolve().parent.parent
TASK=REPO/'.work/m847'
sys.path.insert(0,str(REPO/'tests'))
from audit_skill_mask_pixels import read_tags,tag,rect,place,serialize_place
from audit_complex_body import snapshot
from extract_m846_bitmaps import matrix,I,parse_shape,multiply,signed
from audit_skill_mask_pixels import Bits
OUT=TASK/'complex';GENERATED=OUT/'generated'
SOURCE=REPO/'.work/m846/source'
ASSET_DEST=OUT/'assets'
CATALOG_OUT=OUT/'m847_complex_body_catalog.json'
VP=[-192,-192,192,192]
SPECS=[(58,15,[(1,16),(3,1),(4,15),(6,15),(8,50),(12,50)]),
 (43,17,[(1,18),(3,1),(5,17)]),
 (75,1,[(1,8),(3,8),(5,1),(7,50),(11,40),(15,16),(17,24),(19,16),(21,24)])]
DIRECT={}

def colors(raw):
 if not raw:return (np.ones(4),np.zeros(4))
 b=Bits(raw,0);add=b.get(1);mul=b.get(1);n=b.get(4)
 return (np.array([signed(b,n)/256 for _ in range(4)]) if mul else np.ones(4),
  np.array([signed(b,n) for _ in range(4)]) if add else np.zeros(4))

NATIVE_JPEG_BITMAPS={}
NATIVE_JPEG_USED=set()
REQUIRE_NATIVE_JPEGS=False

def direct_tree(tags):
 bitmaps={};shapes={};clips={}
 for k,p in tags:
  if k==39:clips[struct.unpack_from('<H',p)[0]]=list(read_tags(p,4))
  if k==35:
   bid,size=struct.unpack_from('<HI',p);jpeg=p[6:6+size]
   if jpeg[:4]==b'\xff\xd9\xff\xd8':jpeg=jpeg[2:]
   im=Image.open(io.BytesIO(jpeg));alpha=zlib.decompress(p[6+size:])
   assert len(alpha)==im.width*im.height
   key=hashlib.sha256(p).hexdigest();native=NATIVE_JPEG_BITMAPS.get(key)
   if REQUIRE_NATIVE_JPEGS and im.format=='JPEG' and not native:raise ValueError('Missing native JPEG decoder capture: '+key)
   if native:
    decoded=Image.open(native).convert('RGBA')
    assert decoded.size==im.size and decoded.getchannel('A').tobytes()==alpha
    im=decoded;NATIVE_JPEG_USED.add(key)
   else:
    im=im.convert('RGBA');im.putalpha(Image.frombytes('L',im.size,alpha))
   bitmaps[bid]=im
  if k==36:
   bid,fmt,w,h=struct.unpack_from('<HBHH',p);assert fmt in [3,5]
   if fmt==5:argb=np.frombuffer(zlib.decompress(p[7:]),np.uint8).reshape((h,w,4))
   else:
    n=p[7]+1;data=np.frombuffer(zlib.decompress(p[8:]),np.uint8);palette=data[:n*4].reshape((n,4));indices=data[n*4:].reshape((h,(w+3)//4*4))[:,:w];argb=palette[indices][:,:,[3,0,1,2]]
   alpha=argb[:,:,:1].astype(np.uint32);rgb=argb[:,:,1:].astype(np.uint32)
   assert np.all(rgb<=alpha)
   rgb=np.divide(rgb*255+alpha//2,alpha,out=np.zeros_like(rgb),where=alpha>0,casting='unsafe').clip(0,255).astype('uint8')
   bitmaps[bid]=Image.fromarray(np.concatenate((rgb,alpha.astype('uint8')),axis=2))
 for k,p in tags:
  if k in [2,22,32]:
   try:shapes[struct.unpack_from('<H',p)[0]]=parse_shape(k,p,bitmaps,corner_tolerance=.051)
   except (AssertionError,KeyError):pass # Nonrectangular/vector shapes stay source-rasterized.
 def render(char,frame,parent_color):
  affine=I;cm,ca=colors(parent_color);depth=0
  while char in clips:
   assert depth<8;depth+=1;s=states(clips[char])[frame-1];assert len(s)==1
   f=next(iter(s.values()));assert not(set(f)-{'char','matrix','color','name'})
   affine=multiply(affine,matrix(f.get('matrix',b'\0'),0)[0]);m,a=colors(f.get('color'));ca=ca+cm*a;cm=cm*m
   char=struct.unpack('<H',f['char'])[0];frame=1
  assert char in shapes
  shape=shapes[char];im=np.asarray(bitmaps[shape['bitmap']],float);im=np.clip(np.round(im*cm+ca),0,255).astype('uint8')
  return Image.fromarray(im),multiply(affine,shape['matrix']),shape['fillType']
 return render

def states(tags):
 state={};out=[]
 for k,p in tags:
  if k in [26,70]:
   depth,move,f=place(k,p)
   if not move:state[depth]={}
   state.setdefault(depth,{}).update(f)
  elif k==28:raise ValueError('Removal requires per-instance clock audit')
  elif k==1:out.append(copy.deepcopy(state))
 return out

def wrapper(raw,char,frame,color=None):
 d=zlib.decompress(raw[8:]) if raw[:3]==b'CWS' else raw[8:];pos=(5+4*(d[0]>>3)+7)//8
 tags=list(read_tags(d,pos+4));frozen=snapshot(tags,1,{char:frame})
 defs=[tag(k,p) for k,p in read_tags(frozen,0) if k not in [26,70,28,1,0]]
 payload=rect([VP[0],VP[2],VP[1],VP[3]])+d[pos:pos+2]+struct.pack('<H',1)+b''.join(defs)
 payload+=serialize_place(1,{'char':struct.pack('<H',char),'matrix':b'\0',**({'color':color} if color else {})})+tag(1,b'')+tag(0,b'')
 return b'FWS'+raw[3:4]+struct.pack('<I',len(payload)+8)+payload

def atlas(key,files,invert=False):
 images=[];refs=[];dedup={}
 for f in files:
  direct=DIRECT.get(Path(f).stem)
  im=direct[0].copy() if direct else Image.open(f).convert('RGBA')
  if invert:
   alpha=im.getchannel('A');im=Image.new('RGBA',im.size,'white');im.putalpha(alpha)
  bbox=im.getbbox();empty=not bbox
  if direct:bbox=(0,0,*im.size)
  if empty:bbox=(0,0,1,1);im=Image.new('RGBA',(1,1))
  elif not direct:
   assert min(bbox)>0 and bbox[2]<384 and bbox[3]<384,('clip exceeds QA viewport',key,bbox)
   im=im.crop(bbox)
  sha=hashlib.sha256(struct.pack('<II',*im.size)+im.tobytes()).hexdigest()
  if sha not in dedup:dedup[sha]=len(images);images.append(im)
  refs.append((dedup[sha],bbox,empty,direct))
 pages=[];coords=[];page=Image.new('RGBA',(2048,2048));x=y=1;rowh=0;maxx=maxy=1
 for im in images:
  if x+im.width+1>2048:x=1;y+=rowh+2;rowh=0
  if y+im.height+1>2048:
   pages.append(page.crop((0,0,maxx+1,maxy+1)));page=Image.new('RGBA',(2048,2048));x=y=1;rowh=0;maxx=maxy=1
  coords.append((len(pages),x,y,*im.size));page.paste(im,(x,y));maxx=max(maxx,x+im.width);maxy=max(maxy,y+im.height);x+=im.width+2;rowh=max(rowh,im.height)
 pages.append(page.crop((0,0,maxx+1,maxy+1)));assets=[]
 dest=ASSET_DEST;dest.mkdir(parents=True,exist_ok=True)
 for i,im in enumerate(pages):
  f=GENERATED/f'{key}-{i}.png';im.save(f,optimize=True);raw=f.read_bytes();sha=hashlib.sha256(raw).hexdigest();(dest/(sha+'.png')).write_bytes(raw)
  assets.append({'url':'/html5/assets_m847/'+sha+'.png','sha256':sha,'width':im.width,'height':im.height,'bytes':len(raw),'category':'derived-swf-atlas'})
 frames=[]
 for i,(ref,bbox,empty,direct) in enumerate(refs):
  page,x,y,w,h=coords[ref];f={'sx':x,'sy':y,'w':w,'h':h,'offsetX':0 if direct else VP[0]+bbox[0],'offsetY':0 if direct else VP[1]+bbox[1],'empty':empty,'sourceFrame':i+1,'asset':assets[page]}
  if direct:f.update(nativeAffineMatrix=direct[1],sourceFillType=direct[2])
  frames.append(f)
 return {'frames':frames,'asset':assets[0],'assets':assets,'sourceFrameCount':len(frames)}

HTML='''<!doctype html><style>body{margin:0}#host{width:384px;height:384px}</style><div id="host"></div><script type="module">
import {loadLocalRuffleRuntime,destroyLocalRufflePlayer} from '/html5/m82_swf_player.js';let player;window.show=async key=>{if(player)destroyLocalRufflePlayer(player);player=(await loadLocalRuffleRuntime()).createPlayer();document.querySelector('#host').replaceChildren(player);player.style.width=player.style.height='384px';await player.ruffle(1).load({data:await(await fetch('/__qa/m847/'+key+'.swf')).arrayBuffer(),swfFileName:'group.swf',autoplay:'on',unmuteOverlay:'hidden',splashScreen:false,contextMenu:'off',allowScriptAccess:false,allowNetworking:'none',openUrlMode:'deny',wmode:'transparent',letterbox:'off',scale:'showAll',salign:'LT',forceScale:true,forceAlign:true,logLevel:'error'});await new Promise(r=>setTimeout(r,70));};window.ready=true;</script>'''

async def main():
 rows=json.loads((REPO/'tests/fixtures/m847_legacy_parts.json').read_bytes());jobs={};bindings=[]
 for index,(body,total,groups) in enumerate(SPECS):
  old=rows[index];sha=old['derived']['sourceSha256'];file=SOURCE/(sha+'.swf')
  if not file.is_file():
   import urllib.request
   SOURCE.mkdir(parents=True,exist_ok=True);url=old['source']['url'];assert url.startswith('/') and not url.startswith('//')
   req=urllib.request.Request('https://bangbang.goltong.io.vn'+url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://bangbang.goltong.io.vn/html5/'})
   with urllib.request.urlopen(req,timeout=35) as response:file.write_bytes(response.read())
  raw=file.read_bytes();assert hashlib.sha256(raw).hexdigest()==sha
  d=zlib.decompress(raw[8:]) if raw[:3]==b'CWS' else raw[8:];pos=(5+4*(d[0]>>3)+7)//8;tags=list(read_tags(d,pos+4))
  root=states(tags)[0];named={v['name'].rstrip(b'\0').decode():v for v in root.values()}
  clips={struct.unpack_from('<H',p)[0]:(struct.unpack_from('<H',p,2)[0],list(read_tags(p,4))) for k,p in tags if k==39}
  assert all(k not in [12,59,72,82,76] for k,p in tags)
  body_states=states(clips[body][1]);assert len(body_states)==total
  direct=direct_tree(tags)
  layers=[];shadow=struct.unpack('<H',named['shadow']['char'])[0]
  for depth,count in [(0,clips[shadow][0])]+groups:
   is_shadow=depth==0;fields=[named['shadow']] if is_shadow else [s[depth] for s in body_states]
   ids=[struct.unpack('<H',f['char'])[0] for f in fields]
   clock='body' if is_shadow and count>1 or index==1 and depth==5 else 'stage' if count>1 else 'static'
   if clock=='stage':assert len(set(ids))==1
   assert all(not(set(f)-{'char','matrix','name','blend','color'}) for f in fields),('Parent attributes',index,depth,[(k,v.hex()) for k,v in fields[0].items() if k not in ['char','matrix','name','blend']])
   blend='invert' if fields[0].get('blend')==b'\x0d' else 'normal'
   assert all(f.get('blend',b'\x01') in [b'\x01',b'\x0d'] for f in fields)
   colors=[f.get('color') for f in fields];assert len(set(colors))==1,('Changing parent colors',index,depth)
   keys=[]
   for frame in range(1,count+1):
    char=ids[frame-1] if clock=='body' and len(ids)>1 else ids[0]
    child_frame=frame if clock!='body' or len(set(ids))==1 else 1
    key=f's{index}-c{char}-f{child_frame}-'+hashlib.sha256(colors[0] or b'').hexdigest()[:8];keys.append(key)
    if key not in jobs:(OUT/(key+'.swf')).write_bytes(wrapper(raw,char,child_frame,colors[0]));jobs[key]=None
    # The only spatially filtered/masked subclips remain raster groups.
    if (index,char) not in [(0,57),(2,28),(2,32)]:
     try:DIRECT[key]=direct(char,child_frame,colors[0])
     except (AssertionError,KeyError):pass
   root_m=matrix(named['shadow' if is_shadow else 'body'].get('matrix',b'\0'),0)[0]
   assert root_m['a']==root_m['d']==1 and root_m['b']==root_m['c']==0
   placements=[I] if is_shadow else [matrix(f.get('matrix',b'\0'),0)[0] for f in fields]
   layers.append({'name':'shadow' if is_shadow else 'depth'+str(depth),'sourceDepth':depth,'sourceClipIds':ids,'keys':keys,'rootPlacement':root_m,'placements':placements,'nativeClock':clock,'nativeBlend':blend})
  bindings.append({'logical':'zh_CN/tank/body/'+old['name'],'sha256':sha,'bodyClip':body,'bodyFrames':total,'layers':layers,'old':old})
 spec=importlib.util.spec_from_file_location('preview',REPO/'tests/preview_lobby_hud.py');preview=importlib.util.module_from_spec(spec);spec.loader.exec_module(preview)
 class Handler(preview.Handler):
  def do_GET(self):
   if self.path=='/qa.html':return self.send(HTML.encode(),'text/html')
   if self.path.startswith('/__qa/m847/'):
    f=OUT/Path(self.path).name
    if f.is_file():return self.send(f.read_bytes(),'application/octet-stream')
   return super().do_GET()
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  async with async_playwright() as pw:
   browser=await pw.chromium.launch(channel='chrome',headless=True);page=await browser.new_page(viewport={'width':500,'height':500},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   await page.goto(f'http://127.0.0.1:{server.server_port}/qa.html');await page.wait_for_function('window.ready',timeout=90000)
   for i,key in enumerate(jobs):
    png=GENERATED/(key+'.png')
    if not png.is_file():await page.evaluate('k=>show(k)',key);await page.locator('#host').screenshot(path=str(png),omit_background=True)
    if i%40==0:print(f'{i+1}/{len(jobs)} {key}',flush=True)
   await browser.close();assert not errors,errors
 finally:server.shutdown();server.server_close()
 packed={}
 for index,b in enumerate(bindings):
  layers=b.pop('layers');old=b.pop('old')
  for layer in layers:
   keys=layer.pop('keys');sig=','.join(keys)+layer['nativeBlend']
   if sig not in packed:packed[sig]=atlas(f's{index}-{layer["name"]}',[GENERATED/(k+'.png') for k in keys],layer['nativeBlend']=='invert')
   layer.update(copy.deepcopy(packed[sig]))
  assets=list({a['url']:a for l in layers for a in l['assets']}.values())
  b['derived']={**old['derived'],'nativeCompositeSchema':'m847-source-depths/v1','layers':layers,'assets':assets,'asset':assets[0],'tool':'Pinned offline Ruffle source subclips; authored parent matrices, masks/filter groups, independent stage clocks'}
 data=json.dumps({'schemaVersion':1,'stageFps':24,'bindings':bindings},ensure_ascii=False,separators=(',',':')).encode()
 CATALOG_OUT.write_bytes(data)
 print(json.dumps({'sources':len(bindings),'sourceGroupSnapshots':len(jobs),'directBitmapFrames':len(DIRECT),'layers':sum(len(b['derived']['layers']) for b in bindings),'assets':len({a['url'] for b in bindings for a in b['derived']['assets']}),'catalogSHA':hashlib.sha256(data).hexdigest()}))
if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--source-root',type=Path,default=SOURCE);p.add_argument('--output',type=Path,default=OUT);p.add_argument('--write',action='store_true');args=p.parse_args()
 SOURCE=args.source_root.resolve();OUT=args.output.resolve();GENERATED=OUT/'generated';GENERATED.mkdir(parents=True,exist_ok=True)
 ASSET_DEST=REPO/'www/html5/assets_m847' if args.write else OUT/'assets';CATALOG_OUT=REPO/'www/html5/m847_complex_body_catalog.json' if args.write else OUT/'m847_complex_body_catalog.json'
 asyncio.run(main())
