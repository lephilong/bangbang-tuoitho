"""Local AVM2 probe of held-parent rewind with original descendant timelines."""
import argparse,asyncio,hashlib,importlib.util,json,struct,subprocess,sys,threading,urllib.request,zlib
from pathlib import Path
from http.server import ThreadingHTTPServer
from playwright.async_api import async_playwright
REPO=Path(__file__).resolve().parent.parent
SOURCE_ROOT=REPO/'.work/m846/source'
sys.path.insert(0,str(REPO/'tests'))
from audit_skill_mask_pixels import read_tags,tag,rect
OUT=REPO/'.work/m846/parent-loops'
DRIVER=REPO/'tests/fixtures/m846'
JAVA='java'
FFDEC=None
def source_file(sha,url):
 file=SOURCE_ROOT/(sha+'.swf')
 if not file.is_file():
  SOURCE_ROOT.mkdir(parents=True,exist_ok=True);request=urllib.request.Request('https://bangbang.goltong.io.vn'+url,headers={'User-Agent':'Mozilla/5.0','Referer':'https://bangbang.goltong.io.vn/html5/'})
  with urllib.request.urlopen(request,timeout=35) as response:file.write_bytes(response.read())
 assert hashlib.sha256(file.read_bytes()).hexdigest()==sha
 return file

def unpack(raw):
 d=zlib.decompress(raw[8:]) if raw[:3]==b'CWS' else raw[8:];pos=(5+4*(d[0]>>3)+7)//8;return d,pos,list(read_tags(d,pos+4))

def prepare():
 compiled=(OUT/'compiled.swf').read_bytes();_,_,tags=unpack(compiled);code=[tag(k,p) for k,p in tags if k in (82,76)]
 assert len(code)==2 and any(b'qaTree' in p for k,p in tags if k==82)
 records=[{'logical':'zh_CN/tank/body/shuren_pf01_body.swf','sha256':'568dae39787bf5fb72d14febe7c82c4dcf14890d88eb8cb428b0b7b4affac1a4','bodyFrames':100,'file':source_file('568dae39787bf5fb72d14febe7c82c4dcf14890d88eb8cb428b0b7b4affac1a4','/rez/zh_CN/tank/body/044013ae110afec96d6ffc3488a96e8a.swf')}]
 for row in json.loads((REPO/'tests/fixtures/m846_legacy_parts.json').read_text(encoding='utf-8')):
  src=row['part']['source'];records.append({'logical':src['logical'],'sha256':src['sha256'],'bodyFrames':row['part']['derived']['animation']['nativeEndExclusive'],'file':source_file(src['sha256'],src['url'])})
 for i,r in enumerate(records):
  raw=r.pop('file').read_bytes();assert hashlib.sha256(raw).hexdigest()==r['sha256'];d,pos,tags=unpack(raw);assert not any(k in (12,59,72,82,76) for k,p in tags)
  parts=[]
  for k,p in tags:
   if k==1:parts.extend(code)
   parts.append(tag(k,p))
  payload=rect([-256,256,-256,256])+d[pos:pos+4]+b''.join(parts)
  (OUT/f'{i}.swf').write_bytes(b'FWS'+raw[3:4]+struct.pack('<I',len(payload)+8)+payload)
 return records

HTML='''<!doctype html><div id="host" style="width:512px;height:512px"></div><script type="module">
import {loadLocalRuffleRuntime,destroyLocalRufflePlayer} from '/html5/m82_swf_player.js';let player;
window.mount=async i=>{window.ready=false;if(player)destroyLocalRufflePlayer(player);const r=await loadLocalRuffleRuntime();player=r.createPlayer();document.querySelector('#host').append(player);player.style.width='512px';player.style.height='512px';window.api=player.ruffle(1);await api.load({data:await(await fetch('/__qa/probes/'+i+'.swf')).arrayBuffer(),swfFileName:'probe.swf',autoplay:'on',unmuteOverlay:'hidden',splashScreen:false,contextMenu:'off',allowScriptAccess:true,allowNetworking:'all',openUrlMode:'deny',wmode:'transparent',letterbox:'off',scale:'showAll',logLevel:'error'});window.ready=true;};window.qaReady=true;
</script>'''

async def main():
 body=source_file('568dae39787bf5fb72d14febe7c82c4dcf14890d88eb8cb428b0b7b4affac1a4','/rez/zh_CN/tank/body/044013ae110afec96d6ffc3488a96e8a.swf').read_bytes();cannon=source_file('ae71388c01886563829c04e4a317dd9650ce585a3e24feb9861d285063efbab1','/rez/zh_CN/tank/cannon/224f4e6963f6d6ef0d74c5b702300bd1.swf').read_bytes()
 d,pos,tags=unpack(body);_,_,ct=unpack(cannon);code=[tag(k,p) for k,p in ct if k in (82,76)];parts=[]
 for k,p in tags:
  if k==1:parts.extend(code)
  parts.append(tag(k,p))
 payload=d[:pos+4]+b''.join(parts);seed=OUT/'input.swf';seed.write_bytes(b'FWS'+body[3:4]+struct.pack('<I',len(payload)+8)+payload)
 command=[JAVA,'-Djava.awt.headless=true','-XX:ActiveProcessorCount=4','-Xmx768m','-jar',str(FFDEC),'-onerror','abort','-importScript',str(seed),str(OUT/'compiled.swf'),str(DRIVER)]
 subprocess.run(command,check=True,capture_output=True)
 records=prepare();spec=importlib.util.spec_from_file_location('preview',REPO/'tests/preview_lobby_hud.py');preview=importlib.util.module_from_spec(spec);spec.loader.exec_module(preview)
 class Handler(preview.Handler):
  def do_GET(self):
   path=self.path.split('?')[0]
   if path=='/__qa/parents.html':return self.send(HTML.encode(),'text/html')
   if path.startswith('/__qa/probes/'):
    f=OUT/Path(path).name
    if f.is_file():return self.send(f.read_bytes(),'application/octet-stream')
   return super().do_GET()
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  async with async_playwright() as p:
   browser=await p.chromium.launch(channel='chrome',headless=True);page=await browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   base=f'http://127.0.0.1:{server.server_port}'
   await page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base+'/') else route.abort())
   await page.goto(base+'/__qa/parents.html');await page.wait_for_function('window.qaReady',timeout=90000)
   results=[]
   for i,r in enumerate(records):
    await page.evaluate('i=>mount(i)',i)
    await page.wait_for_function('window.ready&&window.api.callExternalInterface("qaTree")?.includes("|")',timeout=10000)
    await page.wait_for_function('window.api.callExternalInterface("qaTree").split("|").slice(1).every(v=>Number(v.split("=")[1])>1)',timeout=10000)
    steps=await page.evaluate('''total=>{api.suspend();const before=api.callExternalInterface('qaTree'),steps=[{operation:'before',tree:before}];for(const f of [Math.max(1,total-1),0,1,Math.max(1,Math.floor(total/2)),0]){api.callExternalInterface('qaStep',f);steps.push({operation:'gotoAndStop('+f+')',tree:api.callExternalInterface('qaTree')});}return steps;}''',r['bodyFrames'])
    phases=steps[0]['tree'].split('|')[1:];assert phases
    assert all(s['tree'].split('|')[1:]==phases for s in steps),steps
    old=steps[-1]['tree'];await page.evaluate('api.resume()');await page.wait_for_function('(old)=>api.callExternalInterface("qaTree")!==old',arg=old,timeout=5000)
    after=await page.evaluate('()=>{api.suspend();return api.callExternalInterface("qaTree")}');assert after!=old
    results.append({**r,'steps':steps,'resumedTree':after,'rewindRetainsDescendants':True,'descendantsContinueAfterResume':True})
   await browser.close();assert not errors,errors
   result={'passed':True,'scope':'Original source timelines with local AS3 driver, pinned offline Ruffle; not Adobe Flash or live game server','sources':results,'pageErrors':errors,'externalBrowserRequestsBlocked':True,'probeCodeSha256':hashlib.sha256((DRIVER/'_fla/MainTimeline.as').read_bytes()).hexdigest()}
   (OUT/'result.json').write_text(json.dumps(result,indent=2));print(json.dumps({'passed':True,'sources':len(results),'rewindCases':sum(len(r['steps'])-1 for r in results),'pageErrors':errors}))
 finally:server.shutdown();server.server_close()
if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--java',default='java');parser.add_argument('--ffdec',type=Path,required=True);parser.add_argument('--source-root',type=Path,default=SOURCE_ROOT);parser.add_argument('--output',type=Path,default=OUT)
 args=parser.parse_args();JAVA=args.java;FFDEC=args.ffdec.resolve();SOURCE_ROOT=args.source_root.resolve();OUT=args.output.resolve();OUT.mkdir(parents=True,exist_ok=True)
 asyncio.run(main())
