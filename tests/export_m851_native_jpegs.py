from pathlib import Path
import hashlib,io,json,struct,sys,zlib
from PIL import Image
import argparse
parser=argparse.ArgumentParser(description='Export original JPEG3 payloads for native decoder capture; validate decoded alpha byte for byte.')
parser.add_argument('--workspace',type=Path,required=True);parser.add_argument('--captures',type=Path)
args=parser.parse_args();ROOT=args.workspace.resolve();REPO=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(REPO/'tests'))
from audit_skill_mask_pixels import rect,tag,read_tags,serialize_place
from audit_m846_rotation import matrix
out=ROOT/'outputs/m851-native-jpegs';out.mkdir(exist_ok=True)

def pack(bits):
 bits+='0'*(-len(bits)%8);return int(bits,2).to_bytes(len(bits)//8,'big')
def shape(bitmap,w,h):
 bits='00001100001001'
 for dx,dy in [(w*20,0),(0,h*20),(-w*20,0),(0,-h*20)]:
  value=dx or dy;n=abs(value).bit_length()+1
  bits+='11'+format(n-2,'04b')+'0'+('1' if dy else '0')+format(value&((1<<n)-1),f'0{n}b')
 bits+='000000'
 return struct.pack('<H',60000)+rect([0,w,0,h])+b'\x01\x43'+struct.pack('<H',bitmap)+matrix(20,0,0,20,0,0)+b'\x00\x10'+pack(bits)

catalog=json.loads((REPO/'www/html5/m850_native_body_catalog.json').read_bytes());cases=[]
for index,b in enumerate(catalog['bindings']):
 raw=(ROOT/'work/remaining-native-source'/(b['sha256']+'.swf')).read_bytes();assert hashlib.sha256(raw).hexdigest()==b['sha256']
 d=zlib.decompress(raw[8:]) if raw[:3]==b'CWS' else raw[8:];pos=(5+4*(d[0]>>3)+7)//8
 for k,p in read_tags(d,pos+4):
  if k!=35:continue
  bid,size=struct.unpack_from('<HI',p);jpeg=p[6:6+size]
  if jpeg[:4]==b'\xff\xd9\xff\xd8':jpeg=jpeg[2:]
  if not jpeg.startswith(b'\xff\xd8'):continue
  im=Image.open(io.BytesIO(jpeg));w,h=im.size;assert w<256 and h<256
  key=f's{index}-b{bid}';alpha=zlib.decompress(p[6+size:]);assert len(alpha)==w*h
  payload=rect([-256,256,-256,256])+struct.pack('<HH',24*256,1)+tag(69,struct.pack('<I',9))+tag(35,p)+tag(32,shape(bid,w,h))+serialize_place(1,{'char':struct.pack('<H',60000),'matrix':b'\0'})+tag(1,b'')+tag(0,b'')
  wrapper=b'FWS'+raw[3:4]+struct.pack('<I',len(payload)+8)+payload;(out/(key+'.swf')).write_bytes(wrapper)
  (out/(key+'.alpha')).write_bytes(alpha)
  cases.append({'key':key,'id':key,'sourceIndex':index,'bitmapId':bid,'sourceSha256':b['sha256'],'payloadSha256':hashlib.sha256(p).hexdigest(),'jpegSha256':hashlib.sha256(jpeg).hexdigest(),'alphaSha256':hashlib.sha256(alpha).hexdigest(),'width':w,'height':h,'wrapperSha256':hashlib.sha256(wrapper).hexdigest()})
(out/'cases.json').write_bytes(json.dumps(cases,indent=2).encode())

if args.captures:
 captures=args.captures.resolve();record=json.loads((captures/'result.json').read_bytes())
 assert record['projectorSha256']=='9d51df0c26e9ec4717a3da2e184cde831ca139d49e4a7c2f9e26028f8c4dfa52'
 assert record['privateDesktop'] and not record['desktopSwitched'] and not record['inputInjected'] and record['sourceSnapshotsScriptFree'] and record['quality']=='MEDIUM' and not record['errors']
 by_key={c['id']:c for c in record['cases']}
 for c in cases:
  photo=captures/(c['key']+'.png');capture=by_key[c['key']]
  assert capture['sourceSnapshotSha256']==c['wrapperSha256'] and hashlib.sha256(photo.read_bytes()).hexdigest()==capture['pngSha256']
  image=Image.open(photo).convert('RGBA').crop((256,256,256+c['width'],256+c['height']))
  assert image.getchannel('A').tobytes()==(out/(c['key']+'.alpha')).read_bytes(),c['key']
  image.save(out/(c['key']+'.png'));c['decodedSha256']=hashlib.sha256((out/(c['key']+'.png')).read_bytes()).hexdigest();c['nativeCaptureSha256']=capture['pngSha256']
 manifest={k:record[k] for k in ['runtime','projectorSha256','privateDesktop','desktopSwitched','inputInjected','sourceSnapshotsScriptFree','quality']}
 manifest.update(scope='Original DefineBitsJPEG3 payloads with self-authored unit bitmap rectangles; decoder pixels without parent transforms or scene effects',cases=cases)
 (out/'manifest.json').write_bytes(json.dumps(manifest,indent=2).encode())
 print(json.dumps({'nativeDecodedBitmaps':len(cases),'allAlphaBytesMatch':True}))
else:print(json.dumps({'scriptFreeBitmapWrappers':len(cases),'cases':str(out/'cases.json')}))
