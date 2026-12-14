"""Local-only layout preview. Public art is cached; game APIs are fixtures."""
import argparse, gzip, hashlib, json, mimetypes, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent / 'www'
CACHE = HERE.parent / '.work' / 'lobby-hud-preview-cache'
REMOTE = 'https://bangbang.goltong.io.vn'

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_): pass
    def send(self, body, kind='application/json', status=200):
        self.send_response(status); self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body))); self.send_header('Cache-Control', 'no-store')
        self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        path = urlsplit(self.path).path
        if path=='/__qa/normal-shop.json':
            raw=(ROOT.parent/'server/normal_shop_catalog.json').read_bytes()
            data=json.loads(raw);data['revision']=hashlib.sha256(raw).hexdigest()
            return self.send(json.dumps(data).encode())
        if path == '/api/chat':
            return self.send(json.dumps({'success': True, 'messages': [], 'lastId': 0}).encode())
        if path == '/api/events/status':
            return self.send(json.dumps({'success': True, 'checkin': {'canClaimToday': True},
                'wheel': {'freeLeft': 1}, 'giftcodes': [], 'vip': {'level': 0}}).encode())
        if path.startswith('/api/'):
            return self.send(b'{"success":true,"items":[]}')
        if path.startswith('/__qa/'):
            name={'index.html':'lobby_hud_preview.html','scene.html':'lobby_hud_scene.html'}.get(path.removeprefix('/__qa/'))
            if not name: return self.send(b'Not found', status=404)
            file = (HERE / name).resolve()
            if not file.is_relative_to(HERE) or not file.is_file(): return self.send(b'Not found', status=404)
            return self.send(file.read_bytes(), mimetypes.guess_type(file.name)[0] or 'text/plain')
        file = (ROOT / path.lstrip('/')).resolve()
        if not file.is_relative_to(ROOT): return self.send(b'Forbidden', status=403)
        if file.is_file():
            return self.send(file.read_bytes(), mimetypes.guess_type(file.name)[0] or 'application/octet-stream')
        if file.suffix == '.json' and file.with_suffix('.json.gz').is_file():
            return self.send(gzip.decompress(file.with_suffix('.json.gz').read_bytes()))
        # Fetch only public assets from the user's game; never proxy login or APIs.
        if not path.startswith(('/html5/assets', '/rez/', '/html5/vendor_m82/')):
            return self.send(b'Not found', status=404)
        cached = (CACHE / path.lstrip('/')).resolve()
        if not cached.is_relative_to(CACHE): return self.send(b'Forbidden', status=403)
        try:
            if not cached.is_file():
                request=urllib.request.Request(REMOTE+path,headers={'User-Agent':'Mozilla/5.0','Referer':REMOTE+'/html5/'})
                with urllib.request.urlopen(request, timeout=40) as response: data = response.read()
                cached.parent.mkdir(parents=True, exist_ok=True); cached.write_bytes(data)
            return self.send(cached.read_bytes(), mimetypes.guess_type(cached.name)[0] or 'application/octet-stream')
        except Exception:
            return self.send(b'Public asset unavailable', status=404)
    def do_POST(self):
        # Local chat fixture, kept entirely on this machine.
        length = min(8192, int(self.headers.get('Content-Length', '0')))
        payload = json.loads(self.rfile.read(length) or '{}')
        if urlsplit(self.path).path == '/api/chat':
            return self.send(json.dumps({'success': True, 'message': {'id': 1,
                'channel': payload.get('channel', 'world'), 'sender': 'QA', 'text': payload.get('text', '')}}).encode())
        return self.send(b'{"success":false}', status=400)

if __name__ == '__main__':
    print('Layout preview: http://127.0.0.1:3417/__qa/index.html', flush=True)
    ThreadingHTTPServer(('127.0.0.1', 3417), Handler).serve_forever()
