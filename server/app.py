"""Bang Bang Private — HTTP + login + static + start policy/socket threads."""
from __future__ import annotations

import argparse
import os
import shutil
import socket
import json
import logging
import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

if sys.stdout and hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
if sys.stderr and hasattr(sys.stderr, "reconfigure"):
    try:
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parents[1]
WWW = ROOT / "www"
DATA = ROOT / "data"

sys.path.insert(0, str(Path(__file__).resolve().parent))


from auth_store import Store
from storage_import import initialize
from storage import connection, SCHEMA_VERSION
from server_logging import configure, get_logger, LEVELS

log = get_logger('http')

STORE = Store()


_FAVICON_SVG = (
    b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
    b'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
    b'<stop offset="0%" stop-color="#1078b8"/><stop offset="100%" stop-color="#052d52"/>'
    b'</linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#g)"/>'
    b'<polygon points="32,10 38,24 53,26 42,36 45,51 32,44 19,51 22,36 11,26 26,24" fill="#ffd84d"/>'
    b'</svg>'
)


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs):
        self._cache_header_sent = False
        self._response_status = 0
        super().__init__(*args, directory=str(WWW), **kwargs)

    def setup(self) -> None:
        super().setup()
        try:
            self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            self.connection.settimeout(30.0)
        except OSError:
            pass

    def send_header(self, keyword: str, value: str) -> None:
        if keyword.lower() == "cache-control":
            self._cache_header_sent = True
            # A handler may set an explicit long-lived policy before ending an
            # error response. Never let an error enter a shared immutable cache.
            if self._response_status >= 400:
                value = 'no-store'
        super().send_header(keyword, value)

    def send_response(self, code: int, message: str | None = None) -> None:
        self._response_status = int(code)
        super().send_response(code, message)

    def end_headers(self) -> None:
        path = urlparse(getattr(self, 'path', '')).path
        import admin_buff
        if admin_buff.page_path(path):
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.send_header('X-Frame-Options', 'DENY')
            self.send_header('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'")
        status = getattr(self, '_response_status', 0)
        if status >= 400 and not self._cache_header_sent:
            self.send_header('Cache-Control', 'no-store')
        elif status < 400 and not self._cache_header_sent and getattr(self, "command", "") in ("GET", "HEAD"):
            req_query = urlparse(getattr(self, "path", "")).query
            if path.startswith(("/rez/", "/html5/assets", "/html5/vendor_m82/")) or ("v=" in req_query and path.endswith((".js", ".css"))):
                self.send_header("Cache-Control", "public, max-age=86400, immutable")
            elif path.startswith("/html5/") and path.endswith((".json", ".png", ".jpg", ".webp", ".mp3", ".svg")):
                self.send_header("Cache-Control", "public, max-age=600")
            elif path in ("/", "/html5", "/html5/", "/index.html", "/html5/index.html") or path.endswith(".html"):
                self.send_header("Cache-Control", "no-cache")
        self._cache_header_sent = False
        self._response_status = 0
        super().end_headers()

    def _accepts_gzip(self) -> bool:
        if 'Range' in self.headers:
            return False
        raw = self.headers.get('Accept-Encoding') or ''
        for part in raw.split(','):
            tokens = [t.strip().lower() for t in part.split(';') if t.strip()]
            if tokens and tokens[0] == 'gzip':
                if any(t == 'q=0' or t == 'q=0.0' or t == 'q=0.00' or t == 'q=0.000' for t in tokens[1:]):
                    return False
                return True
        return False

    def _serve_precompressed(self, send_body: bool = True) -> bool:
        if not self._accepts_gzip():
            return False
        file_path = Path(self.translate_path(self.path))
        if not file_path.is_file() or file_path.suffix.lower() not in ('.json', '.js', '.css', '.svg', '.xml', '.wasm'):
            return False
        gz_path = Path(str(file_path) + '.gz')
        if not gz_path.is_file():
            return False
        try:
            st = gz_path.stat()
            if st.st_mtime_ns < file_path.stat().st_mtime_ns:
                return False
            with gz_path.open('rb') as f:
                self.send_response(200)
                ctype = 'application/wasm' if file_path.suffix.lower() == '.wasm' else self.guess_type(str(file_path))
                self.send_header('Content-Type', ctype)
                self.send_header('Content-Encoding', 'gzip')
                self.send_header('Vary', 'Accept-Encoding')
                self.send_header('Content-Length', str(st.st_size))
                self.send_header('Last-Modified', self.date_time_string(st.st_mtime))
                self.end_headers()
                if send_body:
                    shutil.copyfileobj(f, self.wfile)
            return True
        except (BrokenPipeError, ConnectionResetError):
            return True

    def do_HEAD(self) -> None:
        path = urlparse(self.path).path
        import admin_buff
        if path.startswith('/api/admin/'):
            return admin_buff.handle(self)
        if admin_buff.page_path(path):
            if not admin_buff.protect_page(self):
                return
        if path == "/":
            self.send_response(302)
            self.send_header("Location", "/html5/")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if path == "/favicon.ico":
            self.send_response(200)
            self.send_header("Content-Type", "image/svg+xml")
            self.send_header("Cache-Control", "public, max-age=86400")
            self.send_header("Content-Length", str(len(_FAVICON_SVG)))
            self.end_headers()
            return
        if self._serve_precompressed(send_body=False):
            return
        super().do_HEAD()

    def log_message(self, fmt: str, *args) -> None:
        log.info('[http] ' + fmt, *args)

    def log_request(self, code='-', size='-') -> None:
        status = int(code) if str(code).isdigit() else 0
        level = logging.ERROR if status >= 500 else logging.WARNING if status >= 400 else logging.INFO
        if not log.isEnabledFor(level):
            return
        # Log status failures, including JSON responses that do not call send_error.
        # Avoid copying query tokens into persistent diagnostics.
        log.log(level, '[http] %s %s %s %s', self.command,
                urlparse(getattr(self, 'path', '')).path, code, size)

    def log_error(self, fmt: str, *args) -> None:
        # The status/path is recorded once by log_request().
        log.debug('[http] ' + fmt, *args)

    def _json(self, code: int, obj: dict, set_cookie: str | None = None, clear_cookie: bool = False) -> None:
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=UTF-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        if clear_cookie:
            self.send_header(
                "Set-Cookie",
                "bb_web_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax",
            )
        elif set_cookie:
            self.send_header(
                "Set-Cookie",
                f"bb_web_session={set_cookie}; Path=/; Max-Age=86400; HttpOnly; SameSite=Lax",
            )
        self.end_headers()
        self.wfile.write(body)

    def _drain_post_body(self) -> None:
        if getattr(self, "_post_body_read", False):
            return
        self._post_body_read = True
        if self.headers.get("Transfer-Encoding"):
            self.close_connection = True
            self._post_raw_body = b"{}"
            return
        n = int(self.headers.get("Content-Length") or 0)
        if n > 4 * 1024 * 1024:
            self.close_connection = True
            self._post_raw_body = b"{}"
            return
        self._post_raw_body = self.rfile.read(n) if n > 0 else b"{}"

    def _read_json(self) -> dict:
        if getattr(self, "_post_body_read", False):
            raw = getattr(self, "_post_raw_body", b"{}")
        else:
            n = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(n) if n > 0 else b"{}"
            self._post_body_read = True
            self._post_raw_body = raw
        try:
            return json.loads(raw.decode("utf-8") or "{}")
        except Exception:
            return {}

    def _cookie(self) -> str | None:
        raw = self.headers.get("Cookie") or ""
        for part in raw.split(";"):
            if "=" in part:
                k, v = part.strip().split("=", 1)
                if k == "bb_web_session":
                    return v
        return None

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == '/api/team-pve/status':
            import team_pve
            return team_pve.handle_status(self, STORE)
        if path in ('/api/arena-events/status','/api/arena-events/action'):
            import arena_events
            return arena_events.handle(self,STORE)
        if path in ('/api/firepower/status','/api/firepower/action'):
            import firepower_events
            return firepower_events.handle(self,STORE)
        if path in ('/api/team-competitions/status','/api/team-competitions/action'):
            import team_competitions
            return team_competitions.handle(self,STORE)
        if path == '/api/guild-war':
            import guild_war
            return guild_war.handle(self, STORE)
        import admin_buff
        if path.startswith('/api/admin/'):
            return admin_buff.handle(self)
        if admin_buff.page_path(path):
            if not admin_buff.protect_page(self):
                return
        if path == "/html5/ws":
            from html5_bridge import handle_websocket
            session = STORE.session_from_cookie(self._cookie())
            return handle_websocket(self, session=session, store=STORE)
        if path == "/api/chat":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            from urllib.parse import parse_qs
            import social_quests
            qs = parse_qs(urlparse(self.path).query)
            ch = (qs.get("channel") or ["world"])[0]
            rid = (qs.get("roomId") or [None])[0]
            try:
                import characters
                ident = characters.for_username(session['username'])
                since = max(0, int((qs.get("since") or ["0"])[0] or 0))
                recipient = (qs.get('recipientId') or [None])[0]
                return self._json(200, social_quests.get_chat(ch, int(rid) if rid else None, since, profile_id=ident,
                                                           recipient_id=int(recipient) if recipient else None))
            except ValueError as exc:
                return self._json(400, {'success': False, 'message': str(exc)})
        if path == '/api/source-campaigns/status':
            session=STORE.session_from_cookie(self._cookie())
            if not session:return self._json(401,dict(success=False,message='Chưa đăng nhập.'))
            import source_campaigns
            try:return self._json(200,source_campaigns.status(session['username']))
            except ValueError as exc:return self._json(400,dict(success=False,message=str(exc)))
        if path == '/api/finance-fund/status':
            session=STORE.session_from_cookie(self._cookie())
            if not session:return self._json(401,dict(success=False,message='Chưa đăng nhập.'))
            import finance_fund
            try:return self._json(200,finance_fund.status(session['username']))
            except ValueError as exc:return self._json(400,dict(success=False,message=str(exc)))
        if path == '/api/netzone-gifts/status':
            session=STORE.session_from_cookie(self._cookie())
            if not session:return self._json(401,dict(success=False,message='Chưa đăng nhập.'))
            import netzone_gifts
            try:return self._json(200,netzone_gifts.status(session['username']))
            except ValueError as exc:return self._json(400,dict(success=False,message=str(exc)))
        if path == '/api/netzone-social/status':
            session=STORE.session_from_cookie(self._cookie())
            if not session:return self._json(401,dict(success=False,message='Chưa đăng nhập.'))
            import netzone_social
            try:return self._json(200,netzone_social.status(session['username']))
            except ValueError as exc:return self._json(400,dict(success=False,message=str(exc)))
        if path == '/api/netzone-quests/status':
            session=STORE.session_from_cookie(self._cookie())
            if not session:return self._json(401,dict(success=False,message='Chưa đăng nhập.'))
            import netzone_quests
            try:return self._json(200,netzone_quests.status(session['username']))
            except ValueError as exc:return self._json(400,dict(success=False,message=str(exc)))
        if path == '/api/netzone-meta/status':
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {'success': False, 'message': 'Chưa đăng nhập.'})
            import netzone_meta
            try:
                return self._json(200, netzone_meta.status(session['username']))
            except ValueError as exc:
                return self._json(400, {'success': False, 'message': str(exc)})
        if path == '/api/netzone-events/status':
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {'success': False, 'message': 'Chưa đăng nhập.'})
            import netzone_events
            try:
                return self._json(200, netzone_events.status(session['username']))
            except ValueError as exc:
                return self._json(400, {'success': False, 'message': str(exc)})
        if path == "/api/events/status":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            import events_welfare
            return self._json(200, events_welfare.get_status(session["username"]))
        if path == "/api/quests":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            import social_quests
            return self._json(200, social_quests.get_quests(session["username"]))
        if path == "/api/friends":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            import social_quests
            return self._json(200, social_quests.list_friends(session["username"]))
        if path == "/api/friends/search":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            from urllib.parse import parse_qs
            import social_quests
            qs = parse_qs(urlparse(self.path).query)
            q = (qs.get("q") or [""])[0]
            exact = (qs.get("exact") or [""])[0] == "1"
            return self._json(200, social_quests.search_players(session["username"], q, exact=exact))
        if path == "/health":
            from cpp_backend import status as acceleration_status
            with connection() as db:
                db.execute('SELECT 1 FROM worlds LIMIT 1').fetchone()
            return self._json(200, {"ok": True, "service": "bangbang-private",
                                    "storage": "sqlite", "schema": SCHEMA_VERSION, "instance": os.environ.get("BB_LAUNCH_ID", ""),
                                    "combat_acceleration": acceleration_status()})
        from guild_protocol import HTTP_ROUTES
        from character_info import HTTP_ROUTES as CHARACTER_ROUTES
        if path.startswith("/capi") or path == "/goodsshopquery.php" or path.lstrip('/').lower() in HTTP_ROUTES | CHARACTER_ROUTES:
            from capi import handle

            hit = handle(self.path)
            if hit is None:
                self.send_error(404)
                return
            body, ctype = hit
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path == "/":
            self.send_response(302)
            self.send_header("Location", "/html5/")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if path == "/favicon.ico":
            self.send_response(200)
            self.send_header("Content-Type", "image/svg+xml")
            self.send_header("Cache-Control", "public, max-age=86400")
            self.send_header("Content-Length", str(len(_FAVICON_SVG)))
            self.end_headers()
            self.wfile.write(_FAVICON_SVG)
            return
        if path == "/index.html":
            self.path = "/index.html"
            return super().do_GET()

        file_path = WWW / path.lstrip("/")
        if not file_path.exists():
            # Dynamically fetch & cache any missing asset from netzone mirror
            if path.startswith("/rez/") or path.endswith((".swf", ".png", ".jpg", ".dat", ".cub", ".xml")):
                try:
                    import urllib.request
                    import ssl
                    ctx = ssl.create_default_context()
                    ctx.check_hostname = False
                    ctx.verify_mode = ssl.CERT_NONE
                    upstream_url = f"https://netzone.id.vn{path}"
                    req = urllib.request.Request(upstream_url, headers={"User-Agent": "Mozilla/5.0 BB-private-mirror"})
                    with urllib.request.urlopen(req, context=ctx, timeout=5) as resp:
                        if resp.status == 200:
                            data = resp.read()
                            file_path.parent.mkdir(parents=True, exist_ok=True)
                            file_path.write_bytes(data)
                            log.info(f"[http] Proxy-cached {path} ({len(data)} bytes) from netzone")
                            self.send_response(200)
                            ctype = self.guess_type(str(file_path))
                            self.send_header("Content-Type", ctype)
                            self.send_header("Content-Length", str(len(data)))
                            self.end_headers()
                            self.wfile.write(data)
                            return
                except Exception:
                    pass

            if path.endswith(".xml"):
                log.warning(f"[http] Missing XML fallback for {path}")
                empty_xml = b'<?xml version="1.0" encoding="utf-8"?><config><localDatas></localDatas></config>'
                self.send_response(200)
                self.send_header("Content-Type", "application/xml; charset=utf-8")
                self.send_header("Content-Length", str(len(empty_xml)))
                self.end_headers()
                self.wfile.write(empty_xml)
                return

        if self._serve_precompressed(send_body=True):
            return
        return super().do_GET()

    def do_POST(self) -> None:
        self._post_body_read = False
        self._post_raw_body = b"{}"
        path = urlparse(self.path).path
        if path.startswith('/api/admin/'):
            import admin_buff
            return admin_buff.handle(self)
        self._drain_post_body()
        if path in ('/api/arena-events/status','/api/arena-events/action'):
            import arena_events
            return arena_events.handle(self,STORE)
        if path in ('/api/firepower/status','/api/firepower/action'):
            import firepower_events
            return firepower_events.handle(self,STORE)
        if path in ('/api/team-competitions/status','/api/team-competitions/action'):
            import team_competitions
            return team_competitions.handle(self,STORE)
        if path == '/api/guild-war':
            import guild_war
            return guild_war.handle(self, STORE)
        if path in ('/api/bots/get','/api/bots/save'):
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401,dict(success=False,message='Đăng nhập lại để thiết lập trận.'))
            from bot_setup import load_setup, save_setup, AI_TANKS
            try:
                import characters
                from storage import for_profile
                with for_profile(characters.for_username(session['username'])):
                    setup = save_setup(self._read_json()) if path.endswith('/save') else load_setup()
                return self._json(200,dict(success=True,setup=setup,tanks=list(AI_TANKS.values())))
            except ValueError as exc:
                return self._json(400,dict(success=False,message=str(exc)))
        if path == "/api/register":
            payload = self._read_json()
            result = STORE.register(
                str(payload.get("username") or ""),
                str(payload.get("password") or ""),
                str(payload.get("confirmPassword") or ""),
                str(payload.get("contact") or ""),
            )
            if result.get("success"):
                cookie = result.pop("cookie")
                return self._json(200, result, set_cookie=cookie)
            return self._json(200, result, clear_cookie=True)
        if path == '/api/netzone-gifts/action':
            session=STORE.session_from_cookie(self._cookie())
            if not session:return self._json(401,dict(success=False,message='Chưa đăng nhập.'))
            import netzone_gifts
            try:return self._json(200,netzone_gifts.perform(session['username'],self._read_json()))
            except ValueError as exc:return self._json(400,dict(success=False,message=str(exc),code=getattr(exc,'code','gift_invalid')))
        if path == '/api/netzone-social/action':
            session=STORE.session_from_cookie(self._cookie())
            if not session:return self._json(401,dict(success=False,message='Chưa đăng nhập.'))
            import netzone_social
            try:return self._json(200,netzone_social.perform(session['username'],self._read_json()))
            except ValueError as exc:return self._json(400,dict(success=False,message=str(exc),code=getattr(exc,'code','relation_invalid')))
        if path == '/api/netzone-quests/action':
            session=STORE.session_from_cookie(self._cookie())
            if not session:return self._json(401,dict(success=False,message='Chưa đăng nhập.'))
            import netzone_quests
            try:return self._json(200,netzone_quests.perform(session['username'],self._read_json()))
            except ValueError as exc:return self._json(400,dict(success=False,message=str(exc),code=getattr(exc,'code','quest_invalid')))
        if path == '/api/netzone-meta/action':
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {'success': False, 'message': 'Chưa đăng nhập.'})
            import netzone_meta
            try:
                return self._json(200, netzone_meta.perform(session['username'], self._read_json()))
            except ValueError as exc:
                return self._json(400, {'success': False, 'code': getattr(exc, 'code', 'event_invalid'), 'message': str(exc)})
        if path == '/api/source-campaigns/action':
            session=STORE.session_from_cookie(self._cookie())
            if not session:return self._json(401,dict(success=False,message='Chưa đăng nhập.'))
            import source_campaigns
            try:return self._json(200,source_campaigns.perform(session['username'],self._read_json()))
            except ValueError as exc:return self._json(400,dict(success=False,code=getattr(exc,'code','event_invalid'),message=str(exc)))
        if path == '/api/finance-fund/action':
            session=STORE.session_from_cookie(self._cookie())
            if not session:return self._json(401,dict(success=False,message='Chưa đăng nhập.'))
            import finance_fund
            try:return self._json(200,finance_fund.perform(session['username'],self._read_json()))
            except ValueError as exc:return self._json(400,dict(success=False,code=getattr(exc,'code','fund_invalid'),message=str(exc)))
        if path == '/api/netzone-events/action':
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {'success': False, 'message': 'Chưa đăng nhập.'})
            import netzone_events
            try:
                return self._json(200, netzone_events.perform(session['username'], self._read_json()))
            except ValueError as exc:
                return self._json(400, {'success': False, 'code': getattr(exc, 'code', 'event_invalid'), 'message': str(exc)})
        if path == "/api/giftcode/redeem":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            payload = self._read_json()
            import events_welfare
            try:
                return self._json(200, events_welfare.redeem_giftcode(session["username"], str(payload.get("code") or "")))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/checkin/claim":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            import events_welfare
            try:
                return self._json(200, events_welfare.claim_checkin(session["username"]))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/wheel/spin":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            import events_welfare
            try:
                return self._json(200, events_welfare.spin_wheel(session["username"]))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/vip/activate":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            payload = self._read_json()
            import events_welfare
            try:
                return self._json(200, events_welfare.activate_vip(session["username"], int(payload.get("level") or 0)))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/vip/claim":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            import events_welfare
            try:
                return self._json(200, events_welfare.claim_vip_daily(session["username"]))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/garage/convert":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            payload = self._read_json()
            import events_welfare
            try:
                return self._json(200, events_welfare.convert_item(session["username"], str(payload.get("recipeId") or ""), payload.get("operationId")))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/login":
            payload = self._read_json()
            result = STORE.login(str(payload.get("username") or ""), str(payload.get("password") or ""))
            if result.get("success"):
                cookie = result.pop("cookie")
                return self._json(200, result, set_cookie=cookie)
            return self._json(200, result, clear_cookie=True)
        if path == "/api/session":
            result = STORE.refresh_from_cookie(self._cookie())
            if result is None:
                return self._json(200, {"success": False}, clear_cookie=True)
            return self._json(200, result)
        if path == "/api/logout":
            STORE.logout_cookie(self._cookie())
            return self._json(200, {"success": True}, clear_cookie=True)
        if path == "/api/chat":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            payload = self._read_json()
            import characters, social_quests
            try:
                ident = characters.for_username(session["username"])
                rid = payload.get("roomId")
                msg = social_quests.post_chat(ident, session["username"], str(payload.get("channel") or "world"), str(payload.get("text") or ""), int(rid) if rid else None,
                                              recipient_id=payload.get('recipientId'))
                return self._json(200, {"success": True, "message": msg})
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/inventory/sort":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            payload = self._read_json()
            import social_quests
            try:
                return self._json(200, social_quests.sort_inventory(session["username"], int(payload.get("containerType") or 0)))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/quests/claim":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            payload = self._read_json()
            import social_quests
            try:
                return self._json(200, social_quests.claim_quest(session["username"], str(payload.get("questId") or "")))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/friends/add":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            payload = self._read_json()
            import social_quests
            try:
                return self._json(200, social_quests.add_friend(session["username"], int(payload.get("friendId") or 0)))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/halos/unlock":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            payload = self._read_json()
            import social_quests
            try:
                return self._json(200, social_quests.unlock_halo(session["username"], int(payload.get("itemId") or 0)))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/api/friends/remove":
            session = STORE.session_from_cookie(self._cookie())
            if not session:
                return self._json(401, {"success": False, "message": "Chưa đăng nhập."})
            payload = self._read_json()
            import social_quests
            try:
                return self._json(200, social_quests.remove_friend(session["username"], int(payload.get("friendId") or 0)))
            except ValueError as exc:
                return self._json(400, {"success": False, "message": str(exc)})
        if path == "/capi":
            return self._json(200, {"ok": True})
        self.send_error(404)


class Server(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 256
    allow_reuse_address = True
    def handle_error(self, request, client_address):
        exc = sys.exc_info()[1]
        if isinstance(exc, (BrokenPipeError, ConnectionResetError, TimeoutError)):
            log.debug('[http] Client disconnected from %s: %s', client_address, exc)
            return
        log.exception('[http] Request failed from %s', client_address)


def start_side_servers(html5_local=False, native_port=49119) -> None:
    from policy import start_policy_servers
    from sixcube_server import start_sixcube

    if html5_local:
        import sixcube_server, html5_bridge
        sixcube_server.LISTEN_PORT = native_port
        html5_bridge.TCP_DESTINATION = ("127.0.0.1", native_port)
        start_sixcube(bind="127.0.0.1")
    else:
        start_policy_servers()
        start_sixcube()


def start_https(bind: str, port: int) -> None:
    import ssl

    cert = DATA / "certs" / "cert.pem"
    key = DATA / "certs" / "key.pem"
    if not cert.exists() or not key.exists():
        log.warning("[https] missing certs, skip")
        return
    httpd = Server((bind, port), Handler)
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(str(cert), str(key))
    httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
    log.info(f"[https] https://{bind}:{port}/")
    threading.Thread(target=httpd.serve_forever, daemon=True).start()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--html5-local", action="store_true", help="HTML5 loopback only; no Flash policy or HTTPS services")
    parser.add_argument("--native-port", type=int, default=49119)
    parser.add_argument("--port", type=int, default=18083)
    parser.add_argument("--https-port", type=int, default=18443)
    parser.add_argument("--bind", default="0.0.0.0")
    parser.add_argument('--enable-admin-buff', action='store_true',
                        help='Explicitly enable loopback-only gift-mail admin; never grants on startup')
    parser.add_argument('--admin-key-file', type=Path,
                        help='Private key file outside www; contents are never printed or logged')
    parser.add_argument("--log-level", choices=LEVELS, default="WARNING", type=str.upper,
                        help="WARNING by default; DEBUG also records raw TCP packets")
    args = parser.parse_args()
    if args.admin_key_file and not args.enable_admin_buff:
        parser.error('--admin-key-file requires --enable-admin-buff')
    configure(args.log_level)
    from cpp_backend import initialize as initialize_acceleration
    initialize_acceleration()
    DATA.mkdir(parents=True, exist_ok=True)
    WWW.mkdir(parents=True, exist_ok=True)
    initialize()
    import characters
    characters.initialize()
    import guilds
    guilds.initialize()
    import guild_war
    guild_war.initialize()
    import offline_mail
    offline_mail.initialize()
    import world_boss_store
    world_boss_store.initialize()
    import social_quests
    social_quests.initialize()
    import events_welfare
    events_welfare.initialize()
    import netzone_events
    netzone_events.initialize()
    import finance_fund
    finance_fund.initialize()
    import source_campaigns
    source_campaigns.initialize()
    import netzone_meta
    netzone_meta.initialize()
    import netzone_quests
    netzone_quests.initialize()
    import netzone_gifts
    netzone_gifts.initialize()
    if args.enable_admin_buff:
        import admin_buff
        key_path = admin_buff.enable(args.admin_key_file)
        print('[admin] Local gift-mail admin: http://127.0.0.1:' + str(args.port) + '/admin/buff/')
        print('[admin] Operator key file (open locally, never share): ' + str(key_path))
    start_side_servers(args.html5_local, args.native_port)
    if not args.html5_local:
        start_https(args.bind, args.https_port)

    Server.allow_reuse_address = True
    for attempt in range(5):
        try:
            httpd = Server((args.bind, args.port), Handler)
            break
        except OSError as e:
            log.warning(f"[http] bind attempt {attempt+1} failed: {e}, retrying...")
            time.sleep(1)
    else:
        log.error(f"[http] ERROR: Could not bind port {args.port}!")
        return

    log.info(f"[http] http://{args.bind}:{args.port}/  www={WWW}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        log.info("[http] stop")


if __name__ == "__main__":
    main()
