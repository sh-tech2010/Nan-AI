"""
Nan AI - Unified Web + PyTorch Launcher Server (Port 8000)
Serves the Nan AI web UI on http://127.0.0.1:8000 and exposes launcher controls
(/api/launcher/status, /api/launcher/start, /api/launcher/stop) so the user can
directly start or stop the PyTorch server (127.0.0.1:8001) from the UI menu.
"""

import gzip
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

AI_DIR = os.path.dirname(os.path.abspath(__file__))
PYTORCH_SERVER = os.path.join(AI_DIR, "pytorch", "server.py")
CLOUDFLARED_BIN = os.path.join(AI_DIR, "bin", "cloudflared.exe")
NGROK_BIN = os.path.join(AI_DIR, "bin", "ngrok.exe")
NGROK_CFG_FILE = os.path.join(AI_DIR, "pytorch", "checkpoints", "ngrok_config.json")
PT_PROCESS = None
TUNNEL_PROCESS = None
TUNNEL_URL = None
TUNNEL_ERROR = None


def _find_cloudflared() -> str:
    if os.path.isfile(CLOUDFLARED_BIN):
        return CLOUDFLARED_BIN
    return shutil.which("cloudflared") or ""


def _find_ngrok() -> str:
    if os.path.isfile(NGROK_BIN):
        return NGROK_BIN
    return shutil.which("ngrok") or ""


def _load_ngrok_config() -> dict:
    if os.path.isfile(NGROK_CFG_FILE):
        try:
            return json.load(open(NGROK_CFG_FILE, "r", encoding="utf-8"))
        except Exception:
            pass
    return {"authtoken": "", "domain": ""}


def _save_ngrok_config(authtoken: str, domain: str) -> dict:
    os.makedirs(os.path.dirname(NGROK_CFG_FILE), exist_ok=True)
    prev = _load_ngrok_config()
    clean_tok = str(authtoken or "").strip() or prev.get("authtoken", "")
    clean_dom = str(domain or "").strip().replace("https://", "").replace("http://", "").split("/")[0]
    cfg = {"authtoken": clean_tok, "domain": clean_dom}
    with open(NGROK_CFG_FILE, "w", encoding="utf-8") as f:
        json.dump(cfg, f, indent=2)
    return cfg


def _poll_ngrok_url() -> str:
    try:
        with urllib.request.urlopen("http://127.0.0.1:4040/api/tunnels", timeout=0.8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            for t in data.get("tunnels", []):
                u = str(t.get("public_url") or "")
                if u.startswith("https://"):
                    return u
            for t in data.get("tunnels", []):
                u = str(t.get("public_url") or "")
                if u:
                    return u
    except Exception:
        pass
    return ""


def _get_pytorch_cmd() -> list:
    if sys.version_info[:2] == (3, 13):
        return [sys.executable, PYTORCH_SERVER]
    if shutil.which("py"):
        return ["py", "-3.13", PYTORCH_SERVER]
    return [sys.executable, PYTORCH_SERVER]


def _is_tunnel_running() -> bool:
    return TUNNEL_PROCESS is not None and TUNNEL_PROCESS.poll() is None


def _watch_tunnel_output(proc) -> None:
    global TUNNEL_URL, TUNNEL_ERROR
    try:
        for raw_line in iter(proc.stdout.readline, b""):
            line = raw_line.decode("utf-8", errors="ignore").strip()
            m = re.search(r"(https://[a-zA-Z0-9.-]+\.trycloudflare\.com)", line)
            if m:
                TUNNEL_URL = m.group(1)
                TUNNEL_ERROR = None
    except Exception as exc:
        TUNNEL_ERROR = str(exc)


def is_pytorch_running() -> bool:
    try:
        with urllib.request.urlopen("http://127.0.0.1:8001/health", timeout=0.6) as resp:
            return resp.status == 200
    except Exception:
        return False


class NanLauncherHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=AI_DIR, **kwargs)

    def _send_json(self, code: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _is_local_admin_request(self) -> bool:
        client_ip = str((self.client_address or ("",))[0] or "")
        if client_ip not in ("127.0.0.1", "::1"):
            return False
        if self.headers.get("Cf-Connecting-Ip") or self.headers.get("X-Forwarded-For"):
            return False
        host = str(self.headers.get("Host", "") or "").lower().split(":", 1)[0]
        return host in ("localhost", "127.0.0.1", "")

    def _proxy_pytorch(self, method: str) -> None:
        if self.path.startswith("/pt-api"):
            target_path = self.path[len("/pt-api") :] or "/"
        else:
            target_path = self.path
        clean_target = target_path.split("?", 1)[0]
        if not self._is_local_admin_request() and clean_target in (
            "/api/image/restriction",
            "/api/image/diffusers/load",
            "/api/llm/train",
            "/api/image/train",
            "/api/image/teach",
            "/api/system/usage",
            "/api/dev/key",
            "/api/dev/key/regenerate",
        ):
            self._send_json(403, {"error": "Admin backend controls are restricted to localhost."})
            return
        target_url = f"http://127.0.0.1:8001{target_path}"
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length > 0 else None
        headers = {}
        for h_name in ("Content-Type", "Authorization", "X-API-Key"):
            if self.headers.get(h_name):
                headers[h_name] = self.headers.get(h_name)
        req = urllib.request.Request(target_url, data=body, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=1800) as resp:
                ctype = resp.headers.get("Content-Type", "application/json")
                is_stream = (
                    "ndjson" in ctype.lower()
                    or "event-stream" in ctype.lower()
                    or target_path.endswith("/stream")
                )
                if is_stream:
                    self.send_response(resp.status)
                    self.send_header("Content-Type", ctype)
                    self.send_header("Cache-Control", "no-cache")
                    self.send_header("Access-Control-Allow-Origin", "*")
                    self.send_header("Connection", "close")
                    self.end_headers()
                    self.close_connection = True
                    try:
                        for raw_line in resp:
                            if not raw_line:
                                continue
                            self.wfile.write(raw_line)
                            self.wfile.flush()
                    except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                        pass
                else:
                    resp_bytes = resp.read()
                    self.send_response(resp.status)
                    self.send_header("Content-Type", ctype)
                    self.send_header("Access-Control-Allow-Origin", "*")
                    self.send_header("Content-Length", str(len(resp_bytes)))
                    self.end_headers()
                    self.wfile.write(resp_bytes)
        except urllib.error.HTTPError as err:
            err_bytes = err.read()
            self.send_response(err.code)
            self.send_header("Content-Type", err.headers.get("Content-Type", "application/json"))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", str(len(err_bytes)))
            self.end_headers()
            self.wfile.write(err_bytes)
        except Exception as exc:
            self._send_json(503, {"error": f"Backend server offline or unreachable: {exc}"})

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-API-Key, ngrok-skip-browser-warning")
        self.end_headers()

    def do_GET(self) -> None:
        if self.path.startswith("/pt-api") or self.path.startswith("/v1/"):
            self._proxy_pytorch("GET")
            return
        if self.path.startswith("/api/launcher/") and not self._is_local_admin_request():
            self._send_json(403, {"error": "Launcher controls are restricted to localhost."})
            return
        if self.path == "/api/launcher/status":
            self._send_json(
                200,
                {
                    "launcher": True,
                    "pytorchRunning": is_pytorch_running(),
                    "managedPid": PT_PROCESS.pid if PT_PROCESS and PT_PROCESS.poll() is None else None,
                    "tunnelRunning": _is_tunnel_running(),
                    "tunnelUrl": TUNNEL_URL if _is_tunnel_running() else None,
                    "tunnelInstalled": bool(_find_cloudflared()),
                    "tunnelError": TUNNEL_ERROR,
                },
            )
            return
        if self.path == "/api/launcher/tunnel/status":
            self._send_json(
                200,
                {
                    "running": _is_tunnel_running(),
                    "url": TUNNEL_URL if _is_tunnel_running() else None,
                    "installed": bool(_find_cloudflared()),
                    "ngrokInstalled": bool(_find_ngrok()),
                    "error": TUNNEL_ERROR,
                },
            )
            return
        if self.path == "/api/launcher/ngrok/config":
            cfg = _load_ngrok_config()
            self._send_json(
                200,
                {
                    "installed": bool(_find_ngrok()),
                    "hasToken": bool(cfg.get("authtoken")),
                    "domain": cfg.get("domain", ""),
                },
            )
            return
        clean_path = self.path.split("?", 1)[0]
        if not self._is_local_admin_request() and clean_path in (
            "/websters-dictionary.js",
            "/wordnet-dictionary.js",
        ):
            stub = b"/* skipped for remote guest */\n"
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript; charset=utf-8")
            self.send_header("Cache-Control", "public, max-age=3600")
            self.send_header("Content-Length", str(len(stub)))
            self.end_headers()
            self.wfile.write(stub)
            return
        if clean_path == "/":
            clean_path = "/index.html"
        elif clean_path == "/mobile-ai":
            clean_path = "/mobile-ai/index.html"
        elif clean_path.endswith("/"):
            clean_path = clean_path + "index.html"
        if clean_path.endswith((".html", ".js", ".css", ".json", ".svg")):
            rel = clean_path.lstrip("/")
            fs_path = os.path.realpath(os.path.join(self.directory or AI_DIR, rel))
            root_real = os.path.realpath(self.directory or AI_DIR)
            if fs_path.startswith(root_real + os.sep) and os.path.isfile(fs_path):
                ctype = (
                    "text/html; charset=utf-8"
                    if fs_path.endswith(".html")
                    else "application/javascript; charset=utf-8"
                    if fs_path.endswith(".js")
                    else "text/css; charset=utf-8"
                    if fs_path.endswith(".css")
                    else "application/json; charset=utf-8"
                    if fs_path.endswith(".json")
                    else "image/svg+xml"
                )
                with open(fs_path, "rb") as sf:
                    raw_bytes = sf.read()
                use_gzip = "gzip" in self.headers.get("Accept-Encoding", "").lower() and len(raw_bytes) >= 1024
                out_bytes = gzip.compress(raw_bytes, compresslevel=5) if use_gzip else raw_bytes
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header(
                    "Cache-Control",
                    "no-cache" if fs_path.endswith(".html") else "public, max-age=3600",
                )
                if use_gzip:
                    self.send_header("Content-Encoding", "gzip")
                    self.send_header("Vary", "Accept-Encoding")
                self.send_header("Content-Length", str(len(out_bytes)))
                self.end_headers()
                self.wfile.write(out_bytes)
                return
        super().do_GET()

    def do_POST(self) -> None:
        global PT_PROCESS
        if self.path.startswith("/pt-api") or self.path.startswith("/v1/"):
            self._proxy_pytorch("POST")
            return
        if self.path.startswith("/api/launcher/") and not self._is_local_admin_request():
            self._send_json(403, {"error": "Launcher controls are restricted to localhost."})
            return
        if self.path == "/api/launcher/start":
            if is_pytorch_running():
                self._send_json(200, {"ok": True, "alreadyRunning": True, "pytorchRunning": True})
                return
            log_path = os.path.join(AI_DIR, "pytorch", "server.log")
            if not (PT_PROCESS and PT_PROCESS.poll() is None):
                log_f = open(log_path, "w", encoding="utf-8", errors="ignore")
                PT_PROCESS = subprocess.Popen(
                    _get_pytorch_cmd(),
                    cwd=os.path.dirname(AI_DIR),
                    stdout=log_f,
                    stderr=subprocess.STDOUT,
                )
            # Wait up to 60s for port 8001 to come up (break early if process exits)
            for _ in range(120):
                if is_pytorch_running():
                    break
                if PT_PROCESS.poll() is not None:
                    break
                time.sleep(0.5)
            running = is_pytorch_running()
            err_txt = None
            if not running and os.path.exists(log_path):
                try:
                    with open(log_path, "r", encoding="utf-8", errors="ignore") as lf:
                        err_txt = lf.read()[-400:].strip() or None
                except Exception:
                    pass
            self._send_json(
                200 if running else 500,
                {
                    "ok": running,
                    "pid": PT_PROCESS.pid if PT_PROCESS else None,
                    "pytorchRunning": running,
                    "error": err_txt,
                },
            )
            return

        if self.path == "/api/launcher/stop":
            if PT_PROCESS and PT_PROCESS.poll() is None:
                PT_PROCESS.terminate()
                try:
                    PT_PROCESS.wait(timeout=3)
                except Exception:
                    PT_PROCESS.kill()
            PT_PROCESS = None
            self._send_json(200, {"ok": True, "pytorchRunning": is_pytorch_running()})
            return

        if self.path == "/api/launcher/ngrok/config":
            length = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
            try:
                body = json.loads(raw)
            except Exception:
                body = {}
            cfg = _save_ngrok_config(body.get("authtoken", ""), body.get("domain", ""))
            ng_exe = _find_ngrok()
            if ng_exe and cfg.get("authtoken"):
                subprocess.run([ng_exe, "config", "add-authtoken", cfg["authtoken"]], check=False)
            self._send_json(200, {"ok": True, "hasToken": bool(cfg.get("authtoken")), "domain": cfg.get("domain", "")})
            return

        if self.path == "/api/launcher/tunnel/start":
            global TUNNEL_PROCESS, TUNNEL_URL, TUNNEL_ERROR
            if _is_tunnel_running():
                self._send_json(200, {"ok": True, "running": True, "url": TUNNEL_URL})
                return
            length = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
            try:
                req_data = json.loads(raw) if raw.strip() else {}
            except Exception:
                req_data = {}
            ng_cfg = _load_ngrok_config()
            provider = str(req_data.get("provider") or "").strip().lower()
            if not provider:
                provider = "ngrok" if ng_cfg.get("authtoken") else "cloudflare"

            TUNNEL_URL = None
            TUNNEL_ERROR = None
            if provider == "ngrok":
                ng_exe = _find_ngrok()
                if not ng_exe:
                    self._send_json(400, {"ok": False, "error": "ngrok.exe not found in ai/bin/"})
                    return
                if not ng_cfg.get("authtoken"):
                    self._send_json(400, {"ok": False, "error": "Save your ngrok authtoken first."})
                    return
                subprocess.run([ng_exe, "config", "add-authtoken", ng_cfg["authtoken"]], check=False)
                cmd = [ng_exe, "http"]
                if ng_cfg.get("domain"):
                    cmd.append(f"--url={ng_cfg['domain']}")
                cmd.append("8000")
                TUNNEL_PROCESS = subprocess.Popen(cmd, cwd=AI_DIR, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
                for _ in range(32):
                    u = _poll_ngrok_url()
                    if u:
                        TUNNEL_URL = u
                        break
                    if not _is_tunnel_running():
                        break
                    time.sleep(0.35)
                if not TUNNEL_URL and not _is_tunnel_running() and TUNNEL_PROCESS.stdout:
                    try:
                        TUNNEL_ERROR = TUNNEL_PROCESS.stdout.read().decode("utf-8", errors="ignore")[-300:].strip() or "ngrok exited"
                    except Exception:
                        TUNNEL_ERROR = "ngrok failed to start"
                self._send_json(
                    200,
                    {
                        "ok": _is_tunnel_running(),
                        "running": _is_tunnel_running(),
                        "url": TUNNEL_URL,
                        "provider": "ngrok",
                        "error": TUNNEL_ERROR,
                    },
                )
                return

            exe = _find_cloudflared()
            if not exe:
                self._send_json(400, {"ok": False, "error": "cloudflared.exe not found in ai/bin/"})
                return
            TUNNEL_PROCESS = subprocess.Popen(
                [exe, "tunnel", "--no-autoupdate", "--url", "http://127.0.0.1:8000"],
                cwd=AI_DIR,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
            )
            threading.Thread(target=_watch_tunnel_output, args=(TUNNEL_PROCESS,), daemon=True).start()
            for _ in range(40):
                if TUNNEL_URL or not _is_tunnel_running():
                    break
                time.sleep(0.25)
            self._send_json(
                200,
                {
                    "ok": _is_tunnel_running(),
                    "running": _is_tunnel_running(),
                    "url": TUNNEL_URL,
                    "provider": "cloudflare",
                    "error": TUNNEL_ERROR,
                },
            )
            return

        if self.path == "/api/launcher/tunnel/stop":
            if TUNNEL_PROCESS and TUNNEL_PROCESS.poll() is None:
                TUNNEL_PROCESS.terminate()
                try:
                    TUNNEL_PROCESS.wait(timeout=3)
                except Exception:
                    TUNNEL_PROCESS.kill()
            TUNNEL_PROCESS = None
            TUNNEL_URL = None
            self._send_json(200, {"ok": True, "running": False, "url": None})
            return

        self._send_json(404, {"error": "Unknown endpoint"})

    def log_message(self, format, *args) -> None:
        return


def get_lan_ip() -> str:
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"


def main() -> None:
    host = "0.0.0.0"
    port = 8000
    lan_ip = get_lan_ip()
    server = ThreadingHTTPServer((host, port), NanLauncherHandler)
    print(f"Nan AI Studio PC URL:     http://127.0.0.1:{port}")
    if lan_ip != "127.0.0.1":
        print(f"Nan AI Studio Mobile URL: http://{lan_ip}:{port} (open on phone over same Wi-Fi)")
    server.serve_forever()


if __name__ == "__main__":
    main()
