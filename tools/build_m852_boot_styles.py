"""Combine the existing boot CSS in cascade order, including imported stylesheets."""
from pathlib import Path
import hashlib,json,re
REPO=Path(__file__).resolve().parent.parent
ROOT=REPO/'www/html5'
manifest=json.loads(Path(__file__).with_name('m852_boot_styles.json').read_text())
sources={}
def expand(name,parents=()):
 if name in parents:raise ValueError('CSS import cycle')
 path=(ROOT/name).resolve()
 if path.parent!=ROOT.resolve():raise ValueError('Unexpected CSS directory')
 raw=path.read_bytes();sources[name]=hashlib.sha256(raw).hexdigest()
 text=raw.decode('utf-8')
 def imported(match):
  target=match.group(1).split('?')[0].removeprefix('./')
  return expand(target,(*parents,name))
 text=re.sub(r"@import\s+url\(['\"]([^'\"]+)['\"]\);",imported,text)
 if '@import' in text:raise ValueError('Unresolved CSS import')
 return '/* '+name+' */\n'+text+'\n'
output=(''.join(expand(name) for name in manifest['entries']).rstrip()+'\n').encode()
(ROOT/'m852_boot_styles.css').write_bytes(output)
print(json.dumps({'sha256':hashlib.sha256(output).hexdigest(),'bytes':len(output),'sourceFiles':sources},indent=2))
