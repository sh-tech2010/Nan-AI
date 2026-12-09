"""
Nan AI - PyTorch Local Inference & Training HTTP Server
Runs on http://127.0.0.1:8001 and connects to Nan AI's web UI (ai/index.html).
"""

import json
import os
import re
import secrets
import sys
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

_PT_LIBS = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".pt")
if os.path.isdir(_PT_LIBS) and _PT_LIBS not in sys.path:
    sys.path.insert(0, _PT_LIBS)

_TORCH_LIB = os.path.join(_PT_LIBS, "torch", "lib")
for _dll_dir in (_TORCH_LIB, os.path.dirname(sys.executable), sys.base_prefix):
    if _dll_dir and os.path.isdir(_dll_dir):
        os.environ["PATH"] = _dll_dir + os.pathsep + os.environ.get("PATH", "")
        if hasattr(os, "add_dll_directory"):
            try:
                os.add_dll_directory(_dll_dir)
            except Exception:
                pass

import torch

from face_swap_pytorch import OUTPUTS_DIR, PyTorchFaceSwapper, get_shared_enhancer
from image_gen_pytorch import PyTorchImageGenerator, watermark_image_data_url, watermark_video_data_url
from llm_pytorch import PyTorchTransformerLLM
from schema_pytorch import PyTorchNeuralSchema
from vision_pytorch import VisionCNN

CKPT_DIR = os.path.join(os.path.dirname(__file__), "checkpoints")
LLM_CKPT = os.path.join(CKPT_DIR, "nan_ai_llm_v3.pt")
IMG_CKPT = os.path.join(CKPT_DIR, "nan_ai_image_gen.pt")
API_KEY_FILE = os.path.join(CKPT_DIR, "nan_api_key.json")
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434")
DEFAULT_OLLAMA_MODEL = "gemma2-2b-local:latest"


def load_or_create_api_key() -> str:
    os.makedirs(CKPT_DIR, exist_ok=True)
    if os.path.isfile(API_KEY_FILE):
        try:
            data = json.load(open(API_KEY_FILE, "r", encoding="utf-8"))
            key = str(data.get("apiKey") or "").strip()
            if key:
                return key
        except Exception:
            pass
    key = "nan-sk-" + secrets.token_hex(16)
    with open(API_KEY_FILE, "w", encoding="utf-8") as f:
        json.dump({"apiKey": key, "createdAt": int(time.time())}, f, indent=2)
    return key


def regenerate_api_key() -> str:
    os.makedirs(CKPT_DIR, exist_ok=True)
    key = "nan-sk-" + secrets.token_hex(16)
    with open(API_KEY_FILE, "w", encoding="utf-8") as f:
        json.dump({"apiKey": key, "createdAt": int(time.time())}, f, indent=2)
    return key


def resolve_public_model_name(model_name: str) -> str:
    raw = str(model_name or "").strip()
    aliases = {
        "nan2-2b-local": "gemma2-2b-local:latest",
        "nan-1.7-local": "nan-1.7-local:latest",
        "nan-0.6-local": "nan-0.6-local:latest",
        "nan-ai": DEFAULT_OLLAMA_MODEL,
        "pytorch-local": "pytorch-local",
    }
    return aliases.get(raw, raw or DEFAULT_OLLAMA_MODEL)


def format_openai_messages(messages: list) -> tuple:
    if not isinstance(messages, list) or not messages:
        return "", None
    sys_parts = []
    conv_parts = []
    for msg in messages:
        if not isinstance(msg, dict):
            continue
        role = str(msg.get("role") or "user").strip().lower()
        content = msg.get("content", "")
        if isinstance(content, list):
            content = " ".join(str(p.get("text", "")) for p in content if isinstance(p, dict) and p.get("type") == "text")
        text = str(content or "").strip()
        if not text:
            continue
        if role == "system":
            sys_parts.append(text)
        elif role == "assistant":
            conv_parts.append(f"Assistant: {text}")
        else:
            conv_parts.append(f"User: {text}")
    if len(conv_parts) == 1 and conv_parts[0].startswith("User: "):
        prompt = conv_parts[0][len("User: "):]
    else:
        prompt = "\n".join(conv_parts) + "\nAssistant:"
    sys_prompt = "\n".join(sys_parts).strip() or None
    return prompt, sys_prompt


_OLLAMA_INFO_CACHE: dict = {}
_PREV_CPU_TIMES = None
_LATEST_CPU_PCT = 0.0
_CPU_SAMPLER_STARTED = False
_CPU_LOCK = threading.Lock()


def _read_win_cpu_times():
    import ctypes
    from ctypes import wintypes

    class FILETIME(ctypes.Structure):
        _fields_ = [("dwLowDateTime", wintypes.DWORD), ("dwHighDateTime", wintypes.DWORD)]

    idle_ft, kern_ft, user_ft = FILETIME(), FILETIME(), FILETIME()
    if ctypes.windll.kernel32.GetSystemTimes(ctypes.byref(idle_ft), ctypes.byref(kern_ft), ctypes.byref(user_ft)):
        to_int = lambda ft: (int(ft.dwHighDateTime) << 32) | int(ft.dwLowDateTime)
        return (to_int(idle_ft), to_int(kern_ft), to_int(user_ft))
    return None


def _cpu_sampler_loop():
    global _PREV_CPU_TIMES, _LATEST_CPU_PCT
    while True:
        time.sleep(1.0)
        try:
            cur = _read_win_cpu_times()
            if cur is not None and isinstance(_PREV_CPU_TIMES, tuple):
                d_idle = cur[0] - _PREV_CPU_TIMES[0]
                d_kern = cur[1] - _PREV_CPU_TIMES[1]
                d_user = cur[2] - _PREV_CPU_TIMES[2]
                d_total = d_kern + d_user
                if d_total > 0:
                    pct = max(0.0, min(100.0, (1.0 - (d_idle / d_total)) * 100.0))
                    _LATEST_CPU_PCT = round((0.35 * _LATEST_CPU_PCT) + (0.65 * pct), 1)
                _PREV_CPU_TIMES = cur
        except Exception:
            pass


def _ensure_cpu_sampler():
    global _PREV_CPU_TIMES, _LATEST_CPU_PCT, _CPU_SAMPLER_STARTED
    with _CPU_LOCK:
        if _CPU_SAMPLER_STARTED:
            return
        _CPU_SAMPLER_STARTED = True
        t0 = _read_win_cpu_times()
        if t0 is not None:
            _PREV_CPU_TIMES = t0
            time.sleep(0.25)
            t1 = _read_win_cpu_times()
            if t1 is not None:
                d_idle = t1[0] - t0[0]
                d_kern = t1[1] - t0[1]
                d_user = t1[2] - t0[2]
                d_total = d_kern + d_user
                if d_total > 0:
                    _LATEST_CPU_PCT = round(max(0.0, min(100.0, (1.0 - (d_idle / d_total)) * 100.0)), 1)
                _PREV_CPU_TIMES = t1
        threading.Thread(target=_cpu_sampler_loop, daemon=True).start()


def get_system_usage() -> dict:
    cpu_pct = 0.0
    ram_pct = 0.0
    ram_used_gb = 0.0
    ram_total_gb = 0.0
    try:
        import psutil  # type: ignore
        cpu_pct = float(psutil.cpu_percent(interval=0.2 if not _CPU_SAMPLER_STARTED else None))
        vm = psutil.virtual_memory()
        ram_pct = float(vm.percent)
        ram_used_gb = round(vm.used / (1024 ** 3), 2)
        ram_total_gb = round(vm.total / (1024 ** 3), 2)
        return {
            "cpuPercent": round(cpu_pct, 1),
            "ramPercent": round(ram_pct, 1),
            "ramUsedGb": ram_used_gb,
            "ramTotalGb": ram_total_gb,
        }
    except Exception:
        pass

    try:
        import ctypes
        from ctypes import wintypes

        class MEMORYSTATUSEX(ctypes.Structure):
            _fields_ = [
                ("dwLength", wintypes.DWORD),
                ("dwMemoryLoad", wintypes.DWORD),
                ("ullTotalPhys", ctypes.c_uint64),
                ("ullAvailPhys", ctypes.c_uint64),
                ("ullTotalPageFile", ctypes.c_uint64),
                ("ullAvailPageFile", ctypes.c_uint64),
                ("ullTotalVirtual", ctypes.c_uint64),
                ("ullAvailVirtual", ctypes.c_uint64),
                ("sullAvailExtendedVirtual", ctypes.c_uint64),
            ]

        mem = MEMORYSTATUSEX()
        mem.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(mem)):
            ram_pct = float(mem.dwMemoryLoad)
            ram_total_gb = round(mem.ullTotalPhys / (1024 ** 3), 2)
            ram_used_gb = round((mem.ullTotalPhys - mem.ullAvailPhys) / (1024 ** 3), 2)

        _ensure_cpu_sampler()
        cpu_pct = _LATEST_CPU_PCT
    except Exception:
        pass

    return {
        "cpuPercent": round(cpu_pct, 1),
        "ramPercent": round(ram_pct, 1),
        "ramUsedGb": ram_used_gb,
        "ramTotalGb": ram_total_gb,
    }


def get_ollama_models() -> list:
    try:
        with urllib.request.urlopen(f"{OLLAMA_URL}/api/tags", timeout=0.8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return [m["name"] for m in data.get("models", []) if m.get("name")]
    except Exception:
        return []


def get_ollama_model_info(model: str = DEFAULT_OLLAMA_MODEL) -> dict:
    if model in _OLLAMA_INFO_CACHE:
        return _OLLAMA_INFO_CACHE[model]
    try:
        size_bytes = 0
        with urllib.request.urlopen(f"{OLLAMA_URL}/api/tags", timeout=0.8) as resp:
            tags = json.loads(resp.read().decode("utf-8"))
            for m in tags.get("models", []):
                if m.get("name") == model:
                    size_bytes = int(m.get("size") or 0)
                    break

        req = urllib.request.Request(
            f"{OLLAMA_URL}/api/show",
            data=json.dumps({"model": model}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=1.5) as resp:
            show = json.loads(resp.read().decode("utf-8"))

        details = show.get("details") or {}
        mi = show.get("model_info") or {}
        arch = str(mi.get("general.architecture") or details.get("family") or "gemma2")
        info = {
            "model": model,
            "parameters": int(mi.get("general.parameter_count") or 0),
            "parameterSize": str(details.get("parameter_size") or ""),
            "quantization": str(details.get("quantization_level") or ""),
            "format": str(details.get("format") or "gguf"),
            "family": arch,
            "layers": mi.get(f"{arch}.block_count"),
            "dModel": mi.get(f"{arch}.embedding_length"),
            "nHeads": mi.get(f"{arch}.attention.head_count"),
            "nKvHeads": mi.get(f"{arch}.attention.head_count_kv"),
            "dFF": mi.get(f"{arch}.feed_forward_length"),
            "contextLength": mi.get(f"{arch}.context_length"),
            "sizeBytes": size_bytes,
        }
        _OLLAMA_INFO_CACHE[model] = info
        return info
    except Exception:
        return {}


NAN_AI_OLLAMA_SYSTEM = (
    "You are Nan AI, a helpful and knowledgeable assistant. "
    "Give clear, thorough, well-structured answers with key points and examples when explaining concepts."
)


def ollama_generate(
    prompt: str,
    model: str = DEFAULT_OLLAMA_MODEL,
    temperature: float = 0.7,
    num_predict: int = -1,
) -> str:
    payload = json.dumps(
        {
            "model": model,
            "system": NAN_AI_OLLAMA_SYSTEM,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": float(temperature),
                "num_predict": int(num_predict),
            },
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        f"{OLLAMA_URL}/api/generate",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=1800) as resp:
        res = json.loads(resp.read().decode("utf-8"))
        return str(res.get("response", "")).strip()


def ollama_generate_stream(
    prompt: str,
    model: str = DEFAULT_OLLAMA_MODEL,
    temperature: float = 0.7,
    num_predict: int = -1,
):
    payload = json.dumps(
        {
            "model": model,
            "system": NAN_AI_OLLAMA_SYSTEM,
            "prompt": prompt,
            "stream": True,
            "options": {
                "temperature": float(temperature),
                "num_predict": int(num_predict),
            },
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        f"{OLLAMA_URL}/api/generate",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        for raw_line in resp:
            line = raw_line.decode("utf-8", errors="replace").strip()
            if not line:
                continue
            try:
                chunk = json.loads(line)
            except json.JSONDecodeError:
                continue
            token = chunk.get("response", "")
            if token:
                yield str(token)
            if chunk.get("done"):
                break

DEFAULT_SAMPLES = [
    {"prompt": "hello", "response": "Hello! I am Nan AI powered by PyTorch. How can I help you today?"},
    {"prompt": "hey man whats up buddy", "response": "Hey! Doing great and running smoothly on PyTorch. What's on your mind today?"},
    {"prompt": "whats up", "response": "Not much—just ready to chat, solve problems, or create images and videos with you! What's up with you?"},
    {"prompt": "how are you", "response": "I am doing great and running smoothly on PyTorch tensors! How are you doing today?"},
    {"prompt": "who are you", "response": "I am Nan AI running a local PyTorch Transformer, CNN Vision, Face Swap, and Image/Video engine."},
    {"prompt": "what can you do", "response": "I can chat naturally, solve math and study questions, read pictures, generate images and videos with audio, and swap faces locally."},
    {"prompt": "thank you", "response": "You're very welcome! Let me know whenever you want to explore or build something else."},
    {"prompt": "bye", "response": "Take care! Catch you later whenever you want to chat or create something."},
    {"prompt": "tell me a joke", "response": "Why do neural networks never get lost? Because they always follow the gradient—even if it takes a few epochs!"},
    {"prompt": "motivate me", "response": "Take one focused step right now, stay consistent, and every small improvement compounds."},
]


def load_conversational_pairs() -> list:
    llm_js = os.path.join(os.path.dirname(os.path.dirname(__file__)), "llm.js")
    pairs = []
    if os.path.exists(llm_js):
        with open(llm_js, "r", encoding="utf-8") as f:
            text = f.read()
        for m in re.finditer(r"\{\s*prompt:\s*'((?:\\'|[^'])*)'\s*,\s*response:\s*'((?:\\'|[^'])*)'\s*\}", text):
            p = m.group(1).replace("\\'", "'")
            r = m.group(2).replace("\\'", "'")
            # Focus PyTorch on helpful conversational replies, not stories
            if p.lower().startswith("story"):
                continue
            pairs.append({"prompt": p, "response": r})
    if pairs:
        return list(DEFAULT_SAMPLES) + pairs
    return list(DEFAULT_SAMPLES)


class PyTorchBackendState:
    def __init__(self):
        loaded = PyTorchTransformerLLM.load_checkpoint(LLM_CKPT)
        if loaded is not None and len(loaded.prompt_responses) >= 100:
            self.llm = loaded
        else:
            self.llm = PyTorchTransformerLLM()
            samples = load_conversational_pairs()
            self.llm.train_samples(samples, epochs=12, lr=4e-3)
            self.llm.save_checkpoint(LLM_CKPT)
        self.vision = VisionCNN()
        self.schema = PyTorchNeuralSchema()
        loaded_img = PyTorchImageGenerator.load_checkpoint(IMG_CKPT)
        if loaded_img is not None:
            self.image_gen = loaded_img
        else:
            self.image_gen = PyTorchImageGenerator(epochs=24)
            self.image_gen.save_checkpoint(IMG_CKPT)
        self.face_swapper = PyTorchFaceSwapper()
        self._mirage = None

    def get_mirage(self):
        if self._mirage is None:
            import cactus  # type: ignore
            self._mirage = cactus.Mirage()
        return self._mirage


STATE = PyTorchBackendState()


class NanPyTorchHandler(BaseHTTPRequestHandler):
    def _send_json(self, code: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-API-Key")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _verify_api_key(self) -> bool:
        expected = load_or_create_api_key()
        auth = str(self.headers.get("Authorization") or "").strip()
        if auth.lower().startswith("bearer "):
            token = auth[7:].strip()
            if secrets.compare_digest(token, expected):
                return True
        x_key = str(self.headers.get("X-API-Key") or "").strip()
        if x_key and secrets.compare_digest(x_key, expected):
            return True
        return False

    def _start_sse_stream(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True

    def do_OPTIONS(self) -> None:
        self._send_json(200, {"ok": True})

    def do_GET(self) -> None:
        if self.path.split("?", 1)[0] == "/health":
            from urllib.parse import parse_qs, urlparse
            qs = parse_qs(urlparse(self.path).query)
            req_model = str((qs.get("model") or [""])[0]).strip()
            active_ollama_model = (
                req_model if req_model and req_model != "pytorch-local" else DEFAULT_OLLAMA_MODEL
            )
            llm_params = STATE.llm.count_parameters()
            vision_params = sum(p.numel() for p in STATE.vision.parameters())
            schema_params = sum(p.numel() for p in STATE.schema.parameters())
            img_params = sum(p.numel() for p in STATE.image_gen.encoder.parameters())
            schema_state = STATE.schema.run_cycle({"sensory_text": 0.5})
            self._send_json(
                200,
                {
                    "status": "ok",
                    "backend": "pytorch",
                    "torchVersion": torch.__version__,
                    "device": str(STATE.llm.device),
                    "cudaAvailable": torch.cuda.is_available(),
                    "totalParameters": llm_params + vision_params + schema_params + img_params,
                    "llmParameters": llm_params,
                    "llmConfig": {
                        "layers": STATE.llm.n_layers,
                        "dModel": STATE.llm.d_model,
                        "nHeads": STATE.llm.n_heads,
                        "nKvHeads": STATE.llm.n_kv_heads,
                        "dFF": STATE.llm.d_ff,
                        "maxSeqLen": STATE.llm.max_seq_len,
                        "pairsIndexed": len(STATE.llm.prompt_responses),
                    },
                    "llmLoss": STATE.llm.last_loss,
                    "llmSteps": STATE.llm.train_steps,
                    "vocabSize": len(STATE.llm.vocab),
                    "visionParameters": vision_params,
                    "visionClasses": len(STATE.vision.labels),
                    "visionSamples": len(STATE.vision.samples),
                    "schemaParameters": schema_params,
                    "schemaGain": schema_state["gain"],
                    "schemaNodes": schema_state["totalNodes"],
                    "schemaCycle": schema_state["cycle"],
                    "schemaSpotlight": schema_state["spotlightSchema"],
                    "imageGenParameters": img_params,
                    "imageGenEpochs": STATE.image_gen.train_epochs,
                    "imageGenLoss": STATE.image_gen.last_loss,
                    "imageGenConcepts": len(STATE.image_gen.custom_concepts) + 16,
                    "imageGenTokens": len(STATE.image_gen.encoder.vocab),
                    "diffusers": STATE.image_gen.diffusers.get_status(),
                    "diffusersInstalled": STATE.image_gen.diffusers.is_installed(),
                    "diffusersLoaded": STATE.image_gen.diffusers.pipe is not None,
                    "diffusersLoading": STATE.image_gen.diffusers.loading,
                    "diffusersModel": STATE.image_gen.diffusers.model_id,
                    "diffusersError": STATE.image_gen.diffusers.error,
                    "imageRestrictNsfw": STATE.image_gen.restrict_nsfw,
                    "ollamaModels": get_ollama_models(),
                    "ollamaInfo": get_ollama_model_info(active_ollama_model),
                    "checkpointPath": LLM_CKPT,
                },
            )
            return
        if self.path == "/api/ollama/models":
            models = get_ollama_models()
            self._send_json(200, {"models": models, "defaultModel": DEFAULT_OLLAMA_MODEL})
            return
        if self.path == "/api/dev/key":
            self._send_json(200, {"apiKey": load_or_create_api_key()})
            return
        if self.path == "/v1/models":
            if not self._verify_api_key():
                self._send_json(401, {"error": {"message": "Invalid or missing API key", "type": "invalid_request_error"}})
                return
            model_ids = ["nan2-2b-local", "nan-1.7-local", "nan-0.6-local", "pytorch-local"]
            for m in get_ollama_models():
                if m not in model_ids:
                    model_ids.append(m)
            self._send_json(
                200,
                {
                    "object": "list",
                    "data": [
                        {"id": mid, "object": "model", "created": 1700000000, "owned_by": "nan-ai"}
                        for mid in model_ids
                    ],
                },
            )
            return
        if self.path == "/api/system/usage":
            self._send_json(200, get_system_usage())
            return
        if self.path == "/api/image/status":
            self._send_json(200, STATE.image_gen.diffusers.get_gen_status())
            return
        if self.path == "/api/image/faceswap/status":
            self._send_json(200, STATE.face_swapper.get_status())
            return
        if self.path.startswith("/api/video/faceswap/file/"):
            fname = os.path.basename(self.path.split("?", 1)[0])
            fpath = os.path.join(OUTPUTS_DIR, fname)
            if not fname.endswith(".mp4") or not os.path.isfile(fpath):
                self._send_json(404, {"error": "Video file not found"})
                return
            with open(fpath, "rb") as vf:
                vbytes = vf.read()
            self.send_response(200)
            self.send_header("Content-Type", "video/mp4")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", str(len(vbytes)))
            self.end_headers()
            self.wfile.write(vbytes)
            return
        clean_path = self.path.split("?", 1)[0]
        if clean_path in ("/", "/index.html", "/styles.css", "/app.js"):
            fname = "index.html" if clean_path == "/" else clean_path.lstrip("/")
            base_dir = os.path.dirname(os.path.abspath(__file__))
            for cand_dir in (
                os.path.join(base_dir, "mobile-ai"),
                os.path.join(os.path.dirname(os.path.dirname(base_dir)), "mobile-ai"),
            ):
                fpath = os.path.join(cand_dir, fname)
                if os.path.isfile(fpath):
                    ctype = (
                        "text/html; charset=utf-8"
                        if fname.endswith(".html")
                        else "text/css; charset=utf-8"
                        if fname.endswith(".css")
                        else "application/javascript; charset=utf-8"
                    )
                    with open(fpath, "rb") as sf:
                        sbytes = sf.read()
                    self.send_response(200)
                    self.send_header("Content-Type", ctype)
                    self.send_header("Access-Control-Allow-Origin", "*")
                    self.send_header("Content-Length", str(len(sbytes)))
                    self.end_headers()
                    self.wfile.write(sbytes)
                    return
        self._send_json(404, {"error": "Not found"})

    def _start_ndjson_stream(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True

    def _write_ndjson_event(self, payload: dict) -> None:
        line = (json.dumps(payload, ensure_ascii=False) + "\n").encode("utf-8")
        self.wfile.write(line)
        self.wfile.flush()

    def _run_mirage_describe(self, img_url: str, local_ocr: str = "") -> tuple:
        import base64
        import io
        from PIL import Image
        b64 = img_url.split(",", 1)[1] if "," in img_url else img_url
        pil_img = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
        mirage = STATE.get_mirage()
        desc = mirage.describe(pil_img)
        extracted_texts = []
        compact_objs = []
        if isinstance(desc, dict):
            for t in desc.get("text") or []:
                if isinstance(t, dict) and t.get("string"):
                    extracted_texts.append(str(t["string"]))
                elif isinstance(t, str) and t.strip():
                    extracted_texts.append(t.strip())
            for o in desc.get("objects") or []:
                if isinstance(o, dict):
                    compact_objs.append({k: v for k, v in o.items() if k not in ("mask", "bbox")})
        compact_desc = {
            "scene": desc.get("scene") if isinstance(desc, dict) else None,
            "extracted_text": extracted_texts,
            "objects": compact_objs[:15],
            "relations": desc.get("relations") if isinstance(desc, dict) else [],
            "events": desc.get("events") if isinstance(desc, dict) else [],
        }
        if local_ocr:
            compact_desc["browser_ocr"] = local_ocr

        parts = []
        if extracted_texts:
            parts.append("**Detected text:**\n" + "\n".join(extracted_texts))
        if compact_objs:
            names = [str(o.get("name") or o) for o in compact_objs[:12]]
            parts.append(f"**Objects:** {', '.join(names)}")
        if isinstance(desc, dict) and desc.get("scene"):
            parts.append(f"**Scene:** {json.dumps(desc['scene'], ensure_ascii=False)}")
        fallback_text = "\n\n".join(parts) if parts else json.dumps(compact_desc, indent=2, ensure_ascii=False)
        return compact_desc, fallback_text

    def do_POST(self) -> None:
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Invalid JSON"})
            return

        if self.path == "/api/llm/train":
            samples = data.get("samples") or DEFAULT_SAMPLES
            epochs = int(data.get("epochs", 10))
            lr = float(data.get("lr", 0.003))
            res = STATE.llm.train_samples(samples, epochs=epochs, lr=lr)
            STATE.llm.save_checkpoint(LLM_CKPT)
            self._send_json(200, res)
            return

        if self.path == "/api/llm/generate":
            prompt = str(data.get("prompt", ""))
            max_new = int(data.get("maxNewTokens", 24))
            temp = float(data.get("temperature", 0.7))
            model = str(data.get("model", "")).strip() or DEFAULT_OLLAMA_MODEL
            if model != "pytorch-local":
                try:
                    ol_reply = ollama_generate(prompt, model=model, temperature=temp)
                    if ol_reply:
                        self._send_json(200, {"reply": ol_reply, "backend": model, "model": model})
                        return
                    self._send_json(502, {"error": f"{model} returned an empty response.", "model": model})
                    return
                except Exception as exc:
                    self._send_json(502, {"error": f"{model} error: {exc}", "model": model})
                    return
            reply = STATE.llm.generate(prompt, max_new_tokens=max_new, temperature=temp)
            self._send_json(200, {"reply": reply, "backend": "pytorch", "model": "pytorch-local"})
            return

        if self.path == "/api/llm/generate/stream":
            prompt = str(data.get("prompt", ""))
            max_new = int(data.get("maxNewTokens", 24))
            temp = float(data.get("temperature", 0.7))
            model = str(data.get("model", "")).strip() or DEFAULT_OLLAMA_MODEL
            self._start_ndjson_stream()
            try:
                if model != "pytorch-local":
                    chunks = []
                    for tok in ollama_generate_stream(prompt, model=model, temperature=temp):
                        chunks.append(tok)
                        self._write_ndjson_event({"token": tok})
                    full_reply = "".join(chunks).strip()
                    if not full_reply:
                        self._write_ndjson_event({"error": f"{model} returned an empty response.", "model": model})
                    else:
                        self._write_ndjson_event({"done": True, "reply": full_reply, "backend": model, "model": model})
                else:
                    reply = STATE.llm.generate(prompt, max_new_tokens=max_new, temperature=temp)
                    self._write_ndjson_event({"token": reply})
                    self._write_ndjson_event({"done": True, "reply": reply, "backend": "pytorch", "model": "pytorch-local"})
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass
            except Exception as exc:
                try:
                    self._write_ndjson_event({"error": f"{model} error: {exc}", "model": model})
                except Exception:
                    pass
            return

        if self.path == "/api/vision/teach":
            res = STATE.vision.teach(data.get("label", ""), data.get("pixels", []), size=int(data.get("size", 16)))
            self._send_json(200, res)
            return

        if self.path == "/api/vision/predict":
            res = STATE.vision.predict(data.get("pixels", []), size=int(data.get("size", 16)))
            self._send_json(200, res)
            return

        if self.path == "/api/vision/mirage":
            img_url = str(data.get("imageDataUrl", "")).strip()
            question = str(data.get("prompt", "")).strip()
            local_ocr = str(data.get("ocrText", "")).strip()
            model = str(data.get("model", "")).strip() or DEFAULT_OLLAMA_MODEL
            if not img_url:
                self._send_json(400, {"error": "imageDataUrl is required"})
                return
            try:
                compact_desc, fallback_text = self._run_mirage_describe(img_url, local_ocr)
                reply_text = ""
                if question and model != "pytorch-local":
                    try:
                        vqa_prompt = (
                            f"Image analysis:\n{json.dumps(compact_desc, ensure_ascii=False)[:4000]}\n\n"
                            f"User request: {question}\n"
                            "Answer the user's request clearly and thoroughly using the extracted text and visual details above."
                        )
                        reply_text = ollama_generate(vqa_prompt, model=model, temperature=0.4)
                    except Exception:
                        reply_text = ""
                if not reply_text:
                    reply_text = fallback_text
                self._send_json(200, {"reply": reply_text, "mirage": compact_desc, "backend": "cactus-mirage"})
            except Exception as exc:
                self._send_json(400, {"error": str(exc)})
            return

        if self.path == "/api/vision/mirage/stream":
            img_url = str(data.get("imageDataUrl", "")).strip()
            question = str(data.get("prompt", "")).strip()
            local_ocr = str(data.get("ocrText", "")).strip()
            model = str(data.get("model", "")).strip() or DEFAULT_OLLAMA_MODEL
            if not img_url:
                self._send_json(400, {"error": "imageDataUrl is required"})
                return
            self._start_ndjson_stream()
            try:
                compact_desc, fallback_text = self._run_mirage_describe(img_url, local_ocr)
                reply_text = ""
                if question and model != "pytorch-local":
                    try:
                        vqa_prompt = (
                            f"Image analysis:\n{json.dumps(compact_desc, ensure_ascii=False)[:4000]}\n\n"
                            f"User request: {question}\n"
                            "Answer the user's request clearly and thoroughly using the extracted text and visual details above."
                        )
                        chunks = []
                        for tok in ollama_generate_stream(vqa_prompt, model=model, temperature=0.4):
                            chunks.append(tok)
                            self._write_ndjson_event({"token": tok})
                        reply_text = "".join(chunks).strip()
                    except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                        return
                    except Exception:
                        reply_text = ""
                if not reply_text:
                    reply_text = fallback_text
                    self._write_ndjson_event({"token": reply_text})
                self._write_ndjson_event({"done": True, "reply": reply_text, "mirage": compact_desc, "backend": "cactus-mirage"})
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass
            except Exception as exc:
                try:
                    self._write_ndjson_event({"error": str(exc)})
                except Exception:
                    pass
            return

        if self.path == "/api/schema/cycle":
            res = STATE.schema.run_cycle(data.get("sensory", {}))
            self._send_json(200, res)
            return

        if self.path == "/api/schema/reward":
            res = STATE.schema.apply_reward(float(data.get("delta", 1.0)), data.get("schemaIdx"))
            self._send_json(200, res)
            return

        if self.path == "/api/image/generate":
            prompt = str(data.get("prompt", ""))
            w = int(data.get("width", 512))
            h = int(data.get("height", 512))
            mode = str(data.get("mode", "auto"))
            restrict_nsfw = data.get("restrictNsfw")
            try:
                res = STATE.image_gen.generate(
                    prompt,
                    width=w,
                    height=h,
                    mode=mode,
                    restrict_nsfw=bool(restrict_nsfw) if restrict_nsfw is not None else None,
                )
                self._send_json(200, res)
            except InterruptedError:
                self._send_json(200, {"cancelled": True})
            except ValueError as exc:
                self._send_json(400, {"error": str(exc), "blocked": True})
            return

        if self.path == "/api/image/cancel":
            res = STATE.image_gen.diffusers.cancel_generation()
            self._send_json(200, res)
            return

        if self.path == "/api/image/restriction":
            restrict = bool(data.get("restrictNsfw", True))
            STATE.image_gen.restrict_nsfw = restrict
            STATE.image_gen.diffusers.restrict_nsfw = restrict
            self._send_json(200, {"restrictNsfw": restrict})
            return

        if self.path == "/api/dev/key/regenerate":
            self._send_json(200, {"apiKey": regenerate_api_key()})
            return

        if self.path == "/v1/chat/completions":
            if not self._verify_api_key():
                self._send_json(401, {"error": {"message": "Invalid or missing API key", "type": "invalid_request_error"}})
                return
            req_model = str(data.get("model") or "nan2-2b-local").strip()
            resolved_model = resolve_public_model_name(req_model)
            temp = float(data.get("temperature", 0.7))
            max_tokens = int(data.get("max_tokens", -1) or -1)
            stream = bool(data.get("stream", False))
            messages = data.get("messages") or []
            prompt, _sys_override = format_openai_messages(messages)
            if not prompt:
                prompt = str(data.get("prompt", "")).strip()
            if not prompt:
                self._send_json(400, {"error": {"message": "messages or prompt is required", "type": "invalid_request_error"}})
                return

            comp_id = f"chatcmpl-nan-{secrets.token_hex(8)}"
            created_ts = int(time.time())
            if stream:
                self._start_sse_stream()
                try:
                    if resolved_model == "pytorch-local":
                        reply = STATE.llm.generate(prompt, max_new_tokens=max(16, max_tokens if max_tokens > 0 else 48), temperature=temp)
                        chunk = {
                            "id": comp_id,
                            "object": "chat.completion.chunk",
                            "created": created_ts,
                            "model": req_model,
                            "choices": [{"index": 0, "delta": {"role": "assistant", "content": reply}, "finish_reason": None}],
                        }
                        self.wfile.write(f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n".encode("utf-8"))
                    else:
                        first = True
                        for tok in ollama_generate_stream(prompt, model=resolved_model, temperature=temp, num_predict=max_tokens):
                            delta = {"role": "assistant", "content": tok} if first else {"content": tok}
                            first = False
                            chunk = {
                                "id": comp_id,
                                "object": "chat.completion.chunk",
                                "created": created_ts,
                                "model": req_model,
                                "choices": [{"index": 0, "delta": delta, "finish_reason": None}],
                            }
                            self.wfile.write(f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n".encode("utf-8"))
                            self.wfile.flush()
                    end_chunk = {
                        "id": comp_id,
                        "object": "chat.completion.chunk",
                        "created": created_ts,
                        "model": req_model,
                        "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}],
                    }
                    self.wfile.write(f"data: {json.dumps(end_chunk, ensure_ascii=False)}\n\ndata: [DONE]\n\n".encode("utf-8"))
                    self.wfile.flush()
                except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                    pass
                except Exception as exc:
                    try:
                        err_chunk = {"error": {"message": str(exc), "type": "server_error"}}
                        self.wfile.write(f"data: {json.dumps(err_chunk, ensure_ascii=False)}\n\n".encode("utf-8"))
                        self.wfile.flush()
                    except Exception:
                        pass
                return

            try:
                if resolved_model == "pytorch-local":
                    reply = STATE.llm.generate(prompt, max_new_tokens=max(16, max_tokens if max_tokens > 0 else 48), temperature=temp)
                else:
                    reply = ollama_generate(prompt, model=resolved_model, temperature=temp, num_predict=max_tokens)
                self._send_json(
                    200,
                    {
                        "id": comp_id,
                        "object": "chat.completion",
                        "created": created_ts,
                        "model": req_model,
                        "choices": [
                            {"index": 0, "message": {"role": "assistant", "content": reply}, "finish_reason": "stop"}
                        ],
                    },
                )
            except Exception as exc:
                self._send_json(502, {"error": {"message": str(exc), "type": "server_error"}})
            return

        if self.path == "/v1/images/generations":
            if not self._verify_api_key():
                self._send_json(401, {"error": {"message": "Invalid or missing API key", "type": "invalid_request_error"}})
                return
            prompt = str(data.get("prompt", "")).strip()
            if not prompt:
                self._send_json(400, {"error": {"message": "prompt is required", "type": "invalid_request_error"}})
                return
            size_str = str(data.get("size") or "512x512").lower()
            w, h = 512, 512
            if "x" in size_str:
                try:
                    parts = size_str.split("x", 1)
                    w, h = max(64, int(parts[0])), max(64, int(parts[1]))
                except Exception:
                    w, h = 512, 512
            try:
                res = STATE.image_gen.generate(prompt, width=w, height=h, mode="auto")
                data_url = str(res.get("dataUrl") or "")
                b64 = data_url.split(",", 1)[1] if "," in data_url else data_url
                self._send_json(200, {"created": int(time.time()), "data": [{"b64_json": b64}]})
            except ValueError as exc:
                self._send_json(400, {"error": {"message": str(exc), "type": "invalid_request_error"}})
            except Exception as exc:
                self._send_json(500, {"error": {"message": str(exc), "type": "server_error"}})
            return

        if self.path == "/api/image/diffusers/load":
            model_id = data.get("modelId")
            res = STATE.image_gen.diffusers.load_async(model_id=model_id)
            self._send_json(200, res)
            return

        if self.path == "/api/image/faceswap":
            src_url = str(data.get("sourceImageDataUrl", ""))
            tgt_url = str(data.get("targetImageDataUrl", ""))
            try:
                res = STATE.face_swapper.swap_face(src_url, tgt_url)
                self._send_json(200, res)
            except Exception as exc:
                self._send_json(400, {"error": str(exc)})
            return

        if self.path == "/api/video/faceswap":
            src_url = str(data.get("sourceImageDataUrl", ""))
            tgt_url = str(data.get("targetVideoDataUrl", ""))
            max_frames = int(data.get("maxFrames", 0))
            max_seconds = float(data.get("maxSeconds", 0))
            fast_mode = bool(data.get("fastMode", True))
            restore_face = bool(data.get("restoreFace", False))
            if bool(data.get("async", False)):
                res = STATE.face_swapper.start_video_job(
                    src_url,
                    tgt_url,
                    max_frames=max_frames,
                    max_seconds=max_seconds,
                    fast_mode=fast_mode,
                    restore_face=restore_face,
                )
                self._send_json(202, res)
                return
            try:
                res = STATE.face_swapper.swap_face_video(
                    src_url,
                    tgt_url,
                    max_frames=max_frames,
                    max_seconds=max_seconds,
                    fast_mode=fast_mode,
                    restore_face=restore_face,
                )
                self._send_json(200, res)
            except Exception as exc:
                self._send_json(400, {"error": str(exc)})
            return

        if self.path == "/api/image/enhance":
            img_url = str(data.get("imageDataUrl", ""))
            if not img_url:
                self._send_json(400, {"error": "imageDataUrl is required"})
                return
            try:
                import base64
                import io
                from PIL import Image
                from image_gen_pytorch import _apply_nan_ai_watermark

                b64 = img_url.split(",", 1)[1] if "," in img_url else img_url
                pil_in = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
                enh = get_shared_enhancer()
                pil_out = enh.enhance_pil_image(pil_in, restore_faces=True, upscale_2x=True)
                pil_out = _apply_nan_ai_watermark(pil_out)
                buf = io.BytesIO()
                pil_out.save(buf, format="PNG")
                self._send_json(
                    200,
                    {
                        "width": pil_out.width,
                        "height": pil_out.height,
                        "backend": "gfpgan1.4+realesrgan_x2",
                        "dataUrl": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii"),
                    },
                )
            except Exception as exc:
                self._send_json(400, {"error": str(exc)})
            return

        if self.path == "/api/image/watermark":
            img_url = str(data.get("imageDataUrl", ""))
            tag_text = str(data.get("text", "Nan AI")).strip() or "Nan AI"
            try:
                res = watermark_image_data_url(img_url, text=tag_text)
                self._send_json(200, res)
            except Exception as exc:
                self._send_json(400, {"error": str(exc)})
            return

        if self.path == "/api/video/watermark":
            vid_url = str(data.get("videoDataUrl", ""))
            tag_text = str(data.get("text", "Nan AI")).strip() or "Nan AI"
            try:
                res = watermark_video_data_url(vid_url, OUTPUTS_DIR, text=tag_text)
                self._send_json(200, res)
            except Exception as exc:
                self._send_json(400, {"error": str(exc)})
            return

        if self.path == "/api/image/teach":
            res = STATE.image_gen.teach_concept(str(data.get("name", "")), str(data.get("description", "")))
            STATE.image_gen.save_checkpoint(IMG_CKPT)
            self._send_json(200, res)
            return

        if self.path == "/api/image/train":
            res = STATE.image_gen.train(int(data.get("epochs", 16)))
            STATE.image_gen.save_checkpoint(IMG_CKPT)
            self._send_json(200, res)
            return

        self._send_json(404, {"error": "Unknown endpoint"})

    def log_message(self, format, *args) -> None:
        return


def main() -> None:
    host = "0.0.0.0"
    port = 8001
    server = ThreadingHTTPServer((host, port), NanPyTorchHandler)
    print(f"Nan AI PyTorch Server running at http://{host}:{port} (torch {torch.__version__}, device={STATE.llm.device})")
    server.serve_forever()


if __name__ == "__main__":
    main()
