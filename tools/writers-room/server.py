"""NeuroOffice Writers Room MVP: local-only HTTP host."""
from __future__ import annotations

import argparse
import json
import mimetypes
from storage import StateStore
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE = Path(__file__).resolve().parent
STATIC = BASE / "static"
MAX_BODY = 64 * 1024



class Handler(BaseHTTPRequestHandler):
    server_version = "NeuroOffice-WritersRoom/0.2.0"
    def log_message(self, fmt, *args):
        import sys
        if sys.stderr is not None:
            super().log_message(fmt, *args)
    def _respond(self, code, body, mime="application/json; charset=utf-8"):
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code, obj):
        self._respond(code, json.dumps(obj, ensure_ascii=False).encode("utf-8"))

    def _local(self):
        host = self.headers.get("Host", "").lower()
        port = self.server.server_address[1]
        allowed = {f"127.0.0.1:{port}", f"localhost:{port}"}
        origin = self.headers.get("Origin")
        if host not in allowed or (origin and origin not in {"http://" + h for h in allowed}):
            self._json(403, {"error":"Только локальный доступ."})
            return False
        return True

    def do_GET(self):
        if not self._local():
            return
        path = urlparse(self.path).path
        if path == "/api/state":
            try:
                with self.server.store.lock:
                    self._json(200, self.server.store.read())
            except Exception:
                self._json(500, {"error":"Не удалось прочитать данные. Файл сохранён."})
            return
        files = {"/":"index.html", "/index.html":"index.html", "/style.css":"style.css", "/app.js":"app.js"}
        file = files.get(path)
        if not file or not (STATIC/file).is_file():
            self._json(404, {"error":"Не найдено."})
            return
        mime = mimetypes.guess_type(file)[0] or "application/octet-stream"
        self._respond(200, (STATIC/file).read_bytes(), mime+"; charset=utf-8")

    def do_POST(self):
        if not self._local():
            return
        path = urlparse(self.path).path
        if path not in {"/api/generate","/api/review","/api/feedback","/api/import"}:
            self._json(404, {"error":"Не найдено."})
            return
        try:
            if self.headers.get_content_type() != "application/json":
                raise ValueError("Требуется JSON.")
            size = int(self.headers.get("Content-Length", "0"))
            if size <= 0 or size > MAX_BODY:
                raise ValueError("Неверный размер запроса.")
            payload = json.loads(self.rfile.read(size))
            if not isinstance(payload, dict):
                raise ValueError("Нужен JSON-объект.")
            self._json(200, {"state": self.server.store.update(path, payload)})
        except LookupError as exc:
            self._json(404, {"error":str(exc)})
        except (ValueError, TypeError) as exc:
            self._json(400, {"error":str(exc)})
        except Exception:
            self._json(500, {"error":"Не удалось обработать запрос. Предыдущие данные сохранены."})


def make_server(port=8784, data_path=None):
    httpd = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    httpd.store = StateStore(Path(data_path) if data_path else BASE / "data" / "state.json")
    return httpd


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--port", type=int, default=8784)
    p.add_argument("--data", type=Path)
    p.add_argument("--open", action="store_true", help="Открыть локальную страницу")
    args = p.parse_args()
    with make_server(args.port, args.data) as server:
        print(f"NeuroOffice Writers Room: http://127.0.0.1:{server.server_address[1]}/", flush=True)
        if args.open:
            import webbrowser
            webbrowser.open(f"http://127.0.0.1:{server.server_address[1]}/")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
