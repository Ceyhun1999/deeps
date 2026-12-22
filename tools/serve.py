#!/usr/bin/env python3
"""Локальный просмотр сайта: python3 tools/serve.py [порт]
Как на хостинге, по несуществующему адресу показывает site/404.html."""
import sys
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'

class Handler(SimpleHTTPRequestHandler):
    def send_error(self, code, message=None, explain=None):
        if code != HTTPStatus.NOT_FOUND: return super().send_error(code, message, explain)
        body = (SITE / '404.html').read_bytes()
        self.send_response(code)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if self.command != 'HEAD': self.wfile.write(body)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')  # правки видны сразу после обновления страницы
        super().end_headers()

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8800
print(f'http://localhost:{port}')
ThreadingHTTPServer(('127.0.0.1', port), partial(Handler, directory=str(SITE))).serve_forever()
