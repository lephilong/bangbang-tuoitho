"""Source-only raster conversion; no gameplay code or generated replacement art."""
import asyncio,copy,hashlib,importlib.util,json,struct,threading
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.async_api import async_playwright
from PIL import Image
from audit_complex_body import REPO,OUT,VP,BODY_SHA,wrapper,HTML,source_bytes,prepare

COUNTS={'shadow':1,'base':1,'leaves':40,'masked-add':100,'glow':25,'masked-top':100}
GENERATED=OUT/'generated';GENERATED.mkdir(parents=True,exist_ok=True)

def atlas(group,frames):
    unique={};crops=[];refs=[]
    for i,path in enumerate(frames):
        im=Image.open(path).convert('RGBA');bbox=im.getbbox();empty=not bbox
        if empty:bbox=(0,0,1,1);im=Image.new('RGBA',(1,1))
        else:im=im.crop(bbox)
        digest=hashlib.sha256(struct.pack('<II',*im.size)+im.tobytes()).hexdigest()
        if digest not in unique:unique[digest]=len(crops);crops.append(im)
        refs.append((unique[digest],bbox,empty))
    pages=[];placements=[];x=y=1;rowh=0;page=Image.new('RGBA',(2048,2048));usedx=usedy=1
    for im in crops:
        w,h=im.size
        if x+w+1>2048:x=1;y+=rowh+2;rowh=0
        if y+h+1>2048:
            pages.append(page.crop((0,0,usedx+1,usedy+1)));page=Image.new('RGBA',(2048,2048));x=y=1;rowh=0;usedx=usedy=1
        placements.append((len(pages),x,y,w,h));page.paste(im,(x,y));usedx=max(usedx,x+w);usedy=max(usedy,y+h);x+=w+2;rowh=max(rowh,h)
    pages.append(page.crop((0,0,usedx+1,usedy+1)))
    assets=[];dest=REPO/'www/html5/assets_m845';dest.mkdir(exist_ok=True)
    for i,page in enumerate(pages):
        temp=GENERATED/f'{group}-{i}.png';page.save(temp,optimize=True);data=temp.read_bytes();sha=hashlib.sha256(data).hexdigest();(dest/(sha+'.png')).write_bytes(data)
        assets.append({'url':'/html5/assets_m845/'+sha+'.png','sha256':sha,'width':page.width,'height':page.height,'bytes':len(data),'category':'derived-swf-atlas'})
    metadata=[]
    for i,(ref,bbox,empty) in enumerate(refs):
        page,x,y,w,h=placements[ref]
        metadata.append({'sx':x,'sy':y,'w':w,'h':h,'offsetX':VP[0]+bbox[0]-(10 if group=='shadow' else 0),'offsetY':VP[1]+bbox[1]-(9 if group=='shadow' else 0),'sourceFrame':i+1,'empty':empty,'asset':assets[page]})
    return {'name':group,'asset':assets[0],'assets':assets,'frames':metadata,'sourceFrameCount':len(frames),
      'placement':{'a':1,'b':0,'c':0,'d':1,'x':10 if group=='shadow' else 0,'y':9 if group=='shadow' else 0},'nativeClock':'stage' if group in ('leaves','glow') else 'static' if group in ('shadow','base') else 'body',
      'nativeBlend':'add' if group=='masked-add' else 'normal'}

async def main():
    cases=prepare()
    raw=source_bytes('zh_CN/tank/body/shuren_pf01_body.swf',BODY_SHA,'/rez/zh_CN/tank/body/044013ae110afec96d6ffc3488a96e8a.swf')
    tasks=[]
    for group,count in COUNTS.items():
        for i in range(count):
            body=i+1 if group in ('masked-add','masked-top') else 1;tick=i if group in ('leaves','glow') else 0
            key=f'bake-{group}-{i+1}';(OUT/(key+'.swf')).write_bytes(wrapper(raw,body,tick,group));tasks.append((group,key))
    spec=importlib.util.spec_from_file_location('preview',REPO/'tests/preview_lobby_hud.py');preview=importlib.util.module_from_spec(spec);spec.loader.exec_module(preview)
    class Handler(preview.Handler):
        def do_GET(self):
            path=self.path.split('?')[0]
            if path=='/__qa/complex.html':return self.send(HTML.encode(),'text/html')
            if path.startswith('/__qa/complex/'):
                file=OUT/Path(path).name
                if file.is_file():return self.send(file.read_bytes(),'application/json' if file.suffix=='.json' else 'application/octet-stream')
            return super().do_GET()
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        async with async_playwright() as p:
            browser=await p.chromium.launch(channel='chrome',headless=True);page=await browser.new_page(viewport={'width':500,'height':500},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            await page.goto(f'http://127.0.0.1:{server.server_port}/__qa/complex.html');await page.wait_for_function('window.qaReady',timeout=90000)
            for i,(group,key) in enumerate(tasks):
                await page.evaluate('(key)=>showCase(0,"native",key)',key);await page.locator('#host').screenshot(path=str(GENERATED/(key+'.png')),omit_background=True)
                if i%25==0:print(f'{i+1}/{len(tasks)} '+key,flush=True)
            await browser.close();assert not errors,errors
    finally:server.shutdown();server.server_close()
    layers=[atlas(group,[GENERATED/f'bake-{group}-{i+1}.png' for i in range(count)]) for group,count in COUNTS.items()]
    old=cases[0]['derived'];derived=copy.deepcopy(old)
    derived.update(nativeCompositeSchema='m845-groot-body/v1',tool='Source display-list groups rasterized with pinned offline Ruffle; RGBA atlas pack',layers=layers,
      assets=list({a['url']:a for l in layers for a in l['assets']}.values()))
    derived['asset']=layers[1]['asset']
    catalog={'schemaVersion':1,'sourceSha256':BODY_SHA,'logical':'zh_CN/tank/body/shuren_pf01_body.swf','stageFps':24,
      'sourceIndependentClips':{'11':20,'12':20,'13':20,'14':40,'29':25},'sourceBodyClip':{'id':36,'frames':100},'derived':derived}
    data=json.dumps(catalog,ensure_ascii=False,separators=(',',':')).encode();(REPO/'www/html5/m846_groot_rotation_catalog.json').write_bytes(data)
    print(json.dumps({'frames':sum(COUNTS.values()),'catalogSha256':hashlib.sha256(data).hexdigest(),'assets':len(derived['assets']),'encodedBytes':sum(a['bytes'] for a in derived['assets']),'decodedBytes':sum(a['width']*a['height']*4 for a in derived['assets'])}))

if __name__=='__main__':asyncio.run(main())
