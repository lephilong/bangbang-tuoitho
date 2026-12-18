"""Bundle immutable shared HUD bytes. Run with the game's populated www tree."""
import base64
import hashlib
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1] / 'www'
sources = json.loads(Path(__file__).with_name('m853_hud_sources.json').read_bytes())
pack = {}
for digest, url in sources.items():
    path = (root / url.lstrip('/')).resolve()
    assert path.is_relative_to(root) and path.suffix.lower() in ('.jpg','.jpeg','.png','.webp')
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'Unexpected HUD revision {url}')
    pack[digest] = base64.b64encode(data).decode('ascii')
body = json.dumps(pack, sort_keys=True, separators=(',', ':')).encode()
revision = hashlib.sha256(body).hexdigest()
target = root / 'html5' / f'assets_m853_hud_{revision[:16]}.json'
target.write_bytes(body)
print(target.name, len(pack), len(body), revision)
