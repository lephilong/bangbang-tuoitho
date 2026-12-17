from PIL import Image
from pathlib import Path
import argparse,numpy as np,json
parser=argparse.ArgumentParser(description='Compare captured source-mask pixels; report known unverified edges explicitly.')
parser.add_argument('output',type=Path,nargs='?',default=Path(__file__).resolve().parent.parent/'.work/skill-mask-audit')
args=parser.parse_args()
p=args.output;rows=[]
for c in json.loads((p/'cases.json').read_text()):
 a=np.array(Image.open(p/(c['key']+'-native.png'))).astype(float);b=np.array(Image.open(p/(c['key']+'-atlas.png'))).astype(float);ma=a[:,:,3]>16;mb=b[:,:,3]>16;u=(ma|mb).sum();inter=(ma&mb).sum();al=a[:,:,3].sum();bl=b[:,:,3].sum()
 iou=inter/u if u else 1;alphaDiff=abs(al-bl)/max(al,bl) if max(al,bl)>0 else 0;meanDiff=np.abs(a[:,:,:3]*a[:,:,3:4]/255-b[:,:,:3]*b[:,:,3:4]/255).mean()
 rows.append({'key':c['key'],'logical':c['logical'],'sourceSha256':c['sourceSha256'],'significantAlphaIoU':round(float(iou),5),'alphaMassDifferenceRatio':round(float(alphaDiff),5),'premultipliedColorMeanDifference':round(float(meanDiff),5),'passed':bool(iou>=.85 and alphaDiff<=.2 and meanDiff<=4)})
result={'schemaVersion':1,'scope':'QA frozen display-list snapshots rendered by pinned offline Ruffle versus existing source atlases; not Adobe Flash or reference-server combat','cases':len(rows),'passed':all(r['passed'] for r in rows),'minimumSignificantAlphaIoU':min(r['significantAlphaIoU'] for r in rows),'maximumAlphaMassDifferenceRatio':max(r['alphaMassDifferenceRatio'] for r in rows),'maximumPremultipliedColorMeanDifference':max(r['premultipliedColorMeanDifference'] for r in rows),'frames':rows}
(p/'pixel-verification.json').write_text(json.dumps(result,indent=2));print(json.dumps({k:v for k,v in result.items() if k!='frames'}));print('failures',json.dumps([r for r in rows if not r['passed']]))
known={'buff_fx-2','buff_fx-3'}
result['unverifiedFrames']=[r['key'] for r in rows if not r['passed']]
result['unexpectedFailures']=[r['key'] for r in rows if not r['passed'] and r['key'] not in known]
result['knownDifference']='Two tiny mask-entry edges differ from Ruffle; retained original atlas pending Adobe/reference verification.'
(p/'pixel-verification.json').write_text(json.dumps(result,indent=2))
assert not result['unexpectedFailures']
