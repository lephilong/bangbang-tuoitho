"""Keep native Flash pixel mismatches explicit, separately from filter arithmetic."""
import argparse,json
from pathlib import Path
import numpy as np
from PIL import Image
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--workspace',type=Path,required=True)
for name in ['skin-output','body-output','stone-output','result']:parser.add_argument('--'+name,type=Path)
args=parser.parse_args()
root=args.workspace.resolve()/'outputs';native=root/'m848-adobe-medium-filters'
manifest=json.loads((native/'result.json').read_bytes());assert manifest['quality']=='MEDIUM' and manifest['runtimeTransforms']
rows=[]
for c in manifest['cases']:
 if c['label']=='identity':continue
 folder=(args.skin_output or root/'m848-skin-pixels') if c['label']=='m846' else (args.body_output or root/'m848-body-medium-pixels')
 a=np.asarray(Image.open(native/(c['id']+'.png')).convert('RGBA'),float);alpha=a[:,:,3:4]/255
 expected=a[:,:,:3]*alpha+np.array([9,14,18])*(1-alpha);mask=a[:,:,3]>16
 for backend in ['canvas','webgl']:
  actual=np.asarray(Image.open(folder/(c['key']+'-'+backend+'.png')).convert('RGB'),float);diff=np.abs(actual-expected)
  obj=float(diff[mask].mean());whole=float(diff.mean());rows.append({'key':c['id'],'backend':backend,'objectMeanError':obj,'wholeMeanError':whole,'passed':obj<8 and whole<2})
groups=[]
for label,folder in [('m846','m846-skin-pixel-repro'),('m847','m847-complex-pixels')]:
 old=json.loads((root/folder/'result.json').read_bytes())['failures'];keys={(label+'-'+x['key'],x['backend']) for x in old}
 selected=[x for x in rows if(x['key'],x['backend']) in keys]
 assert len(selected)==len(old)
 groups.append({'group':label,'requestedComparisons':len(selected),'passedAgainstAdobe':sum(x['passed'] for x in selected),
  'remainingAgainstAdobe':sum(not x['passed'] for x in selected),'remaining':[x for x in selected if not x['passed']]})
stone=[]
kernel=np.array([-2,-1,-1,0,1,0,1,2,0]).reshape(3,3)
for c in json.loads(((args.stone_output or root/'m848-stone-pixels')/'cases.json').read_bytes()):
 key=c['key'].rsplit('-',1)[0]+'-none';a=np.asarray(Image.open(native/(key+'.png')).convert('RGBA'),float)
 alpha=a[:,:,3:4]/255;values=np.zeros_like(a[:,:,:3]);padded=np.pad(a[:,:,:3],((1,1),(1,1),(0,0)),mode='edge')
 for y in range(3):
  for x in range(3):values+=padded[y:y+512,x:x+512]*kernel[y,x]
 gray=np.clip(np.floor(values[:,:,0:1]/5+100),0,255);expected=np.repeat(gray,3,axis=2)*alpha
 b=np.asarray(Image.open(native/('stone-'+c['key']+'.png')).convert('RGBA'),float);actual=b[:,:,:3]*b[:,:,3:4]/255;mask=b[:,:,3]>16;diff=np.abs(actual-expected)
 stone.append({'key':c['key'],'objectMeanError':float(diff[mask].mean()),'wholeMeanError':float(diff.mean())})
result={'scope':'Adobe Flash 32.0.0.465 MEDIUM, runtime rotation and filter API; original frozen source display lists, not live reference-server combat',
 'comparisons':len(rows),'passed':all(x['passed'] for x in rows),'maximumObjectMeanError':max(x['objectMeanError'] for x in rows),
 'failures':[x for x in rows if not x['passed']],'frames':rows,'requested80':groups,
 'nativeStoneFormula':{'comparisons':len(stone),'maximumObjectMeanError':max(x['objectMeanError'] for x in stone),'frames':stone}}
(args.result or root/'m848-final-audit.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps({'comparisons':len(rows),'failures':len(result['failures']),'requested80':[{k:v for k,v in g.items() if k!='remaining'} for g in groups],'nativeStoneFormulaMaximumError':result['nativeStoneFormula']['maximumObjectMeanError']}))
assert result['passed'],'Native pixel mismatches remain explicit in m848-final-audit.json'
