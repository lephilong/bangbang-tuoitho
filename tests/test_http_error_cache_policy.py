"""HTTP cache policy regression tests for static resources and errors.

The real application Handler is exercised over loopback HTTP. Importing app
does not call its main/bootstrap path; WWW is redirected to a temporary tree.
"""
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from pathlib import Path
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'server'))
import app


class ExplicitErrorCacheHandler(app.Handler):
    """Exercise an error handler that tries to attach a cacheable policy."""

    def do_GET(self):
        if urlparse(self.path).path == '/html5/assets_m871/explicit.css':
            self.send_response(404)
            self.send_header('Cache-Control', 'public, max-age=86400, immutable')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return
        if urlparse(self.path).path == '/html5/assets_m871/partial.css':
            self.send_response(206)
            self.send_header('Content-Length', '0')
            self.end_headers()
            return
        super().do_GET()


class StaticErrorCacheTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        assets = self.root / 'html5' / 'assets_m871'
        assets.mkdir(parents=True)
        (assets / 'present.css').write_text('body { color: #123; }', encoding='utf-8')
        self.www_patch = patch.object(app, 'WWW', self.root)
        self.www_patch.start()
        self.server = ThreadingHTTPServer(('127.0.0.1', 0), ExplicitErrorCacheHandler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self.close_server)

    def close_server(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)
        self.www_patch.stop()
        self.tmp.cleanup()

    def request(self, method, path, headers=None):
        conn = HTTPConnection('127.0.0.1', self.server.server_port, timeout=3)
        conn.request(method, path, headers=headers or {})
        response = conn.getresponse()
        body = response.read()
        result = response.status, dict((k.lower(), v) for k, v in response.getheaders()), body
        conn.close()
        return result

    def cache_control(self, method, path, headers=None):
        status, response_headers, _ = self.request(method, path, headers)
        return status, response_headers.get('cache-control')

    def test_missing_static_get_and_head_are_not_cached_immutable(self):
        for method in ('GET', 'HEAD'):
            with self.subTest(method=method):
                status, policy = self.cache_control(method, '/html5/assets_m871/missing.css?v=20261229')
                self.assertEqual(status, 404)
                self.assertEqual(policy, 'no-store')

    def test_explicit_cache_header_on_error_is_replaced(self):
        status, headers, _ = self.request('GET', '/html5/assets_m871/explicit.css')
        self.assertEqual(status, 404)
        self.assertEqual(headers.get('cache-control'), 'no-store')

    def test_successful_static_get_and_conditional_304_keep_immutable_policy(self):
        status, headers, _ = self.request('GET', '/html5/assets_m871/present.css?v=20261229')
        self.assertEqual(status, 200)
        self.assertEqual(headers.get('cache-control'), 'public, max-age=86400, immutable')
        self.assertIn('last-modified', headers)
        status, policy = self.cache_control('GET', '/html5/assets_m871/present.css?v=20261229',
                                            {'If-Modified-Since': headers['last-modified']})
        self.assertEqual(status, 304)
        self.assertEqual(policy, 'public, max-age=86400, immutable')

    def test_successful_partial_static_response_keeps_immutable_policy(self):
        status, policy = self.cache_control('GET', '/html5/assets_m871/partial.css?v=20261229')
        self.assertEqual(status, 206)
        self.assertEqual(policy, 'public, max-age=86400, immutable')


if __name__ == '__main__':
    unittest.main()
