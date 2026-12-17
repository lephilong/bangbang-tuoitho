"""Build an explicitly menu-only projection; original battle source stays immutable."""
import hashlib,json,gzip
from pathlib import Path
REPO=Path(__file__).resolve().parent.parent
p=REPO/'www/html5/m81314_assets_catalog.json';raw=p.read_bytes() if p.is_file() else gzip.decompress(Path(str(p)+'.gz').read_bytes());source=json.loads(raw)
needed=set();asset_keys=set()
def discover(value):
 if isinstance(value,list):
  for child in value:discover(child)
 elif isinstance(value,dict):
  if value.get('assetRef') and value['assetRef'] not in asset_keys:
   asset_keys.add(value['assetRef']);discover(source['assets'][value['assetRef']])
  for key in ['derivedRef','framesRef']:
   ref=value.get(key)
   if ref and ref not in needed:needed.add(ref);discover(source['derivedAssets'][ref])
  for child in value.values():discover(child)
discover(source['ui'])
def metadata(value,render=False):
 if isinstance(value,list):return [metadata(v,render) for v in value]
 if isinstance(value,dict):return {k:metadata(v,render) for k,v in value.items() if render or k not in ['derived','derivedRef','framesRef']}
 return value
keys=['schemaVersion','source','companions','supportedSkins','companionStarEffects','localizedText','localization','templates','templateSources','missingAssets','quarantine','coverage','verification']
menu={k:metadata(source[k]) for k in keys}
menu['scope']='Menu-only source projection; not a combat asset catalog'
menu['menuProjection']={'version':1,'sourceSha256':hashlib.sha256(raw).hexdigest()}
menu['assets']={k:metadata(v,k in asset_keys) for k,v in source['assets'].items()}
menu['derivedAssets']={k:source['derivedAssets'][k] for k in sorted(needed)}
menu['ui']=source['ui']
menu['bindings']={'appearances':metadata(source['bindings']['appearances'])}
map_fields=['mapId','name','mode','cityId','previousMapId','chapter','width','height','bounds','minimap','gui','source','nativeGeometryDecoded']
menu['maps']={k:{f:metadata(v[f]) for f in map_fields if f in v} for k,v in source['maps'].items()}
data=json.dumps(menu,ensure_ascii=False,separators=(',',':')).encode();target=REPO/'www/html5/m852_pve_menu_catalog.json';target.write_bytes(data)
summary={'sourceSha256':hashlib.sha256(raw).hexdigest(),'menuSha256':hashlib.sha256(data).hexdigest(),'originalDecodedBytes':len(raw),'menuDecodedBytes':len(data),'menuGzipBytes':len(gzip.compress(data,compresslevel=9)),'retainedUIFrameSets':len(needed),'uiAssetReferences':len(asset_keys)}
print(json.dumps(summary))
