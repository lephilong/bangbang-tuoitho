"""Separate source ColorMatrix arithmetic from offline-player cache rasterization."""
import argparse,json
from pathlib import Path
import numpy as np
from PIL import Image
from audit_m846_skin_pixels import FILTERS

def analyze(folder):
 result=json.loads((folder/'result.json').read_bytes());rows=[];identity=[]
 for f in result['frames']:
  name=f['key'].split('-')[-1]
  if name not in ['freeze','golden']:continue
  key=f['key'].rsplit('-',1)[0]+'-none'
  native=np.asarray(Image.open(folder/(key+'-native.png')).convert('RGBA'),float)
  actual=np.asarray(Image.open(folder/(f['key']+'-'+f['backend']+'.png')).convert('RGB'),float)
  matrix=np.array(FILTERS[name]).reshape(4,5)
  rgba=np.clip(native@matrix[:,:4].T+matrix[:,4],0,255)
  expected=rgba[:,:,:3]*rgba[:,:,3:4]/255+np.array([9,14,18])*(1-rgba[:,:,3:4]/255)
  diff=np.abs(expected-actual);obj=float(diff[native[:,:,3]>16].mean());whole=float(diff.mean())
  rows.append({'key':f['key'],'backend':f['backend'],'objectMeanError':obj,'wholeMeanError':whole,'passed':obj<8 and whole<2})
 for file in folder.glob('*-identity-native.png'):
  other=file.with_name(file.name.replace('-identity-native.png','-none-native.png'))
  a=np.asarray(Image.open(other).convert('RGBA'),float);b=np.asarray(Image.open(file).convert('RGBA'),float)
  error=float(np.abs(a-b)[b[:,:,3]>16].mean())
  identity.append({'key':file.stem,'meanRgbaError':error,'identityInvariantPassed':error<.01})
 return {'scope':'Original unfiltered Ruffle RGBA + exact source ColorMatrix arithmetic; does not verify Adobe/Ruffle cacheAsBitmap rasterization',
  'originalDirectRasterPassed':result['passed'],'originalDirectRasterFailureCount':len(result['failures']),
  'comparisons':len(rows),'passed':bool(rows) and all(f['passed'] for f in rows),
  'maximumObjectMeanError':max((f['objectMeanError'] for f in rows),default=None),
  'failures':[f for f in rows if not f['passed']],'frames':rows,'identityControls':identity}
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--captures',type=Path,required=True);p.add_argument('--output',type=Path);args=p.parse_args()
 result=analyze(args.captures.resolve());output=args.output or args.captures/'source-formula-result.json'
 output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(result,indent=2),encoding='utf-8')
 print(json.dumps({k:v for k,v in result.items() if k not in ['frames','failures','identityControls','scope']}))
 assert result['passed']
