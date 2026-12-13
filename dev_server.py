"""Local test server for the site (run via http-server.bat).

Serves the repo root with browser caching turned off, so edited CSS/JS
shows up on a normal refresh instead of the browser reusing stale copies.
"""
import http.server
import os
import sys

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
os.chdir(os.path.dirname(os.path.abspath(__file__)))


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


print(f'Serving {os.getcwd()} at http://localhost:{port}/  (Ctrl+C to stop)')
try:
    http.server.ThreadingHTTPServer(('', port), NoCacheHandler).serve_forever()
except KeyboardInterrupt:
    pass
