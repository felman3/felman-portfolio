"""Serve ./site the way Vercel will: headers, redirects and clean URLs from vercel.json, 404.html for misses."""
import http.server, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "site"
CFG = json.loads((ROOT / "vercel.json").read_text())


def to_re(src):
    return re.compile("^" + re.sub(r"\(\.\*\)", "(.*)", src.replace("(img|certs|data)", "(img|certs|data)")) + "$")


RULES = [(to_re(h["source"]), h["headers"]) for h in CFG.get("headers", [])]
REDIRECTS = {r["source"]: r["destination"] for r in CFG.get("redirects", [])}


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT), **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        path = self.path.split("?")[0]
        for rx, hs in RULES:
            if rx.match(path):
                for h in hs:
                    self.send_header(h["key"], h["value"])
        super().end_headers()

    def do_GET(self):
        path = self.path.split("?")[0]
        if path in REDIRECTS:
            self.send_response(308); self.send_header("Location", REDIRECTS[path]); self.end_headers(); return
        f = ROOT / path.lstrip("/")
        if path != "/" and not f.exists() and (ROOT / (path.lstrip("/") + ".html")).exists():
            self.path = path + ".html"
        elif path != "/" and not f.exists():
            body = (ROOT / "404.html").read_bytes()
            self.send_response(404); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(body))); self.end_headers()
            self.wfile.write(body); return
        # compress text the way Vercel does, so local measurements are comparable
        target = ROOT / (self.path.split("?")[0].lstrip("/") or "index.html")
        if target.is_dir(): target = target / "index.html"
        if target.suffix in (".html", ".css", ".js", ".json", ".svg", ".xml", ".txt") and "gzip" in self.headers.get("Accept-Encoding", "") and target.exists():
            import gzip
            body = gzip.compress(target.read_bytes(), 6)
            self.send_response(200)
            self.send_header("Content-Type", self.guess_type(str(target)))
            self.send_header("Content-Encoding", "gzip"); self.send_header("Content-Length", str(len(body)))
            self.end_headers(); self.wfile.write(body); return
        return super().do_GET()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
