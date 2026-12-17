import sys,asyncio,subprocess,json,threading
from pathlib import Path
from http.server import ThreadingHTTPServer
repo=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(repo/'tests'))
import probe_m846_parent_loops as p
from playwright.async_api import async_playwright
import argparse
parser=argparse.ArgumentParser(description='Local AVM2 convolution controls; not Adobe Flash verification');parser.add_argument('--output',type=Path,default=repo/'.work/m847/stone-probe');parser.add_argument('--ffdec',type=Path,required=True);parser.add_argument('--java',default='java');parser.add_argument('--seed',type=Path,required=True);parser.add_argument('--source-root',type=Path,default=repo/'.work/m846/source');args=parser.parse_args()
p.OUT=args.output.resolve();p.OUT.mkdir(parents=True,exist_ok=True);p.DRIVER=repo/'tests/fixtures/m847';p.SOURCE_ROOT=args.source_root.resolve()
seed=args.seed.resolve()
subprocess.run([args.java,'-Djava.awt.headless=true','-XX:ActiveProcessorCount=4','-Xmx768m','-jar',str(args.ffdec.resolve()),'-onerror','abort','-importScript',str(seed),str(p.OUT/'compiled.swf'),str(p.DRIVER)],check=True,capture_output=True)
p.prepare()
import importlib.util
spec=importlib.util.spec_from_file_location('preview',repo/'tests/preview_lobby_hud.py');preview=importlib.util.module_from_spec(spec);spec.loader.exec_module(preview)
class Handler(preview.Handler):
 def do_GET(self):
  if self.path=='/qa.html':return self.send(p.HTML.encode(),'text/html')
  if self.path.startswith('/__qa/probes/'):
   f=p.OUT/Path(self.path).name
   if f.is_file():return self.send(f.read_bytes(),'application/octet-stream')
  return super().do_GET()
async def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
 try:
  async with async_playwright() as pw:
   b=await pw.chromium.launch(channel='chrome',headless=True);page=await b.new_page();base=f'http://127.0.0.1:{server.server_port}'
   await page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
   await page.goto(base+'/qa.html');await page.wait_for_function('window.qaReady');await page.evaluate('mount(0)');await page.wait_for_function('window.api.callExternalInterface("qaTree")?.includes("|")');value=await page.evaluate('api.callExternalInterface("qaStone")')
   (p.OUT/'result.json').write_text(json.dumps({'value':value,'runtime':'offline Ruffle AVM2'}));print(value)
   await b.close()
 finally:server.shutdown();server.server_close()
asyncio.run(main())
