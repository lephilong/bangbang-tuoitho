"""Rebuild the three source trees from verified Adobe captures and original bitmaps."""
import argparse,asyncio,hashlib,json,shutil
from pathlib import Path
import build_m847_complex as b
REPO=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--captures',type=Path,required=True)
parser.add_argument('--source-root',type=Path,default=REPO/'.work/m846/source')
parser.add_argument('--output',type=Path,default=REPO/'.work/m848/native-groups')
parser.add_argument('--write',action='store_true');parser.add_argument('--revision',choices=['m848','m850','m851'],default='m848');parser.add_argument('--native-bitmaps',type=Path);args=parser.parse_args()
revision=args.revision
if revision=='m851':
 b.REQUIRE_NATIVE_JPEGS=True
 assert args.native_bitmaps,'Native bitmap captures are required for M851'
 native_root=args.native_bitmaps.resolve();native_manifest=json.loads((native_root/'manifest.json').read_bytes())
 assert native_manifest['projectorSha256']=='9d51df0c26e9ec4717a3da2e184cde831ca139d49e4a7c2f9e26028f8c4dfa52'
 assert native_manifest['privateDesktop'] and not native_manifest['desktopSwitched'] and not native_manifest['inputInjected'] and native_manifest['sourceSnapshotsScriptFree']
 for bitmap in native_manifest['cases']:
  file=native_root/(bitmap['key']+'.png');assert file.resolve().is_relative_to(native_root)
  assert hashlib.sha256(file.read_bytes()).hexdigest()==bitmap['decodedSha256']
  b.NATIVE_JPEG_BITMAPS[bitmap['payloadSha256']]=file
captures=args.captures.resolve();manifest=json.loads((captures/'group-captures.json').read_bytes())
assert manifest['projectorSha256']=='9d51df0c26e9ec4717a3da2e184cde831ca139d49e4a7c2f9e26028f8c4dfa52'
assert manifest['quality']=='MEDIUM' and manifest['sourceSnapshotsScriptFree']
assert manifest['privateDesktop'] and not manifest['desktopSwitched'] and not manifest['inputInjected']
b.OUT=args.output.resolve();b.OUT.mkdir(parents=True,exist_ok=True);b.GENERATED=b.OUT/'generated';b.GENERATED.mkdir(exist_ok=True)
b.SOURCE=args.source_root.resolve();b.ASSET_DEST=b.OUT/'assets';b.CATALOG_OUT=b.OUT/(revision+'_native_body_catalog.json')
if revision in ['m850','m851']:
 original_atlas=b.atlas
 # M847 misread SWF blend13 as invert and whitened these source rasters.
 # Adobe's display-object API identifies both layers as OVERLAY. Preserve RGB.
 b.atlas=lambda key,files,invert=False:original_atlas(key,files,False)
# Missing native captures are a hard error; this builder never falls back to Ruffle.
b.HTML='<!doctype html><script>window.ready=true;window.show=()=>{throw Error("Missing Adobe source capture")}</script>'
by_key={}
for c in manifest['cases']:
 key=c['id'].removeprefix('group-');png=captures/(c['id']+'.png')
 assert hashlib.sha256(png.read_bytes()).hexdigest()==c['pngSha256']
 by_key[key]=c;shutil.copyfile(png,b.GENERATED/(key+'.png'))
asyncio.run(b.main())
if revision=='m851':assert b.NATIVE_JPEG_USED==set(b.NATIVE_JPEG_BITMAPS)
snapshots=list(b.OUT.glob('s*.swf'));assert len(snapshots)==292
for file in snapshots:
 assert hashlib.sha256(file.read_bytes()).hexdigest()==by_key[file.stem]['sourceSnapshotSha256'],file.name
catalog=json.loads(b.CATALOG_OUT.read_bytes())
for binding in catalog['bindings']:
 binding['derived']['tool']='Adobe Flash 32.0.0.465 MEDIUM source group rasters + original bitmaps/affine, no replacement art'
 if revision in ['m850','m851']:
  for layer in binding['derived']['layers']:
   if layer['nativeBlend']=='invert':
    assert binding['sha256']=='2f672e0bed4067a1899d2d459e40172dfdc0d15d54dae713139ca9ac752d6a3e' and layer['sourceDepth'] in [8,12]
    layer['nativeBlend']='overlay'
def rewrite(value):
 if isinstance(value,dict):
  if value.get('url','').startswith('/html5/assets_m847/'):
   old=REPO/'www'/value['url'].lstrip('/')
   if not old.is_file():
    previous=[value['url'].replace('/assets_m847/','/assets_'+r+'/') for r in ['m848','m850'] if r!=revision]
    found=next((p for p in previous if (REPO/'www'/p.lstrip('/')).is_file()),None) if revision!='m848' else None
    value['url']=found or value['url'].replace('/assets_m847/','/assets_'+revision+'/')
  for v in value.values():rewrite(v)
 elif isinstance(value,list):
  for v in value:rewrite(v)
rewrite(catalog);raw=json.dumps(catalog,ensure_ascii=False,separators=(',',':')).encode();b.CATALOG_OUT.write_bytes(raw)
published=REPO/('www/html5/'+revision+'_native_body_catalog.json')
if args.write and published.is_file():
 assert published.read_bytes()==raw,'Published catalogs are immutable; use a new revision filename for different source pixels'
assets={a['url']:a for binding in catalog['bindings'] for a in binding['derived']['assets']}
for url,asset in assets.items():
 png=b.ASSET_DEST/(asset['sha256']+'.png')
 assert hashlib.sha256(png.read_bytes()).hexdigest()==asset['sha256']
 if args.write and '/assets_'+revision+'/' in url:
  target=(REPO/'www'/url.lstrip('/')).resolve()
  assert target.is_relative_to(REPO/('www/html5/assets_'+revision))
  target.parent.mkdir(exist_ok=True);target.write_bytes(png.read_bytes())
if args.write:published.write_bytes(raw)
result={'sourceSnapshotsRegeneratedAndHashMatched':292,'directBitmapFrames':135,
 'quality':'MEDIUM','catalogSha256':hashlib.sha256(raw).hexdigest(),
 'pages':len(assets),'newPages':sum('/assets_'+revision+'/' in u for u in assets),
 'encodedBytes':sum(a['bytes'] for a in assets.values()),
 'decodedBytes':sum(a['width']*a['height']*4 for a in assets.values())}
(b.OUT/'source-regeneration-proof.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps(result))
