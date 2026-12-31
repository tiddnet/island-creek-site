#!/usr/bin/env python3
"""Local preview of site/ on 127.0.0.1, with caching off."""
import http.server, sys
from functools import partial
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


port = int(sys.argv[1]) if len(sys.argv) > 1 else 4317
http.server.ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(ROOT / "site"))).serve_forever()
