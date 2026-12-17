"""Bounded public-source inventory, not a claim of visual parity."""
import argparse,concurrent.futures,hashlib,json,struct,sys,urllib.request,zlib
from pathlib import Path
REPO=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('inventory',type=Path,nargs='?',default=REPO/'.work/m846/inventory.json');parser.add_argument('--cache',type=Path,default=REPO/'.work/m846/source');parser.add_argument('--output',type=Path,default=REPO/'.work/m846/source-audit.json');args=parser.parse_args()
sys.path.insert(0,str(REPO/'tests'))
from audit_skill_mask_pixels import read_tags,place
rows=json.loads(args.inventory.read_text(encoding='utf-8'))['resources']
cached={}
folder=args.cache.resolve();folder.mkdir(parents=True,exist_ok=True);args.output.parent.mkdir(parents=True,exist_ok=True)

def inspect(row):
    result={**row}
    try:
        file=cached.get(row['sha256'],folder/(row['sha256']+'.swf'))
        if not file.is_file():
            assert row['url'].startswith('/') and not row['url'].startswith('//')
            req=urllib.request.Request('https://bangbang.goltong.io.vn'+row['url'],headers={'User-Agent':'Mozilla/5.0','Referer':'https://bangbang.goltong.io.vn/html5/'})
            with urllib.request.urlopen(req,timeout=35) as response:file.write_bytes(response.read())
        raw=file.read_bytes();assert hashlib.sha256(raw).hexdigest()==row['sha256']
        if raw[:3] not in [b'FWS',b'CWS']:raise ValueError('unsupported-swf-compression')
        data=zlib.decompress(raw[8:]) if raw[:3]==b'CWS' else raw[8:];pos=(5+4*(data[0]>>3)+7)//8
        result.update(bytes=len(raw),sourceFrameCount=struct.unpack_from('<H',data,pos+2)[0],sprites=[],rootNamed=[],masks=0,filters=0,blends=0,scripts=0)
        def visit(tags,root=False):
            for kind,p in tags:
                if kind in [12,59,72,82]:result['scripts']+=1
                if kind==39:
                    sid,count=struct.unpack_from('<HH',p);result['sprites'].append({'id':sid,'frames':count});visit(read_tags(p,4))
                if kind in [26,70]:
                    result['masks']+=int(bool(p[0]&64));result['filters']+=int(kind==70 and bool(p[1]&1));result['blends']+=int(kind==70 and bool(p[1]&2))
                    if root:
                        try:
                            _,_,f=place(kind,p)
                            if f.get('name') and f.get('char'):result['rootNamed'].append({'name':f['name'].rstrip(b'\0').decode('utf-8'),'id':struct.unpack('<H',f['char'])[0]})
                        except (AssertionError,ValueError,IndexError):pass
        visit(read_tags(data,pos+4),True)
        controlled={r['id'] for r in result['rootNamed'] if r['name'] in ['body','shadow','cannon']}
        result['independentCandidates']=[r for r in result['sprites'] if r['frames']>1 and r['id'] not in controlled]
        result['status']='source-hash-and-tags-verified'
    except Exception as e:result.update(status='unverified',reason=type(e).__name__)
    return result

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:result=list(pool.map(inspect,rows))
report={'scope':'228 source body/cannon files from merged catalog; tag inspection is not animation/visual verification','parts':result}
args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
good=[r for r in result if r['status']=='source-hash-and-tags-verified'];candidates=[r for r in good if r['kind']=='body' and r['scripts']==0 and r['independentCandidates']]
print(json.dumps({'parts':len(rows),'sourceTagsVerified':len(good),'unverified':len(rows)-len(good),'bodiesWithIndependentCandidates':len(candidates),'examples':[{'logical':r['logical'],'rootNamed':r['rootNamed'],'animatedSprites':[s for s in r['sprites'] if s['frames']>1],'mask':r['masks'],'filter':r['filters']} for r in candidates[:12]]},ensure_ascii=False))
