import sys,json,struct,hashlib,asyncio
from pathlib import Path
repo=Path(__file__).resolve().parent.parent;sys.path.insert(0,str(repo/'tests'))
import probe_m846_parent_loops as p
import argparse
parser=argparse.ArgumentParser(description='Offline AVM2 parent/child phase probe for the three M847 sources');parser.add_argument('--output',type=Path,default=repo/'.work/m847/parent-loops');parser.add_argument('--source-root',type=Path,default=repo/'.work/m846/source');parser.add_argument('--ffdec',type=Path,required=True);parser.add_argument('--java',default='java');args=parser.parse_args()
p.OUT=args.output.resolve();p.OUT.mkdir(parents=True,exist_ok=True);p.SOURCE_ROOT=args.source_root.resolve();p.FFDEC=args.ffdec.resolve();p.JAVA=args.java
def prepare():
 _,_,tags=p.unpack((p.OUT/'compiled.swf').read_bytes());code=[p.tag(k,d) for k,d in tags if k in [82,76]];assert len(code)==2
 records=[]
 for i,b in enumerate(json.loads((repo/'www/html5/m847_complex_body_catalog.json').read_bytes())['bindings']):
  raw=(p.SOURCE_ROOT/(b['sha256']+'.swf')).read_bytes();assert hashlib.sha256(raw).hexdigest()==b['sha256'];d,pos,tags=p.unpack(raw);parts=[];assert not any(k in [12,59,72,82,76] for k,v in tags)
  for k,v in tags:
   if k==1:parts.extend(code)
   parts.append(p.tag(k,v))
  payload=p.rect([-256,256,-256,256])+d[pos:pos+4]+b''.join(parts);(p.OUT/f'{i}.swf').write_bytes(b'FWS'+raw[3:4]+struct.pack('<I',len(payload)+8)+payload)
  records.append({'logical':b['logical'],'sha256':b['sha256'],'bodyFrames':b['bodyFrames']})
 return records
p.prepare=prepare
asyncio.run(p.main())
