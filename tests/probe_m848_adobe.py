"""Capture self-authored, script-free source snapshots using signed Adobe Flash."""
import ctypes,ctypes.wintypes as w,hashlib,json,struct,subprocess,sys,threading,time,uuid,re
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from PIL import Image
import argparse,os,shutil
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--workspace',type=Path,required=True);parser.add_argument('--projector',type=Path);parser.add_argument('--ffdec',type=Path);parser.add_argument('--seed',type=Path);parser.add_argument('--java',default='java')
parser.add_argument('--case-list',type=Path);parser.add_argument('--output',type=Path)
for flag in ['small','runtime','medium','stone','groups']:parser.add_argument('--'+flag,action='store_true')
args=parser.parse_args();assert os.name=='nt','Private Windows desktop required; no visible-desktop fallback'
ROOT=args.workspace.resolve()
REPO=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(REPO/'tests'))
from probe_m846_parent_loops import unpack
from audit_skill_mask_pixels import tag,read_tags
OUT=args.output.resolve() if args.output else ROOT/('outputs/m848-adobe-medium-filters' if '--medium' in sys.argv else 'outputs/m848-adobe-runtime-filters' if '--runtime' in sys.argv else 'outputs/m848-adobe-filters');OUT.mkdir(parents=True,exist_ok=True)
JAVA=args.java
EXE=(args.projector or ROOT/'work/adobe-runtime/flashplayer.exe').resolve()
assert hashlib.sha256(EXE.read_bytes()).hexdigest()=='9d51df0c26e9ec4717a3da2e184cde831ca139d49e4a7c2f9e26028f8c4dfa52'
env=dict(os.environ,TASK_ADOBE_PROJECTOR_PATH=str(EXE))
signature=subprocess.run([shutil.which('pwsh') or 'powershell','-NoProfile','-Command',"$s=Get-AuthenticodeSignature -LiteralPath $env:TASK_ADOBE_PROJECTOR_PATH; if($s.Status -ne 'Valid' -or $s.SignerCertificate.Subject -notmatch 'Adobe Inc.'){exit 1}; 'Adobe signature valid'"],env=env,capture_output=True,creationflags=subprocess.CREATE_NO_WINDOW)
assert signature.returncode==0,'Adobe Authenticode signature must be valid: '+signature.stderr.decode(errors='replace')[-700:]
def script_free(raw):
 _,_,tags=unpack(raw)
 def visit(tags):
  for k,p in tags:
   assert k not in [12,59,72,82,76],'Only self-authored script-free snapshots may enter this renderer probe'
   if k==39:visit(read_tags(p,4))
 visit(tags)

CASES=[]
datasets=[('stone','m848-stone-pixels')] if '--stone' in sys.argv else [('m846','m846-skin-pixel-repro'),('m847','m847-complex-pixels'),('identity','m847-filter-identity')]
for label,folder in ([] if args.groups or args.case_list else datasets):
 p=ROOT/'outputs'/folder
 for c in json.loads((p/'cases.json').read_bytes()):
  if '--small' in sys.argv and c['key'] not in ['s0-b1-t5-r0-none','s0-b1-t5-r45-none','s0-b1-t5-r45-freeze','s0-b1-t5-r45-identity','s0-b8-t5-r90-freeze','s0-b1-t5-r225-none','s0-b1-t5-r225-freeze','s0-b1-t5-r225-golden','s0-b1-t5-r135-none']:continue
  file=p/(c['key']+'.swf')
  if '--runtime' in sys.argv:
   group=c.get('label',label);folder2={'m846':'m846-skin-pixel-repro','m847':'m847-complex-pixels','identity':'m847-filter-identity'}[group]
   key=c['key'].removeprefix(group+'-') if label=='stone' else c['key'];key=re.sub(r'-r[0-9]+-[a-z]+$','-r0-none',key);file=ROOT/'outputs'/folder2/(key+'.swf');assert file.is_file(),file
  CASES.append({**c,'label':label,'id':label+'-'+c['key'],'file':file,'runtimeTransform':'--runtime' in sys.argv,'stone':label=='stone'})
if '--groups' in sys.argv:
 for f in sorted((ROOT/'outputs/m847-complex').glob('s*.swf')):CASES.append({'id':'group-'+f.stem,'key':f.stem,'file':f,'width':384,'height':384})
if args.case_list:
 assert not(args.groups or args.runtime or args.stone or args.small),'Custom snapshots are captured without runtime mutation'
 case_file=args.case_list.resolve();assert case_file.is_relative_to(ROOT)
 for c in json.loads(case_file.read_bytes()):
  assert re.fullmatch(r'[A-Za-z0-9_-]{1,100}',c['key']) and c['id']==c['key'],'Custom snapshot names must be simple identifiers'
  file=(case_file.parent/(c['key']+'.swf')).resolve();assert file.is_relative_to(ROOT)
  CASES.append({**c,'bitmapWidth':c['width'],'bitmapHeight':c['height'],'file':file,'width':512,'height':512,'runtimeTransform':False})
done=[];event=threading.Event();errors=[];served={}
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*_):pass
 def do_GET(self):
  path=self.path.split('?')[0]
  if path=='/probe.swf':data=(OUT/'probe.swf').read_bytes();kind='application/x-shockwave-flash'
  elif path=='/cases.json':data=json.dumps([{'id':c['id'],'url':'/case/'+str(i)+'.swf','width':c.get('width',512),'height':c.get('height',512),'angle':c.get('angle',0),'filter':c.get('filter'),'runtimeTransform':c.get('runtimeTransform',False),'stone':c.get('stone',False)} for i,c in enumerate(CASES)]).encode();kind='application/json'
  elif path.startswith('/case/'):
   i=int(path.split('/')[-1].split('.')[0]);data=CASES[i]['file'].read_bytes();script_free(data);served[i]=hashlib.sha256(data).hexdigest();kind='application/x-shockwave-flash'
  elif path=='/crossdomain.xml':data=b'<cross-domain-policy><allow-access-from domain="127.0.0.1"/></cross-domain-policy>';kind='text/xml'
  else:self.send_error(404);return
  self.send_response(200);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
 def do_POST(self):
  n=int(self.headers['Content-Length']);assert n<=1048576
  data=self.rfile.read(n)
  if self.path.startswith('/image/'):
   i=int(self.path.split('/')[-1]);width=CASES[i].get('width',512);height=CASES[i].get('height',512);assert len(data)==width*height*4
   Image.frombytes('RGBA',(width,height),data,'raw','ARGB').save(OUT/(CASES[i]['id']+'.png'))
   done.append(CASES[i]['id'])
   if len(done)%50==0:print(f'Adobe {len(done)}/{len(CASES)}',flush=True)
  elif self.path=='/done':event.set()
  elif self.path=='/error':errors.append(data.decode(errors='replace'));event.set()
  self.send_response(200);self.end_headers();self.wfile.write(b'OK')
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);base=f'http://127.0.0.1:{server.server_port}'
driver=OUT/'driver/_fla';driver.mkdir(parents=True,exist_ok=True)
AS=r'''package _fla {
import flash.display.MovieClip;import flash.display.Loader;import flash.display.BitmapData;import flash.display.Sprite;import flash.display.DisplayObjectContainer;import flash.filters.ColorMatrixFilter;import flash.filters.ConvolutionFilter;
import flash.geom.Matrix;import flash.net.URLRequest;import flash.net.URLLoader;import flash.events.Event;import flash.events.IOErrorEvent;import flash.system.Capabilities;import flash.system.fscommand;import flash.utils.setTimeout;
public dynamic class MainTimeline extends MovieClip {
 private var request:URLLoader;private var child:Loader;private var carrier:Sprite;private var cases:Array;private var index:int=0;
 public function MainTimeline(){super();addFrameScript(0,ready);}
 private function ready():void{
  stop();while(numChildren>0)removeChildAt(0);stage.quality="high";
  request=new URLLoader();request.addEventListener(Event.COMPLETE,function(e:Event):void{cases=JSON.parse(String(request.data)) as Array;next();});request.load(new URLRequest("BASE/cases.json"));
 }
 private function fail(e:Event):void{post("/error",e.toString(),function(e:Event):void{fscommand("quit");});}
 private function post(path:String,data:Object,callback:Function):void{
  var req:URLRequest=new URLRequest("BASE"+path);req.method="POST";req.contentType="application/octet-stream";req.data=data;
  request=new URLLoader();request.addEventListener(Event.COMPLETE,callback);request.addEventListener(IOErrorEvent.IO_ERROR,function(e:Event):void{fscommand("quit");});request.load(req);
 }
 private function next():void{
  if(index>=cases.length){post("/done",Capabilities.version,function(e:Event):void{fscommand("quit");});return;}
  child=new Loader();child.contentLoaderInfo.addEventListener(Event.COMPLETE,loaded);child.contentLoaderInfo.addEventListener(IOErrorEvent.IO_ERROR,fail);carrier=new Sprite();addChild(carrier);carrier.addChild(child);child.load(new URLRequest("BASE"+cases[index].url));
 }
 private function loaded(e:Event):void{
  if(cases[index].runtimeTransform){
   var root:DisplayObjectContainer=child.content as DisplayObjectContainer;
   root.getChildByName("body").rotation=cases[index].angle*180/Math.PI;root.getChildByName("shadow").rotation=cases[index].angle*180/Math.PI;
   if(cases[index].stone)root.filters=[new ConvolutionFilter(3,3,[-2,-1,-1,0,1,0,1,2],5,100),new ColorMatrixFilter([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,0,0,0,1,0])];
   else if(cases[index].filter!=null)root.filters=[new ColorMatrixFilter(cases[index].filter as Array)];
  }
  setTimeout(capture,1);
 }
 private function capture():void{
  var bitmap:BitmapData=new BitmapData(cases[index].width,cases[index].height,true,0);
  bitmap.draw(carrier,new Matrix(1,0,0,1,cases[index].width/2,cases[index].height/2),null,null,null,true);
  var bytes:Object=bitmap.getPixels(bitmap.rect);bitmap.dispose();
  post("/image/"+index,bytes,function(e:Event):void{removeChild(carrier);child.unloadAndStop(true);index++;next();});
 }
}}'''
(driver/'MainTimeline.as').write_text(AS.replace('BASE',base).replace('stage.quality="high"','stage.quality="medium"') if '--medium' in sys.argv else AS.replace('BASE',base),encoding='utf-8')
compile_result=subprocess.run([JAVA,'-Djava.awt.headless=true','-XX:ActiveProcessorCount=4','-Xmx768m','-jar',str(args.ffdec or ROOT/'work/ffdec/ffdec.jar'),'-onerror','abort','-importScript',str(args.seed or ROOT/'work/parent-probe-input.swf'),str(OUT/'compiled.swf'),str(OUT/'driver')],capture_output=True,creationflags=subprocess.CREATE_NO_WINDOW)
if compile_result.returncode:
 print(compile_result.stderr.decode(errors='replace')[-1800:]);print(compile_result.stdout.decode(errors='replace')[-1800:]);raise SystemExit(1)
raw=(OUT/'compiled.swf').read_bytes();d,pos,tags=unpack(raw);parts=[tag(k,struct.pack('<I',struct.unpack('<I',p)[0]|1) if k==69 else p) for k,p in tags]
payload=d[:pos+4]+b''.join(parts);(OUT/'probe.swf').write_bytes(b'FWS'+raw[3:4]+struct.pack('<I',len(payload)+8)+payload)
class STARTUPINFO(ctypes.Structure):
 _fields_=[('cb',w.DWORD),('lpReserved',w.LPWSTR),('lpDesktop',w.LPWSTR),('lpTitle',w.LPWSTR),('dwX',w.DWORD),('dwY',w.DWORD),('dwXSize',w.DWORD),('dwYSize',w.DWORD),('dwXCountChars',w.DWORD),('dwYCountChars',w.DWORD),('dwFillAttribute',w.DWORD),('dwFlags',w.DWORD),('wShowWindow',w.WORD),('cbReserved2',w.WORD),('lpReserved2',ctypes.POINTER(ctypes.c_byte)),('hStdInput',w.HANDLE),('hStdOutput',w.HANDLE),('hStdError',w.HANDLE)]
class PROCESS_INFORMATION(ctypes.Structure):
 _fields_=[('hProcess',w.HANDLE),('hThread',w.HANDLE),('dwProcessId',w.DWORD),('dwThreadId',w.DWORD)]
u=ctypes.WinDLL('user32',use_last_error=True);k=ctypes.WinDLL('kernel32',use_last_error=True)
u.CreateDesktopW.argtypes=[w.LPCWSTR,w.LPCWSTR,w.LPVOID,w.DWORD,w.DWORD,w.LPVOID];u.CreateDesktopW.restype=w.HANDLE
u.CloseDesktop.argtypes=[w.HANDLE];u.CloseDesktop.restype=w.BOOL
k.CreateProcessW.argtypes=[w.LPCWSTR,w.LPWSTR,w.LPVOID,w.LPVOID,w.BOOL,w.DWORD,w.LPVOID,w.LPCWSTR,ctypes.POINTER(STARTUPINFO),ctypes.POINTER(PROCESS_INFORMATION)];k.CreateProcessW.restype=w.BOOL
k.WaitForSingleObject.argtypes=[w.HANDLE,w.DWORD];k.TerminateProcess.argtypes=[w.HANDLE,w.UINT];k.CloseHandle.argtypes=[w.HANDLE]
desktop_name='BangBangQA_'+uuid.uuid4().hex;desktop=u.CreateDesktopW(desktop_name,None,None,0,0x00cf,None)
if not desktop:raise ctypes.WinError(ctypes.get_last_error())
si=STARTUPINFO();si.cb=ctypes.sizeof(si);si.lpDesktop='WinSta0\\'+desktop_name;si.dwFlags=1;si.wShowWindow=0;pi=PROCESS_INFORMATION()
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 cmd=ctypes.create_unicode_buffer(subprocess.list2cmdline([str(EXE),base+'/probe.swf']))
 if not k.CreateProcessW(str(EXE),cmd,None,None,False,0x08000200,None,str(OUT),ctypes.byref(si),ctypes.byref(pi)):raise ctypes.WinError(ctypes.get_last_error())
 start=time.monotonic()
 while not event.wait(10):
  if time.monotonic()-start>300:raise RuntimeError('Adobe capture exceeded 300s')
 if k.WaitForSingleObject(pi.hProcess,3000)==258:k.TerminateProcess(pi.hProcess,1);k.WaitForSingleObject(pi.hProcess,3000)
 assert len(done)==len(CASES) and not errors,{'completed':len(done),'expected':len(CASES),'errors':errors}
 result={'runtime':'Adobe Flash 32.0.0.465, Authenticode Valid, official Adobe download','privateDesktop':True,'desktopSwitched':False,'inputInjected':False,'captures':len(done),'quality':'MEDIUM' if args.medium else 'HIGH','runtimeTransforms':args.runtime,'projectorSha256':hashlib.sha256(EXE.read_bytes()).hexdigest(),'sourceSnapshotsScriptFree':True,'cases':[{**{a:b for a,b in c.items() if a!='file'},'sourceSnapshotSha256':served[i],'pngSha256':hashlib.sha256((OUT/(c['id']+'.png')).read_bytes()).hexdigest()} for i,c in enumerate(CASES)],'errors':errors}
 (OUT/('group-captures.json' if '--groups' in sys.argv else 'stone-captures.json' if '--stone' in sys.argv else 'result.json')).write_text(json.dumps(result,indent=2));print(json.dumps({'captures':len(done),'privateDesktop':True,'errors':errors}))
finally:
 if pi.hProcess and k.WaitForSingleObject(pi.hProcess,0)==258:k.TerminateProcess(pi.hProcess,1);k.WaitForSingleObject(pi.hProcess,3000)
 if pi.hThread:k.CloseHandle(pi.hThread)
 if pi.hProcess:k.CloseHandle(pi.hProcess)
 u.CloseDesktop(desktop);server.shutdown();server.server_close()
