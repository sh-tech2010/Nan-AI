"""
Nan AI - PyTorch Video + Audio (MP4) Generator
Uses ByteDance/AnimateDiff-Lightning + Lykon/dreamshaper-8 (when cached/available)
for genuine multi-frame AI video diffusion with optical-flow frame interpolation,
falling back cleanly to Diffusers anchor + OpenCV/PyTorch motion or tensor shaders,
paired with 44.1kHz PyTorch-synthesized audio and muxed into MP4 via ffmpeg.
"""

import base64
import gc
import io
import math
import os
import subprocess
import tempfile
import wave
from typing import Dict, List, Optional

import torch

from image_gen_pytorch import PyTorchImageGenerator, _apply_nan_ai_watermark


def _smooth_noise(n_samples: int, kernel: int = 85) -> torch.Tensor:
    """Create warm low-pass filtered noise (surf/wind/rain) without harsh hiss."""
    raw = torch.randn(1, 1, n_samples)
    pad = kernel // 2
    s1 = torch.nn.functional.avg_pool1d(raw, kernel_size=kernel, stride=1, padding=pad)
    s2 = torch.nn.functional.avg_pool1d(
        s1, kernel_size=max(5, kernel // 3), stride=1, padding=max(5, kernel // 3) // 2
    )
    return s2.view(-1)[:n_samples]


def synthesize_audio_wav(prompt: str, duration_sec: float = 4.0, sample_rate: int = 44100) -> bytes:
    """Synthesize warm, prompt-matched 16-bit PCM WAV audio using PyTorch tensors."""
    lower = str(prompt or "").lower()
    n_samples = int(duration_sec * sample_rate)
    t = torch.linspace(0.0, duration_sec, n_samples, dtype=torch.float32)

    fade_n = min(n_samples // 4, int(0.45 * sample_rate))
    env = torch.ones(n_samples, dtype=torch.float32)
    if fade_n > 0:
        env[:fade_n] = torch.linspace(0.0, 1.0, fade_n)
        env[-fade_n:] = torch.linspace(1.0, 0.0, fade_n)

    if any(k in lower for k in ("ocean", "sea", "wave", "waterfall", "rain", "storm", "river", "beach", "lake")):
        surf = _smooth_noise(n_samples, kernel=115) * 2.2
        swell = 0.50 + 0.50 * torch.sin(2.0 * math.pi * 0.28 * t - 0.6)
        warm_pad = 0.06 * torch.sin(2.0 * math.pi * 146.83 * t) + 0.04 * torch.sin(2.0 * math.pi * 220.0 * t)
        wave_sig = surf * swell + warm_pad
        if "rain" in lower:
            patter = _smooth_noise(n_samples, kernel=21) * 0.65
            wave_sig = wave_sig * 0.65 + patter
        if "storm" in lower or "thunder" in lower:
            rumble = 0.25 * torch.sin(2.0 * math.pi * 52.0 * t) * (0.5 + 0.5 * torch.sin(2.0 * math.pi * 0.45 * t))
            wave_sig = wave_sig + rumble
    elif any(k in lower for k in ("volcano", "lava", "fire", "dragon")):
        rumble = 0.35 * torch.sin(2.0 * math.pi * 55.0 * t) + 0.20 * torch.sin(2.0 * math.pi * 82.5 * t)
        crackle = (torch.rand(n_samples) > 0.996).float() * (_smooth_noise(n_samples, kernel=9) * 1.4)
        wave_sig = rumble * (0.7 + 0.3 * torch.sin(2.0 * math.pi * 0.65 * t)) + crackle
    elif any(k in lower for k in ("space", "solar", "galaxy", "nebula", "cyberpunk", "city", "aurora", "night")):
        freqs = [130.81, 196.00, 261.63, 293.66, 329.63]
        pad = torch.zeros(n_samples)
        for idx, f in enumerate(freqs):
            lfo = 0.75 + 0.25 * torch.sin(2.0 * math.pi * (0.20 + idx * 0.08) * t)
            detune = 0.5 * (torch.sin(2.0 * math.pi * f * t) + torch.sin(2.0 * math.pi * (f * 1.003) * t))
            pad = pad + (0.28 / len(freqs)) * detune * lfo
        wave_sig = pad
    else:
        half = n_samples // 2
        f1 = [174.61, 220.00, 261.63, 329.63]
        f2 = [196.00, 246.94, 293.66, 329.63]
        pad = torch.zeros(n_samples)
        for f in f1:
            pad[:half] += 0.085 * torch.sin(2.0 * math.pi * f * t[:half])
        for f in f2:
            pad[half:] += 0.085 * torch.sin(2.0 * math.pi * f * t[half:])
        breeze = _smooth_noise(n_samples, kernel=135) * 0.45
        wave_sig = pad + breeze

    sig = torch.clamp(wave_sig * env, -0.92, 0.92)
    pcm = (sig * 32767.0).to(torch.int16).cpu()
    pcm_bytes = bytes(
        pcm.numpy().tobytes()
        if hasattr(pcm, "numpy")
        else b"".join(int(v).to_bytes(2, "little", signed=True) for v in pcm.tolist())
    )

    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    return buf.getvalue()


def _interpolate_frames_optical_flow(pil_frames: List, factor: int = 2) -> List:
    """Smoothly interpolate AI keyframes with dense Farneback optical flow (no ghosting)."""
    if len(pil_frames) < 2 or factor <= 1:
        return pil_frames
    import cv2
    import numpy as np
    from PIL import Image

    out_frames = []
    h, w = pil_frames[0].height, pil_frames[0].width
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    for idx in range(len(pil_frames) - 1):
        f0 = np.array(pil_frames[idx])
        f1 = np.array(pil_frames[idx + 1])
        out_frames.append(pil_frames[idx])

        g0 = cv2.cvtColor(f0, cv2.COLOR_RGB2GRAY)
        g1 = cv2.cvtColor(f1, cv2.COLOR_RGB2GRAY)
        flow_fwd = cv2.calcOpticalFlowFarneback(g0, g1, None, 0.5, 3, 15, 3, 5, 1.2, 0)
        flow_bwd = cv2.calcOpticalFlowFarneback(g1, g0, None, 0.5, 3, 15, 3, 5, 1.2, 0)

        for step in range(1, factor):
            alpha = step / float(factor)
            w0 = cv2.remap(
                f0,
                np.clip(xx - flow_fwd[:, :, 0] * alpha, 0, w - 1),
                np.clip(yy - flow_fwd[:, :, 1] * alpha, 0, h - 1),
                cv2.INTER_LINEAR,
                borderMode=cv2.BORDER_REFLECT_101,
            )
            w1 = cv2.remap(
                f1,
                np.clip(xx - flow_bwd[:, :, 0] * (1.0 - alpha), 0, w - 1),
                np.clip(yy - flow_bwd[:, :, 1] * (1.0 - alpha), 0, h - 1),
                cv2.INTER_LINEAR,
                borderMode=cv2.BORDER_REFLECT_101,
            )
            blended = cv2.addWeighted(w0, 1.0 - alpha, w1, alpha, 0)
            out_frames.append(Image.fromarray(blended))

    out_frames.append(pil_frames[-1])
    return out_frames


def _animate_frame_np(base_rgb, prompt: str, prog: float, time_sec: float):
    """Apply smooth sub-pixel camera motion + scene-matched water/atmosphere animation without ghosting."""
    import cv2
    import numpy as np

    h, w = base_rgb.shape[:2]
    lower = str(prompt or "").lower()

    zoom = 1.0 + 0.06 * (0.5 - 0.5 * math.cos(math.pi * prog))
    pan_x = w * 0.015 * math.sin(2.0 * math.pi * prog * 0.5)
    pan_y = h * 0.010 * (0.5 - 0.5 * math.cos(math.pi * prog))

    cx, cy = w * 0.5, h * 0.5
    M = np.array(
        [
            [zoom, 0.0, cx * (1.0 - zoom) + pan_x],
            [0.0, zoom, cy * (1.0 - zoom) + pan_y],
        ],
        dtype=np.float32,
    )
    frame = cv2.warpAffine(base_rgb, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101)

    if any(k in lower for k in ("ocean", "sea", "wave", "lake", "river", "water", "beach", "sunset", "sunrise")):
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        horizon = int(h * 0.50)
        water_mask = np.clip((yy - horizon) / max(1.0, float(h - horizon)), 0.0, 1.0)
        ripple_x = np.sin(yy * 0.14 - time_sec * 4.2 + xx * 0.02) * 2.8 * (water_mask ** 1.15)
        ripple_y = np.cos(yy * 0.18 - time_sec * 3.4) * 1.4 * (water_mask ** 1.2)
        map_x = np.clip(xx + ripple_x, 0, w - 1)
        map_y = np.clip(yy + ripple_y, 0, h - 1)
        frame = cv2.remap(frame, map_x, map_y, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)

    out = frame.astype(np.float32)
    if "rain" in lower or "storm" in lower:
        overlay = np.zeros_like(out)
        rng = np.random.default_rng(42)
        n_drops = 90
        xs = (rng.integers(0, w, n_drops) + int(time_sec * 95)) % w
        ys = (rng.integers(0, h, n_drops) + int(time_sec * 460)) % h
        for rx, ry in zip(xs, ys):
            cv2.line(overlay, (int(rx), int(ry)), (int(rx - 4), int(ry + 16)), (200, 220, 255), 1, cv2.LINE_AA)
        out = np.clip(out + overlay * 0.35, 0, 255)
    elif "snow" in lower or "winter" in lower:
        overlay = np.zeros_like(out)
        rng = np.random.default_rng(99)
        n_flakes = 75
        xs = (rng.integers(0, w, n_flakes) + (np.sin(time_sec * 1.8 + np.arange(n_flakes)) * 18).astype(int)) % w
        ys = (rng.integers(0, h, n_flakes) + int(time_sec * 65)) % h
        for fx, fy in zip(xs, ys):
            cv2.circle(overlay, (int(fx), int(fy)), 2, (245, 250, 255), -1, cv2.LINE_AA)
        out = np.clip(out + overlay * 0.55, 0, 255)
    elif any(k in lower for k in ("fire", "volcano", "lava", "space", "galaxy", "aurora", "forest")):
        overlay = np.zeros_like(out)
        rng = np.random.default_rng(7)
        n_pts = 40
        xs = (rng.integers(0, w, n_pts) + (np.sin(time_sec * 1.3 + np.arange(n_pts)) * 14).astype(int)) % w
        ys = (rng.integers(0, h, n_pts) - int(time_sec * 32)) % h
        col = (255, 175, 85) if any(k in lower for k in ("fire", "volcano", "lava")) else (210, 240, 255)
        for px, py in zip(xs, ys):
            cv2.circle(overlay, (int(px), int(py)), 2, col, -1, cv2.LINE_AA)
        out = np.clip(out + overlay * 0.45, 0, 255)

    return out.astype(np.uint8)


class PyTorchVideoGenerator:
    def __init__(self, image_gen: Optional[PyTorchImageGenerator] = None):
        self.image_gen = image_gen or PyTorchImageGenerator(epochs=16)
        self._anim_pipe = None
        self._anim_base_model = None
        self.generating = False
        self.progress = 0
        self.stage = "Idle"

    def get_status(self) -> Dict[str, object]:
        return {
            "generating": self.generating,
            "progress": self.progress,
            "stage": self.stage,
            "animateDiffLoaded": self._anim_pipe is not None,
        }

    def _has_animatediff_cache(self) -> bool:
        hub = os.path.expanduser("~/.cache/huggingface/hub")
        ad_dir = os.path.join(hub, "models--ByteDance--AnimateDiff-Lightning")
        if not os.path.isdir(ad_dir):
            return False
        for _, _, files in os.walk(ad_dir):
            if "animatediff_lightning_4step_diffusers.safetensors" in files:
                return True
        return False

    def _load_animatediff(self):
        if self._anim_pipe is not None:
            return self._anim_pipe
        if not self._has_animatediff_cache():
            return None

        from diffusers import AnimateDiffPipeline, EulerDiscreteScheduler, MotionAdapter
        from huggingface_hub import hf_hub_download
        from safetensors.torch import load_file

        device = "cuda" if torch.cuda.is_available() else "cpu"
        dtype = torch.float16 if device == "cuda" else torch.float32

        # Prefer DreamShaper 8 if cached, else SD 1.5
        hub = os.path.expanduser("~/.cache/huggingface/hub")
        if os.path.isdir(os.path.join(hub, "models--Lykon--dreamshaper-8")):
            base_model = "Lykon/dreamshaper-8"
        elif os.path.isdir(os.path.join(hub, "models--stable-diffusion-v1-5--stable-diffusion-v1-5")):
            base_model = "stable-diffusion-v1-5/stable-diffusion-v1-5"
        else:
            return None

        ckpt = hf_hub_download(
            "ByteDance/AnimateDiff-Lightning",
            "animatediff_lightning_4step_diffusers.safetensors",
            local_files_only=True,
        )
        adapter = MotionAdapter()
        adapter.load_state_dict(load_file(ckpt, device=device))
        pipe = AnimateDiffPipeline.from_pretrained(
            base_model,
            motion_adapter=adapter,
            torch_dtype=dtype,
            local_files_only=True,
        )
        pipe.scheduler = EulerDiscreteScheduler.from_config(
            pipe.scheduler.config, timestep_spacing="trailing", beta_schedule="linear"
        )
        if hasattr(pipe, "safety_checker"):
            pipe.safety_checker = None
        if hasattr(pipe, "requires_safety_checker"):
            pipe.requires_safety_checker = False
        if hasattr(pipe, "enable_vae_slicing"):
            pipe.enable_vae_slicing()
        if hasattr(pipe, "enable_vae_tiling"):
            pipe.enable_vae_tiling()
        if hasattr(pipe, "enable_attention_slicing"):
            pipe.enable_attention_slicing(1)
        pipe.to(device)
        self._anim_pipe = pipe
        self._anim_base_model = base_model
        return self._anim_pipe

    @torch.no_grad()
    def generate_video(
        self,
        prompt: str,
        width: int = 768,
        height: int = 432,
        fps: int = 24,
        duration_sec: float = 4.0,
        use_animatediff: bool = False,
    ) -> Dict[str, object]:
        import imageio_ffmpeg
        import numpy as np
        from PIL import Image, ImageFilter

        self.generating = True
        self.progress = 5
        self.stage = "Initializing video generator..."
        try:
            ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
            scene_label = "video"
            frame_bytes_list = []
            out_w, out_h = (width // 2) * 2, (height // 2) * 2
            actual_fps = fps

            # 1. Primary: Real AI Video Diffusion via ByteDance/AnimateDiff-Lightning
            anim_pipe = None
            if use_animatediff:
                try:
                    self.progress = 10
                    self.stage = "Loading AnimateDiff-Lightning motion pipeline..."
                    anim_pipe = self._load_animatediff()
                except Exception:
                    anim_pipe = None

            if anim_pipe is not None:
                gen_w, gen_h = 384, 256
                num_frames = 12
                num_steps = 4
                actual_fps = 14
                enhanced_prompt = self.image_gen.diffusers._enhance_prompt(prompt)

                def _step_cb(_pipe, step_idx, _timestep, cb_kwargs):
                    self.progress = 18 + int(55 * ((step_idx + 1) / float(num_steps)))
                    self.stage = f"Generating AI motion frames (step {step_idx + 1}/{num_steps})..."
                    return cb_kwargs

                self.progress = 18
                self.stage = "Generating AI motion frames (step 1/4)..."
                res = anim_pipe(
                    prompt=enhanced_prompt,
                    negative_prompt="bad quality, blurry, distorted, watermark, text, lowres",
                    num_frames=num_frames,
                    guidance_scale=1.0,
                    num_inference_steps=num_steps,
                    width=gen_w,
                    height=gen_h,
                    decode_chunk_size=1,
                    callback_on_step_end=_step_cb,
                )
                raw_frames = [fr.convert("RGB") for fr in res.frames[0]]

                self.progress = 78
                self.stage = "Smoothing motion with optical-flow interpolation..."
                smooth_frames = _interpolate_frames_optical_flow(raw_frames, factor=2)
                out_w, out_h = 768, 512
                scene_label = f"AnimateDiff-Lightning ({(self._anim_base_model or '').split('/')[-1]})"

                for idx, fr in enumerate(smooth_frames):
                    up = fr.resize((out_w, out_h), Image.Resampling.LANCZOS)
                    up = up.filter(ImageFilter.UnsharpMask(radius=0.9, percent=75, threshold=2))
                    up = _apply_nan_ai_watermark(up)
                    frame_bytes_list.append(up.tobytes())
                    self.progress = 80 + int(10 * ((idx + 1) / max(1, len(smooth_frames))))

            # 2. Secondary: Diffusers anchor + OpenCV sub-pixel motion
            elif self.image_gen.diffusers.pipe is not None:
                self.progress = 20
                self.stage = "Generating Diffusers anchor frame..."
                frames_count = max(24, int(round(fps * duration_sec)))
                base = self.image_gen.diffusers.generate(
                    prompt, steps=4, width=out_w, height=out_h, watermark=False
                )
                scene_label = f"video ({base['scene']})"
                b64 = base["dataUrl"].split(",", 1)[1]
                anchor = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
                out_w = (anchor.width // 2) * 2
                out_h = (anchor.height // 2) * 2
                anchor = anchor.resize((out_w, out_h), Image.Resampling.LANCZOS)
                anchor_np = np.array(anchor)

                for i in range(frames_count):
                    prog = i / max(1, frames_count - 1)
                    t_sec = i / float(fps)
                    anim_np = _animate_frame_np(anchor_np, prompt, prog, t_sec)
                    fr = _apply_nan_ai_watermark(Image.fromarray(anim_np))
                    frame_bytes_list.append(fr.tobytes())

            # 3. Fallback: PyTorch Tensor Shader Animation
            else:
                self.progress = 25
                self.stage = "Rendering PyTorch tensor motion frames..."
                frames_count = max(24, int(round(fps * duration_sec)))
                out_w = (min(width, 640) // 2) * 2
                out_h = (min(height, 360) // 2) * 2
                if width == height:
                    out_w, out_h = 512, 512
                for i in range(frames_count):
                    phase = (2.0 * math.pi * i) / frames_count
                    uint8_img, scene, rw, rh = self.image_gen._render_tensor(
                        prompt, width=out_w, height=out_h, phase_offset=phase * 0.55
                    )
                    scene_label = f"video ({scene})"
                    raw_bytes = bytes(uint8_img.contiguous().cpu().reshape(-1).tolist())
                    fr = _apply_nan_ai_watermark(Image.frombytes("RGB", (rw, rh), raw_bytes))
                    frame_bytes_list.append(fr.tobytes())

            actual_duration = len(frame_bytes_list) / float(actual_fps)
            self.progress = 92
            self.stage = "Synthesizing audio & encoding MP4..."
            wav_bytes = synthesize_audio_wav(prompt, duration_sec=actual_duration)

            with tempfile.TemporaryDirectory() as tmp:
                wav_path = os.path.join(tmp, "audio.wav")
                mp4_path = os.path.join(tmp, "out.mp4")
                with open(wav_path, "wb") as f:
                    f.write(wav_bytes)

                cmd = [
                    ffmpeg_exe,
                    "-y",
                    "-f", "rawvideo",
                    "-vcodec", "rawvideo",
                    "-pix_fmt", "rgb24",
                    "-s", f"{out_w}x{out_h}",
                    "-r", str(actual_fps),
                    "-i", "-",
                    "-i", wav_path,
                    "-c:v", "libx264",
                    "-pix_fmt", "yuv420p",
                    "-crf", "18",
                    "-preset", "fast",
                    "-c:a", "aac",
                    "-b:a", "192k",
                    "-shortest",
                    "-movflags", "+faststart",
                    mp4_path,
                ]
                proc = subprocess.Popen(
                    cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE
                )
                _, err = proc.communicate(input=b"".join(frame_bytes_list))
                if proc.returncode != 0 or not os.path.exists(mp4_path):
                    raise RuntimeError(f"ffmpeg mux failed: {err.decode('utf-8', errors='ignore')[-300:]}")

                with open(mp4_path, "rb") as f:
                    mp4_bytes = f.read()

            self.progress = 100
            self.stage = "Done"
            data_url = "data:video/mp4;base64," + base64.b64encode(mp4_bytes).decode("ascii")
            return {
                "prompt": prompt,
                "scene": scene_label,
                "width": out_w,
                "height": out_h,
                "frames": len(frame_bytes_list),
                "fps": actual_fps,
                "durationSec": round(actual_duration, 2),
                "hasAudio": True,
                "backend": "pytorch-video-audio",
                "dataUrl": data_url,
            }
        finally:
            self.generating = False
            gc.collect()
