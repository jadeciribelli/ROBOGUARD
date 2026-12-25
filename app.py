import argparse
import json
import re
import shutil
import struct
import subprocess
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import BoundedSemaphore
from urllib.parse import urlsplit

from catalog import CATALOG_PATH, load_catalog


WEB = CATALOG_PATH.parent.parent / "web"
STATIC = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/resposta": ("resposta.html", "text/html; charset=utf-8"),
    "/resposta.js": ("resposta.js", "text/javascript; charset=utf-8"),
    "/offline.js": ("offline.js", "text/javascript; charset=utf-8"),
    "/install.js": ("install.js", "text/javascript; charset=utf-8"),
    "/manifest.webmanifest": ("manifest.webmanifest", "application/manifest+json; charset=utf-8"),
    "/icon-192.png": ("icon-192.png", "image/png"),
    "/icon-512.png": ("icon-512.png", "image/png"),
    "/app.css": ("app.css", "text/css; charset=utf-8"),
    "/app.js": ("app.js", "text/javascript; charset=utf-8"),
    "/inspection.webp": ("inspection.webp", "image/webp"),
}
MAX_FRAME_BYTES = 2 * 1024 * 1024
MAX_FRAME_EDGE = 1200
SIGNATURE = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR"
ANALYSIS_SLOTS = BoundedSemaphore(2)
TESSERACT = shutil.which("tesseract")
ROBOTS = json.loads(CATALOG_PATH.with_name("robots.json").read_text(encoding="utf-8"))


def identify(text: str) -> list[str]:
    normalized = " ".join(re.findall(r"[a-z0-9]+", text.casefold()))
    bounded = f" {normalized} "
    return [robot["id"] for robot in ROBOTS if any(f" {alias} " in bounded for alias in robot["aliases"])]


def valid_frame(body: bytes) -> bool:
    if len(body) < 33 or not body.startswith(SIGNATURE):
        return False
    width, height = struct.unpack_from(">II", body, len(SIGNATURE))
    return 0 < width <= MAX_FRAME_EDGE and 0 < height <= MAX_FRAME_EDGE


class RoboGuardServer(ThreadingHTTPServer):
    def __init__(self, address: tuple[str, int]):
        self.catalog = load_catalog(CATALOG_PATH)
        super().__init__(address, RoboGuardHandler)


class RoboGuardHandler(BaseHTTPRequestHandler):
    def setup(self):
        self.request.settimeout(15)
        super().setup()

    def send_payload(self, status: int, payload: bytes, content_type: str):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; img-src 'self' blob:; media-src 'self' blob:; "
            "object-src 'none'; base-uri 'none'; form-action 'self'",
        )
        self.end_headers()
        self.wfile.write(payload)

    def send_json(self, status: int, payload: dict):
        self.send_payload(status, json.dumps(payload, ensure_ascii=False).encode(), "application/json; charset=utf-8")

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/catalogo":
            self.send_json(200, {"robots": ROBOTS, "advisories": self.server.catalog, "recognition": bool(TESSERACT)})
            return
        asset = STATIC.get(path)
        if asset:
            filename, content_type = asset
            self.send_payload(200, (WEB / filename).read_bytes(), content_type)
            return
        self.send_json(404, {"error": "Página indisponível."})

    def do_POST(self):
        if urlsplit(self.path).path != "/api/identificar":
            self.send_json(404, {"error": "Rota indisponível."})
            return
        if not TESSERACT:
            self.send_json(503, {"error": "Leitura automática indisponível. Selecione o modelo manualmente."})
            return
        if self.headers.get_content_type() != "image/png":
            self.send_json(415, {"error": "Envie um quadro PNG."})
            return
        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            self.send_json(411, {"error": "Tamanho do quadro indisponível."})
            return
        if not 0 < length <= MAX_FRAME_BYTES:
            self.send_json(413, {"error": "O quadro excede o limite de análise."})
            return
        if not ANALYSIS_SLOTS.acquire(blocking=False):
            self.send_json(503, {"error": "Há outra leitura em andamento. Tente novamente ou selecione o modelo."})
            return
        try:
            frame = self.rfile.read(length)
            if len(frame) != length or not valid_frame(frame):
                self.send_json(400, {"error": "Quadro inválido. Escolha outra foto ou vídeo."})
                return
            scan = subprocess.run(
                [TESSERACT, "stdin", "stdout", "-l", "eng", "--psm", "11"],
                input=frame,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                timeout=8,
                check=True,
            )
        except (OSError, subprocess.SubprocessError):
            self.send_json(422, {"error": "Não foi possível ler o quadro. Tente uma foto nítida da etiqueta."})
            return
        finally:
            ANALYSIS_SLOTS.release()
        self.send_json(200, {"matches": identify(scan.stdout.decode("utf-8", errors="replace"))})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Aplicativo local do RoboGuard")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=3000)
    args = parser.parse_args()
    with RoboGuardServer((args.host, args.port)) as server:
        print(f"RoboGuard em http://{args.host}:{args.port}", flush=True)
        server.serve_forever()
