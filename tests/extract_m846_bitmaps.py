"""Four audited bitmap-only source trees, preserving original pixels and matrices."""
import argparse,hashlib,json,struct,sys,urllib.request,zlib
from pathlib import Path
import numpy as np
from PIL import Image
REPO=Path(__file__).resolve().parent.parent
SOURCE_ROOT=REPO/'.work/m846/source'
sys.path.insert(0,str(REPO/'tests'))
from audit_skill_mask_pixels import read_tags,place,Bits
SPECS=[('gangtiexia_pf06_body.swf',30,29,1,12),('nangua_pf02_body.swf',5,55,1,24),('heibao_pf01_body.swf',20,37,16,8),('niumo_body_pf02.swf',6,27,16,20)]
OUT=REPO/'.work/m846/bitmaps'
ASSET_DEST=OUT/'assets'
CATALOG_OUT=OUT/'m846_skin_effects_catalog.json'

def signed(b,n):
    value=b.get(n);return value-(1<<n) if n and value&(1<<(n-1)) else value

def rect(data,pos):
    b=Bits(data,pos);n=b.get(5);return [signed(b,n)/20 for _ in range(4)],b.end()

def matrix(data,pos):
    b=Bits(data,pos);a=d=1.;c=e=0.
    if b.get(1):n=b.get(5);a=signed(b,n)/65536;d=signed(b,n)/65536
    if b.get(1):n=b.get(5);c=signed(b,n)/65536;e=signed(b,n)/65536
    n=b.get(5);x=signed(b,n)/20;y=signed(b,n)/20
    return {'a':a,'b':c,'c':e,'d':d,'x':x,'y':y},b.end()

I={'a':1,'b':0,'c':0,'d':1,'x':0,'y':0}
def multiply(p,q):
    return {'a':p['a']*q['a']+p['c']*q['b'],'b':p['b']*q['a']+p['d']*q['b'],
      'c':p['a']*q['c']+p['c']*q['d'],'d':p['b']*q['c']+p['d']*q['d'],
      'x':p['a']*q['x']+p['c']*q['y']+p['x'],'y':p['b']*q['x']+p['d']*q['y']+p['y']}

def state(tags,target):
    result={};frame=1
    for k,p in tags:
        if k==1:frame+=1
        if frame>target:continue
        if k in [26,70]:
            depth,move,fields=place(k,p)
            assert not (set(fields)-{'char','matrix','name'}),'Color/mask/filter/script needs separate audit'
            if not move:result[depth]={}
            result.setdefault(depth,{}).update(fields)
        elif k==28:result.pop(struct.unpack_from('<H',p)[0],None)
    return result

def parse_shape(kind,p,bitmaps,corner_tolerance=.0001):
    bounds,pos=rect(p,2);count=p[pos];pos+=1
    if count==255:count=struct.unpack_from('<H',p,pos)[0];pos+=2
    fills=[]
    for _ in range(count):
        ft=p[pos];bitmap=struct.unpack_from('<H',p,pos+1)[0];pos+=3
        assert ft in [0x41,0x43],'Only clipped bitmap fills audited'
        m,pos=matrix(p,pos)
        for key in ['a','b','c','d']:m[key]/=20
        fills.append({'bitmap':bitmap,'matrix':m,'fillType':ft})
    assert p[pos]==0,'Line styles not allowed';pos+=1
    b=Bits(p,pos);nf=b.get(4);nl=b.get(4);x=y=0;points=[];used=set()
    while True:
        if b.get(1):
            straight=b.get(1);n=b.get(4)+2;assert straight,'Curves need separate source audit'
            if b.get(1):x+=signed(b,n);y+=signed(b,n)
            elif b.get(1):y+=signed(b,n)
            else:x+=signed(b,n)
            points.append((x/20,y/20))
        else:
            flags=b.get(5)
            if flags==0:break
            assert not flags&16,'New styles not allowed'
            if flags&1:n=b.get(5);x=signed(b,n);y=signed(b,n);points.append((x/20,y/20))
            if flags&2:used.add(b.get(nf))
            if flags&4:used.add(b.get(nf))
            if flags&8:assert b.get(nl)==0
    used.discard(0);assert len(used)==1
    fill=fills[next(iter(used))-1];assert fill['bitmap']!=65535
    bmp=bitmaps[fill['bitmap']];m=fill['matrix'];w,h=bmp.size
    corners=[(m['a']*x+m['c']*y+m['x'],m['b']*x+m['d']*y+m['y']) for x,y in [(0,0),(w,0),(w,h),(0,h)]]
    expected=[min(x for x,y in corners),max(x for x,y in corners),min(y for x,y in corners),max(y for x,y in corners)]
    assert max(abs(x-y) for x,y in zip(bounds,expected))<.051,(bounds,expected)
    assert all(any(abs(x-u)<=corner_tolerance and abs(y-v)<=corner_tolerance for u,v in corners)
      for x,y in points),'Bitmap is clipped to a nonrectangular shape'
    return fill

def pack(name,images):
    unique={};refs=[];page=Image.new('RGBA',(2048,2048));x=y=1;rowh=0;maxx=maxy=1
    for image in images:
        digest=hashlib.sha256(struct.pack('<II',*image.size)+image.tobytes()).hexdigest()
        if digest not in unique:
            if x+image.width+1>2048:x=1;y+=rowh+2;rowh=0
            assert y+image.height+1<=2048
            unique[digest]=(x,y,image.width,image.height);page.paste(image,(x,y));maxx=max(maxx,x+image.width);maxy=max(maxy,y+image.height);x+=image.width+2;rowh=max(rowh,image.height)
        refs.append(unique[digest])
    page=page.crop((0,0,maxx+1,maxy+1));temp=OUT/(name+'.png');page.save(temp,optimize=True);raw=temp.read_bytes();sha=hashlib.sha256(raw).hexdigest();dest=ASSET_DEST;dest.mkdir(parents=True,exist_ok=True);(dest/(sha+'.png')).write_bytes(raw)
    asset={'url':'/html5/assets_m846/'+sha+'.png','sha256':sha,'width':page.width,'height':page.height,'bytes':len(raw),'category':'derived-swf-atlas'}
    return asset,refs

def main():
    published=json.loads((REPO/'www/html5/m846_skin_effects_catalog.json').read_text(encoding='utf-8'))
    rows=[{'name':Path(b['logical']).name,'part':{'source':{'logical':b['logical'],'sha256':b['sha256']},'derived':b['derived']}} for b in published['bindings']];bindings=[];audit=[]
    for spec in SPECS:
        row=next(r for r in rows if r['name']==spec[0]);source=row['part']['source'];file=SOURCE_ROOT/(source['sha256']+'.swf')
        if not file.is_file():
            SOURCE_ROOT.mkdir(parents=True,exist_ok=True)
            request=urllib.request.Request('https://bangbang.goltong.io.vn/html5/assets/m81314/original/'+source['sha256']+'.swf',headers={'User-Agent':'Mozilla/5.0','Referer':'https://bangbang.goltong.io.vn/html5/'})
            with urllib.request.urlopen(request,timeout=35) as response:file.write_bytes(response.read())
        raw=file.read_bytes();assert hashlib.sha256(raw).hexdigest()==source['sha256'];d=zlib.decompress(raw[8:]) if raw[:3]==b'CWS' else raw[8:];pos=(5+4*(d[0]>>3)+7)//8+4;tags=list(read_tags(d,pos));sprites={};bitmaps={};shapes={}
        assert not any(k in [12,59,72,82,76] for k,p in tags)
        for k,p in tags:
            if k==39:sprites[struct.unpack_from('<H',p)[0]]=list(read_tags(p,4))
            if k==36:
                bid,fmt,w,h=struct.unpack_from('<HBHH',p);assert fmt in [3,5]
                if fmt==5:argb=np.frombuffer(zlib.decompress(p[7:]),np.uint8).reshape((h,w,4))
                else:
                    count=p[7]+1;data=np.frombuffer(zlib.decompress(p[8:]),np.uint8);palette=data[:count*4].reshape((count,4));indices=data[count*4:].reshape((h,(w+3)//4*4))[:,:w];argb=palette[indices][:,:,[3,0,1,2]]
                alpha=argb[:,:,:1].astype(np.uint32);rgb=argb[:,:,1:].astype(np.uint32);assert np.all(rgb<=alpha),'Source bitmap is not premultiplied ARGB'
                rgb=np.divide(rgb*255+alpha//2,alpha,out=np.zeros_like(rgb),where=alpha>0,casting='unsafe').clip(0,255).astype('uint8');rgba=np.concatenate((rgb,alpha.astype('uint8')),axis=2);bitmaps[bid]=Image.fromarray(rgba)
        for k,p in tags:
            if k in [2,32]:shapes[struct.unpack_from('<H',p)[0]]=parse_shape(k,p,bitmaps)
        root=state(tags,1);named={f['name'].rstrip(b'\0').decode():f for f in root.values()};body=spec[1];effect=spec[2];shadow=struct.unpack('<H',named['shadow']['char'])[0];layers=[]
        for group,count in [('shadow',1),('base',spec[3]),('effect',spec[4])]:
            frames=[];images=[]
            for frame in range(1,count+1):
                body_state=state(sprites[body],frame if group=='base' else 1)
                if group=='shadow':s=state(sprites[shadow],1);assert len(s)==1;f=next(iter(s.values()));local=matrix(f.get('matrix',b'\0'),0)[0]
                elif group=='base':f=body_state[1];local=matrix(f.get('matrix',b'\0'),0)[0]
                else:
                    parent=body_state[2];assert struct.unpack('<H',parent['char'])[0]==effect;s=state(sprites[effect],frame);assert len(s)==1;f=next(iter(s.values()));local=multiply(matrix(parent.get('matrix',b'\0'),0)[0],matrix(f.get('matrix',b'\0'),0)[0])
                shape=shapes[struct.unpack('<H',f['char'])[0]];images.append(bitmaps[shape['bitmap']]);affine=multiply(local,shape['matrix']);frames.append({'sourceFrame':frame,'nativeAffineMatrix':affine,'sourceFillType':shape['fillType'],'sourceBitmapId':shape['bitmap'],'empty':False,'offsetX':0,'offsetY':0})
            asset,crops=pack(Path(spec[0]).stem+'-'+group,images)
            for f,(x,y,w,h) in zip(frames,crops):f.update(sx=x,sy=y,w=w,h=h,asset=asset)
            placement=matrix(named['shadow' if group=='shadow' else 'body']['matrix'],0)[0];assert placement['a']==placement['d']==1 and placement['b']==placement['c']==0
            layers.append({'name':group,'sourceFrameCount':count,'placement':placement,'frames':frames,'asset':asset,'assets':[asset],'nativeClock':'stage' if group=='effect' else 'static' if group=='shadow' else 'body','nativeBlend':'normal'})
        derived={**row['part']['derived'],'nativeCompositeSchema':'m846-independent-effects/v2','layers':layers,'assets':list({l['asset']['url']:l['asset'] for l in layers}.values()),'asset':layers[1]['asset'],'tool':'Original lossless bitmap extraction + authored affine/rectangular clipped fill; no re-rasterization'}
        bindings.append({'logical':source['logical'],'sha256':source['sha256'],'bodyClip':body,'effectClip':effect,'bodyFrames':spec[3],'effectFrames':spec[4],'derived':derived});audit.append({'logical':source['logical'],'sha256':source['sha256'],'bitmaps':len(bitmaps),'rectangularBitmapShapes':len(shapes),'fillTypes':sorted(set(s['fillType'] for s in shapes.values()))})
    raw=json.dumps({'schemaVersion':1,'stageFps':24,'bindings':bindings},ensure_ascii=False,separators=(',',':')).encode();CATALOG_OUT.write_bytes(raw);sha=hashlib.sha256(raw).hexdigest();(OUT/'source-audit.json').write_text(json.dumps(audit,indent=2));print(json.dumps({'catalogSha256':sha,'sources':audit}))
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--source-root',type=Path,default=SOURCE_ROOT);parser.add_argument('--output',type=Path,default=OUT);parser.add_argument('--write',action='store_true')
    args=parser.parse_args();SOURCE_ROOT=args.source_root.resolve();OUT=args.output.resolve();OUT.mkdir(parents=True,exist_ok=True);ASSET_DEST=REPO/'www/html5/assets_m846' if args.write else OUT/'assets';CATALOG_OUT=REPO/'www/html5/m846_skin_effects_catalog.json' if args.write else OUT/'m846_skin_effects_catalog.json'
    main()
