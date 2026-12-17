from pathlib import Path
from PIL import Image
import argparse,numpy as np,json
parser=argparse.ArgumentParser(description="Compare frozen native display lists with the real Canvas/WebGL renderer.")
parser.add_argument("output",type=Path,nargs="?",default=Path(__file__).resolve().parent.parent/".work/complex-body-audit")
args=parser.parse_args()
p=args.output;rows=[]
for c in json.loads((p/'cases.json').read_text()):
 native=np.array(Image.open(p/(c['key']+'-native.png')).convert('RGBA'),dtype=float);alpha=native[:,:,3:4]/255
 for mode in ['after-canvas','after-webgl']:
  b=np.array(Image.open(p/(c['key']+'-'+mode+'.png')).convert('RGB'),dtype=float);expected=native[:,:,:3]*alpha+b[0,0]*(1-alpha);diff=np.abs(b-expected);mask=native[:,:,3]>16
  rows.append({'key':c['key'],'kind':c['kind'],'backend':mode,'meanError':float(diff.mean()),'objectMeanError':float(diff[mask].mean()),'maxError':float(diff.max()),'passed':bool(diff[mask].mean()<4 and diff.mean()<1)})
result={'cases':len(rows),'passed':all(r['passed'] for r in rows),'maxObjectMeanError':max(r['objectMeanError'] for r in rows),'unverified':[r for r in rows if not r['passed']],'frames':rows}
(p/'runtime-pixel-verification.json').write_text(json.dumps(result,indent=2));print(json.dumps({k:v for k,v in result.items() if k!='frames'}));assert result['passed']
