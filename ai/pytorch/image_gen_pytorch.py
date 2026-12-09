"""
Nan AI - PyTorch Neural Photorealistic Image Synthesizer
Combines a trainable PromptVisualEncoder (nn.Module) with vectorized PyTorch tensor
rendering (multi-octave FBM noise, Rayleigh sky scattering, volumetric sunbeams,
aurora curtains, lightning bolts, volcano lava glow, city skyline & wet reflections,
architectural & creature silhouettes, 3D-lit planets with Saturn rings, subtle
photographic grain, vignette, and ACES Filmic tone mapping).
Supports HD (1280x720) default and true 4K UHD (3840x2160) output.
Encodes output to PNG using Python's built-in zlib/struct (zero extra dependencies).
"""

import base64
import ctypes
import importlib.util
import io
import math
import os
import re
import struct
import threading
import zlib
from typing import Dict, List, Optional, Tuple

import torch
import torch.nn as nn
import torch.nn.functional as F

SCENE_TYPES = [
    "sunset_ocean",
    "mountain_vista",
    "cosmic_space",
    "solar_system",
    "aurora_forest",
    "cyberpunk_city",
    "desert_dunes",
    "volcano_night",
    "waterfall_canyon",
    "glacier_arctic",
    "cherry_blossom",
    "storm_lightning",
    "castle_night",
    "lighthouse_coast",
    "meadow_rainbow",
    "diagram_clean",
]

# 100+ visual concepts/keywords mapped to scene classes & primary/sky RGB palettes
CONCEPT_SEEDS = [
    (["sunset", "sunrise", "dusk", "dawn", "golden", "ocean", "sea", "beach", "lake", "waves", "coast", "island"], 0, [0.98, 0.48, 0.16], [0.06, 0.14, 0.34]),
    (["mountain", "peak", "valley", "alps", "cliff", "ridge", "summit", "highland", "eagle", "hawk"], 1, [0.38, 0.68, 0.96], [0.12, 0.22, 0.42]),
    (["space", "galaxy", "nebula", "cosmos", "stars", "universe", "milky", "meteor", "night", "moon", "comet", "blackhole", "wolf"], 2, [0.22, 0.78, 0.98], [0.02, 0.03, 0.09]),
    (["solar", "planet", "orbit", "saturn", "eclipse", "rocket", "spaceship", "astronaut"], 3, [0.99, 0.76, 0.22], [0.02, 0.03, 0.09]),
    (["aurora", "northern", "forest", "pine", "trees", "woods", "jungle", "campfire", "ember", "deer"], 4, [0.18, 0.92, 0.62], [0.03, 0.09, 0.18]),
    (["city", "skyline", "cyberpunk", "neon", "street", "bridge", "tower", "skyscraper", "harbor", "metropolis"], 5, [0.16, 0.85, 0.96], [0.05, 0.06, 0.15]),
    (["desert", "dune", "sahara", "pyramid", "sand", "oasis", "sphinx", "camel"], 6, [0.95, 0.66, 0.30], [0.18, 0.32, 0.54]),
    (["volcano", "lava", "fire", "magma", "eruption", "dragon", "phoenix", "inferno"], 7, [0.98, 0.32, 0.10], [0.08, 0.05, 0.11]),
    (["waterfall", "canyon", "river", "stream", "cascade", "gorge", "rapids"], 8, [0.32, 0.78, 0.95], [0.14, 0.26, 0.44]),
    (["glacier", "snow", "ice", "arctic", "frozen", "winter", "blizzard", "tundra", "iceberg"], 9, [0.58, 0.86, 0.99], [0.14, 0.24, 0.40]),
    (["cherry", "blossom", "sakura", "cherry_blossom", "flower", "garden", "spring", "petal", "temple"], 10, [0.98, 0.58, 0.76], [0.22, 0.34, 0.56]),
    (["lightning", "storm", "thunder", "rain", "tempest", "hurricane", "tornado", "fog", "mist"], 11, [0.46, 0.78, 1.00], [0.05, 0.07, 0.14]),
    (["castle", "fortress", "citadel", "palace", "cathedral", "ruins", "medieval", "kingdom"], 12, [0.94, 0.68, 0.34], [0.06, 0.09, 0.20]),
    (["lighthouse", "beacon", "sailboat", "ship", "boat", "maritime", "sea_cliff", "whale"], 13, [0.98, 0.84, 0.46], [0.06, 0.13, 0.26]),
    (["meadow", "rainbow", "field", "grass", "sunshine", "hills", "countryside", "horse", "lion", "autumn"], 14, [0.42, 0.88, 0.52], [0.18, 0.42, 0.74]),
    (["diagram", "chart", "blueprint", "schematic", "clean", "minimal", "grid"], 15, [0.28, 0.76, 0.98], [0.08, 0.12, 0.22]),
    (["animated", "animation", "gif", "moving", "motion", "looping", "live", "cinemagraph"], 2, [0.22, 0.86, 0.98], [0.03, 0.06, 0.16]),
]


def _draw_nan_ai_badge_overlay(w: int, h: int, text: str = "Nan AI"):
    """Build a transparent RGBA overlay with the 'Nan AI' badge in the bottom-right corner."""
    from PIL import Image, ImageDraw, ImageFont

    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    font_size = max(13, int(round(min(w, h) * 0.032)))
    font = None
    for font_name in ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"):
        try:
            font = ImageFont.truetype(font_name, font_size)
            break
        except Exception:
            continue
    if font is None:
        font = ImageFont.load_default()

    bbox = draw.textbbox((0, 0), text, font=font)
    tw = max(1, bbox[2] - bbox[0])
    th = max(1, bbox[3] - bbox[1])
    pad_x = max(8, int(font_size * 0.55))
    pad_y = max(5, int(font_size * 0.35))
    margin = max(10, int(min(w, h) * 0.025))

    box_w = tw + pad_x * 2
    box_h = th + pad_y * 2
    x1 = max(margin, w - margin)
    y1 = max(margin, h - margin)
    x0 = max(0, x1 - box_w)
    y0 = max(0, y1 - box_h)

    radius = max(4, int(box_h * 0.35))
    draw.rounded_rectangle(
        [x0, y0, x1, y1],
        radius=radius,
        fill=(7, 11, 20, 165),
        outline=(34, 211, 238, 160),
        width=max(1, font_size // 12),
    )
    tx = x0 + pad_x - bbox[0]
    ty = y0 + pad_y - bbox[1]
    draw.text((tx, ty), text, font=font, fill=(224, 247, 250, 235))
    return overlay


def _apply_nan_ai_watermark(pil_img, text: str = "Nan AI"):
    """Overlay a sleek, semi-transparent 'Nan AI' watermark badge in the bottom-right corner."""
    from PIL import Image

    base = pil_img.convert("RGBA")
    w, h = base.size
    overlay = _draw_nan_ai_badge_overlay(w, h, text=text)
    return Image.alpha_composite(base, overlay).convert("RGB")


def watermark_image_data_url(image_data_url: str, text: str = "Nan AI") -> Dict[str, object]:
    """Stamp the 'Nan AI' tag onto any uploaded image DataURL."""
    from PIL import Image

    b64 = image_data_url.split(",", 1)[1] if "," in image_data_url else image_data_url
    pil_img = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
    tagged = _apply_nan_ai_watermark(pil_img, text=text)
    buf = io.BytesIO()
    tagged.save(buf, format="PNG")
    return {
        "width": tagged.width,
        "height": tagged.height,
        "dataUrl": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii"),
    }


def watermark_video_data_url(video_data_url: str, outputs_dir: str, text: str = "Nan AI") -> Dict[str, object]:
    """Stamp the 'Nan AI' tag onto any uploaded video using ffmpeg overlay, keeping original audio."""
    import subprocess
    import tempfile
    import uuid
    import cv2
    import imageio_ffmpeg

    b64 = video_data_url.split(",", 1)[1] if "," in video_data_url else video_data_url
    vid_bytes = base64.b64decode(b64)
    os.makedirs(outputs_dir, exist_ok=True)
    out_filename = f"tagged_{uuid.uuid4().hex[:12]}.mp4"
    out_path = os.path.join(outputs_dir, out_filename)

    with tempfile.TemporaryDirectory() as tmp:
        in_path = os.path.join(tmp, "input.mp4")
        badge_path = os.path.join(tmp, "badge.png")
        with open(in_path, "wb") as f:
            f.write(vid_bytes)

        cap = cv2.VideoCapture(in_path)
        w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 720)
        h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 720)
        cap.release()
        ew, eh = max(2, (w // 2) * 2), max(2, (h // 2) * 2)

        overlay = _draw_nan_ai_badge_overlay(ew, eh, text=text)
        overlay.save(badge_path, format="PNG")

        ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
        cmd = [
            ffmpeg_exe,
            "-y",
            "-i", in_path,
            "-i", badge_path,
            "-filter_complex", f"[0:v]scale={ew}:{eh}[v0];[v0][1:v]overlay=0:0[outv]",
            "-map", "[outv]",
            "-map", "0:a?",
            "-c:v", "libx264",
            "-pix_fmt", "yuv420p",
            "-preset", "ultrafast",
            "-c:a", "copy",
            "-movflags", "+faststart",
            out_path,
        ]
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        _, err = proc.communicate()
        if proc.returncode != 0 or not os.path.exists(out_path):
            raise RuntimeError(f"ffmpeg watermark failed: {err.decode('utf-8', errors='ignore')[-300:]}")

    return {
        "width": ew,
        "height": eh,
        "videoPath": f"/api/video/faceswap/file/{out_filename}",
    }


def _encode_png(rgb_uint8: torch.Tensor, watermark: bool = False) -> bytes:
    """Encode (H, W, 3) uint8 CPU tensor to valid PNG bytes using zlib."""
    if watermark:
        from PIL import Image

        arr = rgb_uint8.contiguous().cpu()
        h, w, _ = arr.shape
        raw_bytes = bytes(arr.reshape(-1).tolist())
        pil_img = _apply_nan_ai_watermark(Image.frombytes("RGB", (w, h), raw_bytes))
        buf = io.BytesIO()
        pil_img.save(buf, format="PNG")
        return buf.getvalue()

    arr = rgb_uint8.contiguous().cpu()
    h, w, _ = arr.shape
    row_bytes = w * 3
    padded = torch.empty((h, row_bytes + 1), dtype=torch.uint8)
    padded[:, 0] = 0
    padded[:, 1:] = arr.reshape(h, row_bytes)
    raw_bytes = ctypes.string_at(padded.data_ptr(), padded.numel())
    compressed = zlib.compress(raw_bytes, level=4)

    def chunk(tag: bytes, payload: bytes) -> bytes:
        return struct.pack(">I", len(payload)) + tag + payload + struct.pack(">I", zlib.crc32(tag + payload) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", compressed) + chunk(b"IEND", b"")


def _aces_filmic(x: torch.Tensor) -> torch.Tensor:
    a, b, c, d, e = 2.51, 0.03, 2.43, 0.59, 0.14
    return torch.clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0)


def _tensor_fbm(grid_x: torch.Tensor, grid_y: torch.Tensor, seed: float = 1.0, octaves: int = 5) -> torch.Tensor:
    """Fast vectorized 2D multi-octave procedural noise on PyTorch tensors."""
    val = torch.zeros_like(grid_x)
    amp = 0.5
    freq = 3.2
    for o in range(octaves):
        phase = seed * (o + 1.37)
        n = (
            torch.sin(grid_x * freq + phase) * torch.cos(grid_y * (freq * 1.13) - phase * 0.7)
            + 0.5 * torch.sin((grid_x + grid_y) * (freq * 1.41) + phase * 1.3)
        )
        val = val + amp * (n * 0.5 + 0.5)
        freq *= 2.05
        amp *= 0.5
    return torch.clamp(val, 0.0, 1.0)


class PromptVisualEncoder(nn.Module):
    """Learns prompt token -> scene class + primary/sky RGB palette."""

    def __init__(self, vocab_size: int = 2048, embed_dim: int = 64):
        super().__init__()
        self.vocab: List[str] = ["<unk>"]
        self.tok_to_id: Dict[str, int] = {"<unk>": 0}
        self.max_vocab = vocab_size
        self.embed = nn.Embedding(vocab_size, embed_dim)
        self.fc1 = nn.Linear(embed_dim, 96)
        self.scene_head = nn.Linear(96, len(SCENE_TYPES))
        self.accent_head = nn.Linear(96, 3)
        self.sky_head = nn.Linear(96, 3)
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.to(self.device)

    def _tokenize(self, text: str) -> List[int]:
        toks = re.findall(r"[a-z0-9_]+", str(text or "").lower())
        ids = []
        for t in toks:
            if t not in self.tok_to_id and len(self.vocab) < self.max_vocab:
                self.tok_to_id[t] = len(self.vocab)
                self.vocab.append(t)
            ids.append(self.tok_to_id.get(t, 0))
        return ids or [0]

    def forward(self, token_ids: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
        pooled = self.embed(token_ids).mean(dim=1)
        h = F.silu(self.fc1(pooled))
        return self.scene_head(h), torch.sigmoid(self.accent_head(h)), torch.sigmoid(self.sky_head(h))


class PyTorchImageGenerator:
    def __init__(self, epochs: int = 30):
        self.encoder = PromptVisualEncoder()
        self.custom_concepts: List[Tuple[List[str], int, List[float], List[float]]] = []
        self.train_epochs = 0
        self.last_loss: Optional[float] = None
        self._grid_cache: Dict[Tuple[int, int, str], Tuple[torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor]] = {}
        self.restrict_nsfw: bool = True
        self.diffusers = DiffusersEngine()
        if epochs > 0:
            self.train(epochs)

    def _get_grids(self, height: int, width: int, dev: torch.device) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor, torch.Tensor]:
        key = (height, width, str(dev))
        cached = self._grid_cache.get(key)
        if cached is None:
            ys = torch.linspace(0.0, 1.0, height, device=dev)
            xs = torch.linspace(0.0, 1.0, width, device=dev)
            gy, gx = torch.meshgrid(ys, xs, indexing="ij")
            cached = (gy, gx, ys, xs)
            if len(self._grid_cache) < 16:
                self._grid_cache[key] = cached
        return cached

    def teach_concept(self, name: str, description: str = "") -> Dict[str, object]:
        words = re.findall(r"[a-z0-9_]+", f"{name} {description}".lower())
        scene_idx = 0
        accent = [0.22, 0.82, 0.96]
        sky = [0.04, 0.08, 0.18]
        for kws, s_idx, acc, sk in CONCEPT_SEEDS:
            if any(w in kws for w in words):
                scene_idx, accent, sky = s_idx, acc, sk
                break
        if any(w in words for w in ("red", "fire", "crimson", "lava")):
            accent = [0.96, 0.28, 0.18]
        elif any(w in words for w in ("green", "emerald", "aurora", "forest")):
            accent = [0.18, 0.92, 0.56]
        elif any(w in words for w in ("gold", "yellow", "sun", "amber")):
            accent = [0.98, 0.78, 0.24]
        elif any(w in words for w in ("purple", "violet", "neon")):
            accent = [0.68, 0.36, 0.98]
        elif any(w in words for w in ("pink", "rose", "sakura", "blossom")):
            accent = [0.98, 0.56, 0.76]

        self.custom_concepts.append((list(dict.fromkeys(words[:12])), scene_idx, accent, sky))
        stats = self.train(epochs=16)
        return {"concept": name, "scene": SCENE_TYPES[scene_idx], **stats}

    def train(self, epochs: int = 16) -> Dict[str, object]:
        dataset = list(CONCEPT_SEEDS) + self.custom_concepts
        opt = torch.optim.AdamW(self.encoder.parameters(), lr=8e-3, weight_decay=1e-4)
        self.encoder.train()
        loss_val = 0.0

        for _ in range(max(1, int(epochs))):
            total_loss = 0.0
            for kws, s_idx, acc, sky in dataset:
                ids = torch.tensor([self.encoder._tokenize(" ".join(kws))], dtype=torch.long, device=self.encoder.device)
                opt.zero_grad()
                s_logits, p_acc, p_sky = self.encoder(ids)
                target_s = torch.tensor([s_idx], dtype=torch.long, device=self.encoder.device)
                target_acc = torch.tensor([acc], dtype=torch.float32, device=self.encoder.device)
                target_sky = torch.tensor([sky], dtype=torch.float32, device=self.encoder.device)
                loss = (
                    F.cross_entropy(s_logits, target_s)
                    + 2.0 * F.mse_loss(p_acc, target_acc)
                    + 2.0 * F.mse_loss(p_sky, target_sky)
                )
                loss.backward()
                opt.step()
                total_loss += float(loss.item())
            self.train_epochs += 1
            loss_val = round(total_loss / max(1, len(dataset)), 4)

        self.last_loss = loss_val
        return {
            "epochs": self.train_epochs,
            "loss": self.last_loss,
            "concepts": len(dataset),
            "tokens": len(self.encoder.vocab),
        }

    def _apply_prompt_color_tint(self, lower: str, accent: torch.Tensor, sky: torch.Tensor, dev: torch.device) -> Tuple[torch.Tensor, torch.Tensor]:
        if any(k in lower for k in ("crimson", "red", "blood", "ruby", "scarlet")):
            accent = accent * 0.4 + torch.tensor([0.96, 0.22, 0.16], device=dev).view(1, 1, 3) * 0.6
        elif any(k in lower for k in ("emerald", "jade", "emerald", "green")):
            accent = accent * 0.4 + torch.tensor([0.16, 0.92, 0.54], device=dev).view(1, 1, 3) * 0.6
        elif any(k in lower for k in ("purple", "violet", "amethyst", "magenta")):
            accent = accent * 0.4 + torch.tensor([0.74, 0.34, 0.98], device=dev).view(1, 1, 3) * 0.6
        elif any(k in lower for k in ("gold", "golden", "amber")):
            accent = accent * 0.4 + torch.tensor([0.99, 0.78, 0.24], device=dev).view(1, 1, 3) * 0.6
        elif any(k in lower for k in ("pink", "sakura", "rose")):
            accent = accent * 0.4 + torch.tensor([0.98, 0.54, 0.78], device=dev).view(1, 1, 3) * 0.6
        if any(k in lower for k in ("night", "midnight", "dark", "moonlit")):
            sky = sky * 0.35 + torch.tensor([0.02, 0.04, 0.10], device=dev).view(1, 1, 3) * 0.65
        return accent, sky

    @torch.no_grad()
    def _render_tensor(self, prompt: str, width: int = 512, height: int = 512, phase_offset: float = 0.0) -> Tuple[torch.Tensor, str, int, int]:
        self.encoder.eval()
        lower = str(prompt or "").lower()
        if re.search(r"\b(4k|uhd|ultra\s*hd)\b", lower):
            width, height = max(width, 3840), max(height, 2160)
        elif re.search(r"\b(hd|high\s*definition|1080p|full\s*hd)\b", lower):
            width, height = max(width, 1280), max(height, 720)

        ids = torch.tensor([self.encoder._tokenize(lower)], dtype=torch.long, device=self.encoder.device)
        s_logits, acc_t, sky_t = self.encoder(ids)
        scene_idx = int(torch.argmax(s_logits[0]).item())
        scene = SCENE_TYPES[scene_idx]

        dev = self.encoder.device
        accent, sky = self._apply_prompt_color_tint(lower, acc_t[0].view(1, 1, 3), sky_t[0].view(1, 1, 3), dev)

        gy, gx, ys, xs = self._get_grids(height, width, dev)
        aspect = float(width) / max(1.0, float(height))
        seed = float((sum(ord(c) for c in lower) % 97) + 1) + phase_offset

        fbm = _tensor_fbm(gx, gy, seed=seed, octaves=5)
        img = torch.zeros((height, width, 3), dtype=torch.float32, device=dev)

        if scene in ("cosmic_space", "solar_system"):
            horizon = torch.pow(gy, 1.4).unsqueeze(-1)
            img = sky * (0.4 + 0.8 * horizon) + torch.tensor([0.02, 0.03, 0.09], device=dev).view(1, 1, 3)
            neb = torch.clamp(fbm - 0.40, 0.0, 1.0) * 1.45
            img = img + neb.unsqueeze(-1) * accent * 0.62

            # Multi-scale starfield
            star_hash = torch.sin(gx * 1298.98 + gy * 782.33 + seed) * 43758.5453
            star_noise = star_hash - torch.floor(star_hash)
            stars = (star_noise > 0.9960).float().unsqueeze(-1)
            img = img + stars * torch.tensor([1.45, 1.50, 1.65], device=dev).view(1, 1, 3)

            # Central star / eclipse corona
            sx, sy = (0.50, 0.48) if scene == "solar_system" else (0.72, 0.34)
            dist = torch.sqrt(((gx - sx) * aspect) ** 2 + (gy - sy) ** 2)
            corona = torch.exp(-dist * 7.2).unsqueeze(-1)
            core = torch.exp(-((dist / 0.065) ** 4)).unsqueeze(-1)
            sun_col = torch.tensor([1.0, 0.62, 0.16], device=dev).view(1, 1, 3)
            core_col = torch.tensor([2.2, 2.05, 1.65], device=dev).view(1, 1, 3)
            if "eclipse" in lower or "blackhole" in lower:
                occ = (dist > 0.052).float().unsqueeze(-1)
                img = img + corona * sun_col * 1.15 + core * core_col * occ
            else:
                img = img + corona * sun_col * 0.85 + core * core_col

            if scene == "solar_system" or "planet" in lower or "saturn" in lower:
                planets = [
                    (0.28, 0.56, 0.030, [0.25, 0.62, 0.98], False),
                    (0.68, 0.38, 0.042, [0.88, 0.62, 0.36], True),
                    (0.80, 0.64, 0.028, [0.86, 0.78, 0.52], False),
                ]
                for px, py, pr, pcol, has_ring in planets:
                    pd = torch.sqrt(((gx - px) * aspect) ** 2 + (gy - py) ** 2)
                    if has_ring:
                        rx = (gx - px) * aspect
                        ry = (gy - py) * 2.9
                        ring_d = torch.sqrt((rx * 0.92 + ry * 0.38) ** 2 + (-rx * 0.38 + ry * 0.92) ** 2)
                        ring_mask = ((ring_d > pr * 1.35) & (ring_d < pr * 2.25) & (pd > pr)).float().unsqueeze(-1)
                        ring_col = torch.tensor([0.92, 0.84, 0.68], device=dev).view(1, 1, 3) * (0.75 + 0.25 * fbm.unsqueeze(-1))
                        img = img * (1.0 - ring_mask * 0.75) + ring_col * (ring_mask * 0.75)
                    mask = (pd <= pr).float().unsqueeze(-1)
                    nx = (gx - px) / max(1e-4, pr)
                    sun_dir = 1.0 if px < sx else -1.0
                    shade = torch.clamp(0.2 + 0.95 * (nx * sun_dir + 0.4), 0.08, 1.25).unsqueeze(-1)
                    pc = torch.tensor(pcol, device=dev).view(1, 1, 3) * shade
                    img = img * (1.0 - mask) + pc * mask

        elif scene == "diagram_clean":
            t_sky = gy.unsqueeze(-1)
            img = sky * (0.65 - 0.35 * t_sky) + torch.tensor([0.04, 0.07, 0.14], device=dev).view(1, 1, 3)
            grid_x = ((gx * 24.0) % 1.0 < 0.035).float()
            grid_y = ((gy * 14.0) % 1.0 < 0.035).float()
            grid = torch.clamp(grid_x + grid_y, 0.0, 1.0).unsqueeze(-1)
            img = img + grid * accent * 0.32
            ring = torch.exp(-((torch.sqrt(((gx - 0.5) * aspect) ** 2 + (gy - 0.5) ** 2) - 0.24) ** 2) * 1800.0).unsqueeze(-1)
            img = img + ring * accent * 1.1

        else:
            # Rayleigh sky scattering + volumetric FBM clouds + sunbeams
            sky_top = sky * 0.52
            sky_horizon = sky * 0.82 + accent * 0.48
            t_sky = torch.clamp(gy / 0.66, 0.0, 1.0).unsqueeze(-1)
            img = sky_top * (1.0 - t_sky) + sky_horizon * t_sky

            # Aurora curtains for aurora/northern/night forest
            if scene == "aurora_forest" or "aurora" in lower or "northern" in lower:
                curtain = torch.sin(gx * 16.0 + fbm * 5.0 + seed) * 0.5 + 0.5
                vert = torch.exp(-((gy - 0.28 - 0.08 * torch.sin(gx * 9.0)) ** 2) * 28.0)
                aur = (curtain * vert).unsqueeze(-1)
                aur_col = torch.tensor([0.14, 0.96, 0.58], device=dev).view(1, 1, 3) * (1.0 - gy.unsqueeze(-1)) + torch.tensor([0.52, 0.24, 0.94], device=dev).view(1, 1, 3) * gy.unsqueeze(-1)
                img = img + aur * aur_col * 0.95

            # Volumetric FBM clouds
            cloud = torch.clamp(fbm - 0.46, 0.0, 1.0) * 1.65 * torch.clamp(1.0 - gy / 0.62, 0.0, 1.0)
            img = img + cloud.unsqueeze(-1) * (accent * 0.42 + 0.58)

            # Sun / Moon disc + atmospheric bloom + volumetric sunbeams
            sx, sy = 0.52, 0.42
            dx = (gx - sx) * aspect
            dy = gy - sy
            dist = torch.sqrt(dx * dx + dy * dy)
            bloom = torch.exp(-dist * 4.5).unsqueeze(-1)
            disc = torch.exp(-((dist / 0.052) ** 6)).unsqueeze(-1)
            rays = torch.clamp(torch.sin(torch.atan2(dy, dx) * 14.0 + seed) * 0.5 + 0.5, 0.0, 1.0)
            sunbeams = (rays * torch.exp(-dist * 2.4) * torch.clamp(1.0 - gy / 0.72, 0.0, 1.0)).unsqueeze(-1)
            img = img + bloom * accent * 0.68 + sunbeams * accent * 0.24 + disc * torch.tensor([2.1, 1.85, 1.35], device=dev).view(1, 1, 3)

            # Rainbow arc
            if scene == "meadow_rainbow" or "rainbow" in lower:
                rb_d = torch.sqrt(((gx - 0.5) * aspect) ** 2 + (gy - 0.68) ** 2)
                rb_band = torch.exp(-((rb_d - 0.52) ** 2) * 650.0) * (gy < 0.65).float()
                t_rb = torch.clamp((rb_d - 0.47) / 0.10, 0.0, 1.0)
                rb_rgb = torch.stack([
                    torch.clamp(1.5 - torch.abs(t_rb - 0.15) * 4.0, 0.0, 1.0),
                    torch.clamp(1.5 - torch.abs(t_rb - 0.50) * 4.0, 0.0, 1.0),
                    torch.clamp(1.5 - torch.abs(t_rb - 0.85) * 4.0, 0.0, 1.0),
                ], dim=-1)
                img = img + rb_band.unsqueeze(-1) * rb_rgb * 0.65

            # Lightning bolt
            if scene == "storm_lightning" or "lightning" in lower or "thunder" in lower:
                bolt_x = 0.48 + 0.06 * torch.sin(gy * 26.0 + seed) + 0.025 * torch.cos(gy * 62.0)
                bolt_d = torch.abs(gx - bolt_x)
                bolt = (torch.exp(-bolt_d * 180.0) + 0.35 * torch.exp(-bolt_d * 35.0)) * (gy < 0.66).float()
                img = img + bolt.unsqueeze(-1) * torch.tensor([0.78, 0.92, 1.45], device=dev).view(1, 1, 3) * 1.25

            # Terrain / Architecture layers
            if scene == "cyberpunk_city" or any(k in lower for k in ("city", "skyline", "cyberpunk", "skyscraper", "metropolis")):
                # Procedural city skyline + glowing windows
                col_idx = torch.floor(xs * 28.0)
                b_hash = torch.sin(col_idx * 19.7 + seed) * 43758.5453
                b_h = 0.34 + 0.30 * (b_hash - torch.floor(b_hash))
                b_mask = (gy >= b_h.unsqueeze(0)) & (gy <= 0.69)
                win_x = ((gx * 140.0) % 1.0 > 0.35) & ((gx * 140.0) % 1.0 < 0.72)
                win_y = ((gy * 90.0) % 1.0 > 0.35) & ((gy * 90.0) % 1.0 < 0.70)
                win_on = (torch.sin(torch.floor(gx * 140.0) * 12.3 + torch.floor(gy * 90.0) * 7.7 + seed) > 0.15)
                windows = (b_mask & win_x & win_y & win_on).float().unsqueeze(-1)
                b_col = torch.tensor([0.04, 0.05, 0.09], device=dev).view(1, 1, 3) + accent * 0.04
                img = torch.where(b_mask.unsqueeze(-1), b_col, img)
                img = img + windows * (accent * 1.35 + torch.tensor([0.3, 0.25, 0.1], device=dev).view(1, 1, 3))

            elif scene == "volcano_night" or any(k in lower for k in ("volcano", "lava", "magma", "eruption")):
                cone = 0.32 + 0.42 * torch.abs(xs - 0.5) * 1.7 + 0.02 * torch.sin(xs * 25.0)
                cone = torch.clamp(cone, 0.36, 0.72)
                c_mask = (gy >= cone.unsqueeze(0)).float().unsqueeze(-1)
                c_col = torch.tensor([0.05, 0.04, 0.06], device=dev).view(1, 1, 3)
                img = img * (1.0 - c_mask) + c_col * c_mask
                crater = torch.exp(-((gx - 0.5) ** 2 * 180.0 + (gy - 0.36) ** 2 * 260.0)).unsqueeze(-1)
                lava_flow = (torch.exp(-torch.abs(gx - 0.5 - 0.03 * torch.sin(gy * 24.0)) * 55.0) * (gy >= 0.36).float() * (gy <= 0.72).float()).unsqueeze(-1)
                lava_col = torch.tensor([1.9, 0.45, 0.08], device=dev).view(1, 1, 3)
                img = img + (crater * 1.4 + lava_flow * 0.9) * lava_col

            elif scene == "desert_dunes" or any(k in lower for k in ("desert", "dune", "sahara", "pyramid", "sand")):
                dune1 = 0.56 + 0.06 * torch.sin(xs * 6.5 + seed)
                dune2 = 0.64 + 0.05 * torch.cos(xs * 8.2 + seed * 1.5)
                d1 = (gy >= dune1.unsqueeze(0)).float().unsqueeze(-1)
                d2 = (gy >= dune2.unsqueeze(0)).float().unsqueeze(-1)
                img = img * (1.0 - d1) + torch.tensor([0.52, 0.32, 0.16], device=dev).view(1, 1, 3) * d1
                img = img * (1.0 - d2) + torch.tensor([0.74, 0.46, 0.22], device=dev).view(1, 1, 3) * d2
                if "pyramid" in lower or "sphinx" in lower:
                    pyr_h = 0.36 + torch.abs(xs - 0.52) * 1.15
                    p_mask = ((gy >= pyr_h.unsqueeze(0)) & (gy <= 0.68)).float().unsqueeze(-1)
                    lit = torch.where(gx < 0.52, torch.tensor(0.85, device=dev), torch.tensor(0.38, device=dev)).unsqueeze(-1)
                    p_col = torch.tensor([0.84, 0.62, 0.34], device=dev).view(1, 1, 3) * lit
                    img = img * (1.0 - p_mask) + p_col * p_mask

            else:
                # Two mountain / canyon / glacier ridgelines with atmospheric perspective haze
                ridge_far = 0.52 + 0.09 * torch.sin(xs * 7.2 + seed) + 0.04 * torch.cos(xs * 17.0)
                far_mask = (gy >= ridge_far.unsqueeze(0)).float().unsqueeze(-1)
                if scene == "glacier_arctic":
                    far_col = sky * 0.45 + torch.tensor([0.42, 0.62, 0.84], device=dev).view(1, 1, 3)
                else:
                    far_col = sky * 0.35 + torch.tensor([0.12, 0.16, 0.28], device=dev).view(1, 1, 3)
                img = img * (1.0 - far_mask * 0.85) + far_col * (far_mask * 0.85)

                ridge_near = 0.60 + 0.07 * torch.sin(xs * 11.4 + seed * 1.9) + 0.03 * torch.sin(xs * 29.0)
                near_mask = (gy >= ridge_near.unsqueeze(0)).float().unsqueeze(-1)
                if scene == "glacier_arctic":
                    near_col = torch.tensor([0.58, 0.78, 0.94], device=dev).view(1, 1, 3)
                elif scene == "cherry_blossom":
                    near_col = torch.tensor([0.14, 0.10, 0.16], device=dev).view(1, 1, 3) + accent * 0.18
                else:
                    near_col = torch.tensor([0.05, 0.07, 0.12], device=dev).view(1, 1, 3) + accent * 0.06
                img = img * (1.0 - near_mask) + near_col * near_mask

            # Waterfall cascade
            if scene == "waterfall_canyon" or "waterfall" in lower or "cascade" in lower:
                wf = (torch.exp(-((gx - 0.50) ** 2) * 320.0) * (gy >= 0.48).float() * (gy <= 0.72).float()).unsqueeze(-1)
                mist = torch.exp(-((gx - 0.50) ** 2 * 40.0 + (gy - 0.70) ** 2 * 180.0)).unsqueeze(-1)
                img = img + wf * torch.tensor([0.75, 0.92, 1.05], device=dev).view(1, 1, 3) * 0.85 + mist * 0.45

            # Cherry blossom canopy & petals
            if scene == "cherry_blossom" or any(k in lower for k in ("cherry", "sakura", "blossom", "petal")):
                canopy = torch.exp(-((gx - 0.22) ** 2 * 18.0 + (gy - 0.36) ** 2 * 36.0)) + torch.exp(-((gx - 0.78) ** 2 * 16.0 + (gy - 0.32) ** 2 * 34.0))
                canopy = torch.clamp(canopy * (0.55 + 0.65 * fbm), 0.0, 1.0).unsqueeze(-1)
                img = img * (1.0 - canopy * 0.75) + torch.tensor([0.96, 0.56, 0.76], device=dev).view(1, 1, 3) * canopy * 0.95

            # Architectural & Subject Silhouettes
            if scene == "castle_night" or "castle" in lower or "fortress" in lower:
                keep = ((gx > 0.42) & (gx < 0.58) & (gy > 0.42) & (gy < 0.68))
                ltow = ((gx > 0.38) & (gx < 0.43) & (gy > 0.34) & (gy < 0.68))
                rtow = ((gx > 0.57) & (gx < 0.62) & (gy > 0.34) & (gy < 0.68))
                spire = (torch.abs(gx - 0.50) < (gy - 0.26) * 0.35) & (gy > 0.26) & (gy <= 0.42)
                c_mask = (keep | ltow | rtow | spire).float().unsqueeze(-1)
                img = img * (1.0 - c_mask) + torch.tensor([0.04, 0.05, 0.09], device=dev).view(1, 1, 3) * c_mask

            if scene == "lighthouse_coast" or "lighthouse" in lower or "beacon" in lower:
                lh_w = 0.016 + (gy - 0.32) * 0.04
                lh_body = (torch.abs(gx - 0.28) < lh_w) & (gy >= 0.32) & (gy <= 0.68)
                img = torch.where(lh_body.unsqueeze(-1), torch.tensor([0.12, 0.14, 0.18], device=dev).view(1, 1, 3), img)
                beam = torch.exp(-((gy - 0.33 - (gx - 0.28) * 0.12) ** 2) * 240.0) * (gx > 0.28).float()
                img = img + beam.unsqueeze(-1) * torch.tensor([1.3, 1.15, 0.75], device=dev).view(1, 1, 3) * 0.65

            if "bridge" in lower:
                deck = ((gy > 0.58) & (gy < 0.60)).float().unsqueeze(-1)
                t1 = ((torch.abs(gx - 0.32) < 0.012) & (gy > 0.36) & (gy < 0.68)).float().unsqueeze(-1)
                t2 = ((torch.abs(gx - 0.68) < 0.012) & (gy > 0.36) & (gy < 0.68)).float().unsqueeze(-1)
                cable_y = 0.36 + 0.22 * (1.0 - ((gx - 0.50) / 0.18) ** 2)
                cable = (torch.abs(gy - torch.clamp(cable_y, 0.36, 0.58)) < 0.004).float().unsqueeze(-1)
                sil = torch.clamp(deck + t1 + t2 + cable, 0.0, 1.0)
                img = img * (1.0 - sil) + torch.tensor([0.04, 0.05, 0.08], device=dev).view(1, 1, 3) * sil

            if "rocket" in lower or "spaceship" in lower:
                r_body = ((torch.abs(gx - 0.50) < 0.022) & (gy > 0.26) & (gy < 0.44)).float().unsqueeze(-1)
                plume = torch.exp(-((gx - 0.50) ** 2 * 900.0 + (gy - 0.54) ** 2 * 45.0)) * (gy >= 0.44).float()
                img = img * (1.0 - r_body) + torch.tensor([0.88, 0.90, 0.94], device=dev).view(1, 1, 3) * r_body
                img = img + plume.unsqueeze(-1) * torch.tensor([1.8, 0.85, 0.25], device=dev).view(1, 1, 3)

            if "sailboat" in lower or "ship" in lower or "boat" in lower:
                sail = ((gx >= 0.48) & (gx <= 0.48 + (gy - 0.52) * 0.45) & (gy >= 0.52) & (gy <= 0.66)).float().unsqueeze(-1)
                hull = ((torch.abs(gx - 0.50) < 0.05) & (gy >= 0.66) & (gy <= 0.69)).float().unsqueeze(-1)
                img = img * (1.0 - torch.clamp(sail + hull, 0.0, 1.0)) + torch.tensor([0.05, 0.06, 0.09], device=dev).view(1, 1, 3) * hull + torch.tensor([0.92, 0.90, 0.88], device=dev).view(1, 1, 3) * sail

            if any(k in lower for k in ("dragon", "wolf", "eagle", "hawk", "phoenix")):
                wing = (torch.exp(-((gy - 0.34 - 0.06 * torch.sin(gx * 22.0)) ** 2) * 520.0) * (torch.abs(gx - 0.50) < 0.16).float()).unsqueeze(-1)
                img = img * (1.0 - wing * 0.9) + torch.tensor([0.03, 0.03, 0.05], device=dev).view(1, 1, 3) * wing

            if "campfire" in lower or "ember" in lower:
                flame = torch.exp(-((gx - 0.50) ** 2 * 240.0 + (gy - 0.66) ** 2 * 140.0)).unsqueeze(-1)
                img = img + flame * torch.tensor([1.9, 0.72, 0.16], device=dev).view(1, 1, 3)

            # Specular water / wet street reflection below y=0.68
            if scene != "desert_dunes":
                water_mask = (gy >= 0.68).float().unsqueeze(-1)
                ripple = 0.5 + 0.5 * torch.sin(gy * 180.0 + fbm * 14.0)
                spec_col = torch.exp(-((gx - sx) ** 2) / (0.008 + (gy - 0.68) * 0.08)).unsqueeze(-1)
                water_col = sky * 0.25 + accent * spec_col * (0.55 + 0.45 * ripple.unsqueeze(-1))
                img = img * (1.0 - water_mask) + water_col * water_mask

        # Subtle photographic sensor grain + optical vignette + ACES Filmic tone mapping
        grain_hash = torch.sin(gx * 431.7 + gy * 917.3 + seed * 3.1) * 19432.1
        grain = ((grain_hash - torch.floor(grain_hash)) - 0.5).unsqueeze(-1) * 0.018
        vig = 1.0 - 0.36 * ((gx - 0.5) ** 2 + (gy - 0.5) ** 2)
        img = _aces_filmic((img + grain) * vig.unsqueeze(-1) * 1.15)
        uint8_img = torch.clamp(img * 255.0, 0.0, 255.0).to(torch.uint8)
        return uint8_img, scene, width, height

    @torch.no_grad()
    def render_tensor_only(self, prompt: str, width: int = 512, height: int = 512) -> Dict[str, object]:
        uint8_img, scene, w, h = self._render_tensor(prompt, width=width, height=height)
        return {"prompt": prompt, "scene": scene, "width": w, "height": h, "tensor": uint8_img}

    @torch.no_grad()
    def generate_animated(self, prompt: str, width: int = 512, height: int = 512, frames: int = 12, fps: int = 10) -> Dict[str, object]:
        """Generate a looping multi-frame animated GIF of any prompt using PyTorch/Diffusers."""
        from PIL import Image

        pil_frames = []
        scene_label = "animated"
        out_w, out_h = width, height

        if self.diffusers.pipe is not None:
            # Generate 1 Diffusers anchor frame, then animate smooth parallax & atmospheric shimmer
            base = self.diffusers.generate(prompt, width=width, height=height)
            scene_label = f"animated {base['scene']}"
            b64 = base["dataUrl"].split(",", 1)[1]
            anchor = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
            out_w, out_h = anchor.size
            for i in range(frames):
                ang = (2.0 * math.pi * i) / frames
                zoom = 1.0 + 0.045 * (0.5 - 0.5 * math.cos(ang))
                cw = int(out_w / zoom)
                ch = int(out_h / zoom)
                dx = int(((out_w - cw) / 2.0) * (1.0 + 0.6 * math.sin(ang)))
                dy = int(((out_h - ch) / 2.0) * (1.0 + 0.6 * math.cos(ang)))
                crop = anchor.crop((dx, dy, dx + cw, dy + ch)).resize((out_w, out_h), Image.Resampling.BILINEAR)
                crop = _apply_nan_ai_watermark(crop)
                pil_frames.append(crop.quantize(colors=256))
        else:
            # Cap animated tensor frames to max 640x360 for fast GIF encoding
            anim_w = min(width, 640)
            anim_h = min(height, 360)
            for i in range(frames):
                phase = (2.0 * math.pi * i) / frames
                uint8_img, scene, rw, rh = self._render_tensor(prompt, width=anim_w, height=anim_h, phase_offset=phase * 0.45)
                scene_label = f"animated {scene}"
                out_w, out_h = rw, rh
                raw_bytes = bytes(uint8_img.contiguous().cpu().reshape(-1).tolist())
                fr = _apply_nan_ai_watermark(Image.frombytes("RGB", (rw, rh), raw_bytes)).quantize(colors=256)
                pil_frames.append(fr)

        buf = io.BytesIO()
        pil_frames[0].save(
            buf,
            format="GIF",
            save_all=True,
            append_images=pil_frames[1:],
            duration=max(40, int(1000 / max(1, fps))),
            loop=0,
        )
        data_url = "data:image/gif;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
        return {
            "prompt": prompt,
            "scene": scene_label,
            "width": out_w,
            "height": out_h,
            "frames": len(pil_frames),
            "animated": True,
            "backend": "pytorch-gif",
            "epochs": self.train_epochs,
            "dataUrl": data_url,
        }

    @torch.no_grad()
    def generate(
        self,
        prompt: str,
        width: int = 512,
        height: int = 512,
        mode: str = "auto",
        watermark: bool = True,
        restrict_nsfw: Optional[bool] = None,
    ) -> Dict[str, object]:
        eff_restrict = self.restrict_nsfw if restrict_nsfw is None else bool(restrict_nsfw)
        if eff_restrict:
            validate_safe_prompt(prompt)
        lower = str(prompt or "").lower()
        if re.search(r"\b(animated|animation|gif|moving|looping|cinemagraph)\b", lower):
            return self.generate_animated(prompt, width=width, height=height)

        if mode == "diffusers" or (mode == "auto" and self.diffusers.pipe is not None):
            if self.diffusers.pipe is None and mode == "diffusers":
                self.diffusers.load()
            if self.diffusers.pipe is not None:
                return self.diffusers.generate(
                    prompt, width=width, height=height, watermark=watermark, restrict_nsfw=eff_restrict
                )

        uint8_img, scene, w, h = self._render_tensor(prompt, width=width, height=height)
        png_bytes = _encode_png(uint8_img, watermark=watermark)
        data_url = "data:image/png;base64," + base64.b64encode(png_bytes).decode("ascii")
        return {
            "prompt": prompt,
            "scene": scene,
            "width": w,
            "height": h,
            "backend": "pytorch",
            "epochs": self.train_epochs,
            "dataUrl": data_url,
        }

    @torch.no_grad()
    def edit_image(
        self,
        image_data_url: str,
        prompt: str,
        mode: str = "change",
        strength: Optional[float] = None,
        use_controlnet_canny: Optional[bool] = None,
    ) -> Dict[str, object]:
        """Edit, improve, or regenerate an uploaded image while preserving identity/layout."""
        if self.diffusers.pipe is not None:
            return self.diffusers.edit_image(
                image_data_url,
                prompt,
                mode=mode,
                strength=strength,
                use_controlnet_canny=use_controlnet_canny,
            )

        # Fast PyTorch tensor enhancement/re-lighting fallback when Diffusers isn't loaded
        from PIL import Image

        b64 = image_data_url.split(",", 1)[1] if "," in image_data_url else image_data_url
        pil_img = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
        lower = str(prompt or "").lower()
        wants_full_body = bool(re.search(r"\b(full[\s-]?body|whole\s+body|head\s+to\s+toe|show\s+full|zoom\s+out|wide\s+shot)\b", lower))
        if wants_full_body:
            # Place uploaded subject in upper 45% of a taller portrait canvas
            ow, oh = pil_img.size
            pw = max(384, ow)
            ph = max(576, int(pw * 1.5))
            canvas = Image.new("RGB", (pw, ph), (28, 34, 48))
            scale = min((pw * 0.72) / ow, (ph * 0.46) / oh)
            nw, nh = max(16, int(ow * scale)), max(16, int(oh * scale))
            resized = pil_img.resize((nw, nh), Image.Resampling.LANCZOS)
            canvas.paste(resized, ((pw - nw) // 2, int(ph * 0.06)))
            pil_img = canvas
        w, h = pil_img.size
        raw_bytes = pil_img.tobytes()
        t = torch.frombuffer(bytearray(raw_bytes), dtype=torch.uint8).reshape(h, w, 3).float() / 255.0

        # Apply subtle sharpen + ACES Filmic contrast/lighting enhancement + prompt tint
        if mode == "improve":
            # 3x3 unsharp mask on PyTorch tensor
            x = t.permute(2, 0, 1).unsqueeze(0)
            blur = F.avg_pool2d(F.pad(x, (1, 1, 1, 1), mode="reflect"), kernel_size=3, stride=1)
            sharp = torch.clamp(x + 0.45 * (x - blur), 0.0, 1.0).squeeze(0).permute(1, 2, 0)
            t = _aces_filmic(sharp * 1.12)
            label = "improved (PyTorch tensor enhance + sharpen + ACES Filmic)"
        elif mode == "dress":
            dev = t.device
            lower = str(prompt or "").lower()
            target_col = torch.tensor([0.25, 0.55, 0.95], device=dev)
            if any(k in lower for k in ("red", "crimson", "maroon")):
                target_col = torch.tensor([0.92, 0.18, 0.20], device=dev)
            elif any(k in lower for k in ("blue", "navy", "cyan")):
                target_col = torch.tensor([0.18, 0.48, 0.95], device=dev)
            elif any(k in lower for k in ("green", "emerald")):
                target_col = torch.tensor([0.16, 0.78, 0.42], device=dev)
            elif any(k in lower for k in ("gold", "yellow", "amber")):
                target_col = torch.tensor([0.96, 0.76, 0.20], device=dev)
            elif any(k in lower for k in ("pink", "rose", "magenta")):
                target_col = torch.tensor([0.94, 0.34, 0.68], device=dev)
            elif any(k in lower for k in ("purple", "violet")):
                target_col = torch.tensor([0.62, 0.28, 0.94], device=dev)
            elif any(k in lower for k in ("black", "dark")):
                target_col = torch.tensor([0.15, 0.16, 0.20], device=dev)
            elif any(k in lower for k in ("white", "ivory")):
                target_col = torch.tensor([0.94, 0.95, 0.97], device=dev)

            # Preserve upper head/face region (y < 0.40) and recolor lower garment/torso region
            ys = torch.linspace(0.0, 1.0, h, device=dev).view(h, 1, 1)
            garment_mask = torch.clamp((ys - 0.38) / 0.12, 0.0, 1.0)
            lum = (0.299 * t[..., 0] + 0.587 * t[..., 1] + 0.114 * t[..., 2]).unsqueeze(-1)
            recolored = torch.clamp(lum * target_col.view(1, 1, 3) * 1.35, 0.0, 1.0)
            t = t * (1.0 - garment_mask * 0.72) + recolored * (garment_mask * 0.72)
            t = _aces_filmic(t * 1.08)
            label = "outfit changed (PyTorch tensor — load Diffusers for full neural dress swap)"
        else:
            dev = t.device
            accent = torch.tensor([1.0, 1.0, 1.0], device=dev).view(1, 1, 3)
            lower = str(prompt or "").lower()
            if any(k in lower for k in ("sunset", "warm", "golden")):
                accent = torch.tensor([1.15, 0.96, 0.80], device=dev).view(1, 1, 3)
            elif any(k in lower for k in ("night", "dark", "moon", "blue", "cyberpunk")):
                accent = torch.tensor([0.78, 0.92, 1.18], device=dev).view(1, 1, 3)
            elif any(k in lower for k in ("neon", "purple", "violet")):
                accent = torch.tensor([1.05, 0.85, 1.18], device=dev).view(1, 1, 3)
            t = _aces_filmic(t * accent * 1.10)
            label = f"regenerated ({mode}, PyTorch tensor relight)"

        uint8_out = torch.clamp(t * 255.0, 0.0, 255.0).to(torch.uint8)
        png_bytes = _encode_png(uint8_out, watermark=True)
        data_url = "data:image/png;base64," + base64.b64encode(png_bytes).decode("ascii")
        return {
            "prompt": prompt,
            "scene": label,
            "width": w,
            "height": h,
            "backend": "pytorch-img2img",
            "dataUrl": data_url,
        }

    def save_checkpoint(self, path: str) -> None:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        torch.save(
            {
                "state_dict": self.encoder.state_dict(),
                "vocab": self.encoder.vocab,
                "scene_count": len(SCENE_TYPES),
                "custom_concepts": self.custom_concepts,
                "train_epochs": self.train_epochs,
                "last_loss": self.last_loss,
            },
            path,
        )

    @classmethod
    def load_checkpoint(cls, path: str) -> Optional["PyTorchImageGenerator"]:
        if not os.path.exists(path):
            return None
        ckpt = torch.load(path, map_location="cpu", weights_only=False)
        if ckpt.get("scene_count") != len(SCENE_TYPES):
            return None
        obj = cls(epochs=0)
        obj.encoder.vocab = ckpt["vocab"]
        obj.encoder.tok_to_id = {t: i for i, t in enumerate(obj.encoder.vocab)}
        obj.encoder.load_state_dict(ckpt["state_dict"])
        obj.custom_concepts = ckpt.get("custom_concepts", [])
        obj.train_epochs = ckpt.get("train_epochs", 0)
        obj.last_loss = ckpt.get("last_loss")
        return obj


NAN_IMAGE_MODEL_ALIASES = {
    "stabilityai/sd-turbo": "nanimg-4",
    "SimianLuo/LCM_Dreamshaper_v7": "nandreamv7",
    "Lykon/dreamshaper-8": "nandream8",
    "SG161222/Realistic_Vision_V5.1_noVAE": "nanrealv5.1",
    "emilianJR/epiCRealism": "nanepic2",
    "Lykon/AnyLoRA": "nanloRa",
    "hakurei/waifu-diffusion": "nanwaifu",
    "eimiss/EimisAnimeDiffusion_1.0v": "naneimis",
    "dreamlike-art/dreamlike-anime-1.0": "nandreamanime",
    "Ojimi/anime-kawai-diffusion": "nankawai",
    "stable-diffusion-v1-5/stable-diffusion-v1-5": "nanstable1.5",
}


NSFW_BLOCKLIST_RE = re.compile(
    r"(?:\b18\+|(?<!\w)18\+(?!\w)|\b(?:nsfw|nude|nudes|nudity|naked|topless|bottomless|porn|porno|pornography|xxx|hentai|erotic|erotica|sex|sexual|sexy|lingerie|bikini\s+model|cleavage|nipple|nipples|boobs|breasts|genitals|penis|vagina|pussy|dick|cock|ass|buttocks|fuck|fucking|blowjob|hentai|fetish|bdsm|explicit|uncensored|lewd|ecchi)\b)",
    re.I,
)


def validate_safe_prompt(prompt: str) -> None:
    if NSFW_BLOCKLIST_RE.search(str(prompt or "")):
        raise ValueError("This request violates my rules and regulations. 18+ / NSFW image generation is not allowed.")


def get_display_model_name(model_id: str) -> str:
    return NAN_IMAGE_MODEL_ALIASES.get(str(model_id or ""), str(model_id or "").split("/")[-1])


class DiffusersEngine:
    """Optional Hugging Face Diffusers pipeline (e.g., stabilityai/sd-turbo) on PyTorch."""

    DEFAULT_MODEL = "stabilityai/sd-turbo"

    def __init__(self, model_id: str = DEFAULT_MODEL):
        self.model_id = model_id
        self.pipe = None
        self.loading = False
        self.restrict_nsfw: bool = True
        self.gen_cancelled: bool = False
        self.stage = "Idle"
        self.progress = 0
        self.error: Optional[str] = None
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.gen_active = False
        self.gen_progress = 0
        self.gen_stage = "Idle"

    def get_gen_status(self) -> Dict[str, object]:
        return {
            "generating": self.gen_active,
            "progress": self.gen_progress,
            "stage": self.gen_stage,
        }

    def is_installed(self) -> bool:
        return importlib.util.find_spec("diffusers") is not None

    def get_cache_mb(self) -> float:
        cache_root = os.path.join(os.path.expanduser("~"), ".cache", "huggingface", "hub")
        slug = "models--" + self.model_id.replace("/", "--")
        target = os.path.join(cache_root, slug)
        if not os.path.isdir(target):
            return 0.0
        total = 0
        for root_dir, _, files in os.walk(target):
            for fn in files:
                try:
                    total += os.path.getsize(os.path.join(root_dir, fn))
                except OSError:
                    pass
        return round(total / (1024 * 1024), 1)

    def get_pipe_param_stats(self) -> Dict[str, int]:
        if self.pipe is None:
            return {"parameters": 0, "unet": 0, "vae": 0, "textEncoder": 0}
        cache_key = getattr(self, "_pipe_stats_model", None)
        if cache_key == self.model_id and getattr(self, "_pipe_stats_cache", None):
            return self._pipe_stats_cache
        unet_p = 0
        vae_p = 0
        te_p = 0
        try:
            if getattr(self.pipe, "unet", None) is not None:
                unet_p = sum(p.numel() for p in self.pipe.unet.parameters())
            if getattr(self.pipe, "vae", None) is not None:
                vae_p = sum(p.numel() for p in self.pipe.vae.parameters())
            if getattr(self.pipe, "text_encoder", None) is not None:
                te_p += sum(p.numel() for p in self.pipe.text_encoder.parameters())
            if getattr(self.pipe, "text_encoder_2", None) is not None:
                te_p += sum(p.numel() for p in self.pipe.text_encoder_2.parameters())
        except Exception:
            pass
        stats = {
            "parameters": unet_p + vae_p + te_p,
            "unet": unet_p,
            "vae": vae_p,
            "textEncoder": te_p,
        }
        self._pipe_stats_model = self.model_id
        self._pipe_stats_cache = stats
        return stats

    def get_status(self) -> Dict[str, object]:
        cache_mb = self.get_cache_mb()
        pipe_stats = self.get_pipe_param_stats()
        if self.pipe is not None:
            pct = 100
        elif self.loading:
            # Estimate progress from cached MB (~4800 MB typical for sd-turbo fp32) up to 92% before .to(device)
            pct = max(8, min(92, int((cache_mb / 4800.0) * 90)))
        else:
            pct = 0
        return {
            "installed": self.is_installed(),
            "loaded": self.pipe is not None,
            "loading": self.loading,
            "modelId": self.model_id,
            "stage": "Ready" if self.pipe is not None else self.stage,
            "progress": max(pct, self.progress) if self.loading else pct,
            "cacheMb": cache_mb,
            "parameters": pipe_stats["parameters"],
            "unetParameters": pipe_stats["unet"],
            "vaeParameters": pipe_stats["vae"],
            "textEncoderParameters": pipe_stats["textEncoder"],
            "error": self.error,
        }

    def load(self, model_id: Optional[str] = None) -> Dict[str, object]:
        if not self.is_installed():
            self.error = "diffusers package is not installed"
            self.stage = "Not installed"
            return {"loaded": False, "error": self.error}
        if model_id and model_id != self.model_id:
            self.model_id = model_id
            self.pipe = None
        if self.pipe is not None:
            self.progress = 100
            self.stage = "Ready"
            return {"loaded": True, "modelId": self.model_id, "device": self.device}
        self.loading = True
        self.progress = 10
        self.stage = "Downloading / loading Hugging Face weights..."
        self.error = None
        try:
            from diffusers import AutoPipelineForText2Image

            dtype = torch.float16 if self.device == "cuda" else torch.float32
            mid_l = self.model_id.lower()
            load_kwargs = {"torch_dtype": dtype}
            if "hdm" in mid_l:
                load_kwargs["trust_remote_code"] = True
            try:
                # Cache-first offline load if weights are already downloaded
                pipe = AutoPipelineForText2Image.from_pretrained(
                    self.model_id, local_files_only=True, **load_kwargs
                )
            except Exception:
                pipe = AutoPipelineForText2Image.from_pretrained(self.model_id, **load_kwargs)
            self.progress = 94
            self.stage = f"Moving pipeline to {self.device.upper()}..."
            if hasattr(pipe, "safety_checker"):
                pipe.safety_checker = None
            if hasattr(pipe, "requires_safety_checker"):
                pipe.requires_safety_checker = False
            if "turbo" not in mid_l and "lcm" not in mid_l and "hdm" not in mid_l:
                try:
                    from diffusers import DPMSolverMultistepScheduler

                    pipe.scheduler = DPMSolverMultistepScheduler.from_config(
                        pipe.scheduler.config, use_karras_sigmas=True
                    )
                except Exception:
                    pass
            pipe.to(self.device)
            self.pipe = pipe
            self.progress = 100
            self.stage = "Ready"
            return {"loaded": True, "modelId": self.model_id, "device": self.device}
        except Exception as exc:
            self.error = str(exc)
            self.stage = "Load failed"
            self.pipe = None
            return {"loaded": False, "error": self.error}
        finally:
            self.loading = False

    def load_async(self, model_id: Optional[str] = None) -> Dict[str, object]:
        if self.loading:
            return {"started": False, "loaded": False, "loading": True, "modelId": self.model_id}
        if self.pipe is not None and (not model_id or model_id == self.model_id):
            return {"started": False, "loaded": True, "loading": False, "modelId": self.model_id}
        t = threading.Thread(target=self.load, args=(model_id,), daemon=True)
        t.start()
        return {"started": True, "loaded": False, "loading": True, "modelId": model_id or self.model_id}

    def _post_enhance_pil(self, pil_img, restore_faces: bool = True, upscale_2x: bool = True):
        try:
            from face_swap_pytorch import get_shared_enhancer

            return get_shared_enhancer().enhance_pil_image(
                pil_img, restore_faces=restore_faces, upscale_2x=upscale_2x
            )
        except Exception:
            return pil_img

    def _enhance_prompt(self, prompt: str) -> str:
        return str(prompt or "").strip()

    def cancel_generation(self) -> Dict[str, object]:
        self.gen_cancelled = True
        self.gen_active = False
        self.gen_progress = 0
        self.gen_stage = "Cancelled"
        if self.pipe is not None and hasattr(self.pipe, "_interrupt"):
            try:
                self.pipe._interrupt = True
            except Exception:
                pass
        return {"cancelled": True}

    def generate(
        self,
        prompt: str,
        steps: int = 4,
        width: int = 512,
        height: int = 512,
        watermark: bool = True,
        restrict_nsfw: Optional[bool] = None,
    ) -> Dict[str, object]:
        eff_restrict = self.restrict_nsfw if restrict_nsfw is None else bool(restrict_nsfw)
        if eff_restrict:
            validate_safe_prompt(prompt)
        if self.pipe is None:
            raise RuntimeError("Diffusers pipeline is not loaded")
        from PIL import Image, ImageFilter

        lower = str(prompt or "").lower()
        target_w, target_h = width, height
        gen_w, gen_h = width, height
        if re.search(r"\b(4k|uhd|ultra\s*hd)\b", lower):
            gen_w, gen_h = 768, 432
            target_w, target_h = 3840, 2160
        elif re.search(r"\b(hd|high\s*definition|1080p|full\s*hd)\b", lower):
            gen_w, gen_h = 768, 432
            target_w, target_h = 1280, 720

        enhanced = self._enhance_prompt(prompt)
        mid_lower = self.model_id.lower()
        is_turbo = "turbo" in mid_lower
        is_lcm = "lcm" in mid_lower
        default_sd_steps = 25 if self.device == "cuda" else 20
        eff_steps = max(1, int(steps)) if is_turbo else (6 if is_lcm else max(default_sd_steps, int(steps) * 4))
        g_scale = 0.0 if is_turbo else (1.5 if is_lcm else 7.5)
        neg_prompt = (
            None
            if is_turbo
            else (
                (
                    "nsfw, nude, naked, explicit, 18+, sexual, porn, erotic, "
                    if eff_restrict
                    else ""
                )
                + "lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, "
                "worst quality, low quality, jpeg artifacts, signature, watermark, blurry, "
                "deformed, ugly, disfigured, mutated, distorted face, creepy"
            )
        )

        self.gen_cancelled = False
        if hasattr(self.pipe, "_interrupt"):
            try:
                self.pipe._interrupt = False
            except Exception:
                pass
        self.gen_active = True
        self.gen_progress = 8
        self.gen_stage = f"Generating image ({get_display_model_name(self.model_id)})..."
        try:
            def _step_cb(_pipe, step_idx, _timestep, cb_kwargs):
                if self.gen_cancelled:
                    if hasattr(_pipe, "_interrupt"):
                        _pipe._interrupt = True
                    raise InterruptedError("Image generation cancelled by user")
                self.gen_progress = 15 + int(65 * ((step_idx + 1) / float(eff_steps)))
                self.gen_stage = f"Generating image (step {step_idx + 1}/{eff_steps})..."
                return cb_kwargs

            pipe_kwargs = dict(
                prompt=enhanced,
                num_inference_steps=eff_steps,
                guidance_scale=g_scale,
                width=gen_w,
                height=gen_h,
                callback_on_step_end=_step_cb,
            )
            if neg_prompt:
                pipe_kwargs["negative_prompt"] = neg_prompt
            result = self.pipe(**pipe_kwargs)
            pil_img = result.images[0]
            if (pil_img.width, pil_img.height) != (target_w, target_h):
                pil_img = pil_img.resize((target_w, target_h), Image.Resampling.LANCZOS)
                pil_img = pil_img.filter(ImageFilter.UnsharpMask(radius=1.0, percent=85, threshold=2))
            if watermark:
                pil_img = _apply_nan_ai_watermark(pil_img)
            self.gen_progress = 100
            self.gen_stage = "Done"
            buf = io.BytesIO()
            pil_img.save(buf, format="PNG")
            data_url = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
            return {
                "prompt": prompt,
                "scene": f"diffusers ({get_display_model_name(self.model_id)})",
                "width": pil_img.width,
                "height": pil_img.height,
                "backend": "pytorch-diffusers",
                "epochs": steps,
                "dataUrl": data_url,
            }
        finally:
            self.gen_active = False
            if self.gen_cancelled:
                import gc
                gc.collect()
                if torch.cuda.is_available():
                    torch.cuda.empty_cache()

