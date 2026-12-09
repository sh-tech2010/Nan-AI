"""
Nan AI - Identity-Preserving Local Face Swap Engine
Uses InsightFace (buffalo_l + inswapper_128.onnx) to swap the exact source face
onto a target image without altering the source face's identity, with OpenCV
seamless-clone fallback if offline.
"""

import base64
import io
import math
import os
import subprocess
import tempfile
import time
import urllib.request
import uuid
from typing import Dict, Optional, Tuple

from PIL import Image, ImageFilter

from image_gen_pytorch import _apply_nan_ai_watermark


MODELS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "models")
OUTPUTS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "outputs")
INSWAPPER_PATH = os.path.join(MODELS_DIR, "inswapper_128.onnx")
GFPGAN_PATH = os.path.join(MODELS_DIR, "gfpgan_1.4.onnx")
REALESRGAN_PATH = os.path.join(MODELS_DIR, "real_esrgan_x2.onnx")
GFPGAN_URL = "https://huggingface.co/facefusion/models-3.0.0/resolve/main/gfpgan_1.4.onnx"
REALESRGAN_URL = "https://huggingface.co/facefusion/models-3.0.0/resolve/main/real_esrgan_x2.onnx"
INSWAPPER_URLS = [
    "https://huggingface.co/ezioruan/inswapper_128.onnx/resolve/main/inswapper_128.onnx",
    "https://huggingface.co/spaces/facefusion/models/resolve/main/inswapper_128.onnx",
]


def _decode_data_url(data_url: str) -> Image.Image:
    b64 = data_url.split(",", 1)[1] if "," in data_url else data_url
    return Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")


def _encode_png_data_url(pil_img: Image.Image) -> str:
    buf = io.BytesIO()
    pil_img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def _largest_face(faces):
    if not faces:
        return None
    return max(
        faces,
        key=lambda f: max(1.0, float((f.bbox[2] - f.bbox[0]) * (f.bbox[3] - f.bbox[1]))),
    )


class PyTorchFaceSwapper:
    def __init__(self):
        self._face_app = None
        self._fast_det_app = None
        self._swapper = None
        self._gfpgan = None
        self._realesrgan = None
        self.progress = 0
        self.stage = "Idle"
        self.swapping = False
        self.eta_seconds: Optional[int] = None
        self.last_result: Optional[Dict[str, object]] = None
        self.last_error: Optional[str] = None

    def get_status(self) -> Dict[str, object]:
        return {
            "swapping": self.swapping,
            "progress": self.progress,
            "stage": self.stage,
            "etaSeconds": self.eta_seconds,
            "result": None if self.swapping else self.last_result,
            "error": self.last_error,
        }

    def start_video_job(
        self,
        source_image_data_url: str,
        target_video_data_url: str,
        max_frames: int = 0,
        max_seconds: float = 0.0,
        fast_mode: bool = True,
        restore_face: bool = False,
    ) -> Dict[str, object]:
        import threading

        self.last_result = None
        self.last_error = None
        self.swapping = True
        self.progress = 5
        self.stage = "Starting video face swap..."

        def _worker():
            try:
                res = self.swap_face_video(
                    source_image_data_url,
                    target_video_data_url,
                    max_frames=max_frames,
                    max_seconds=max_seconds,
                    fast_mode=fast_mode,
                    restore_face=restore_face,
                )
                self.last_result = res
            except Exception as exc:
                self.last_error = str(exc)
            finally:
                self.swapping = False

        threading.Thread(target=_worker, daemon=True).start()
        return {"started": True}

    def _ensure_inswapper(self) -> Optional[str]:
        if os.path.exists(INSWAPPER_PATH) and os.path.getsize(INSWAPPER_PATH) > 10_000_000:
            return INSWAPPER_PATH
        os.makedirs(MODELS_DIR, exist_ok=True)
        for url in INSWAPPER_URLS:
            try:
                tmp_path = INSWAPPER_PATH + ".tmp"
                urllib.request.urlretrieve(url, tmp_path)
                if os.path.exists(tmp_path) and os.path.getsize(tmp_path) > 10_000_000:
                    os.replace(tmp_path, INSWAPPER_PATH)
                    return INSWAPPER_PATH
            except Exception:
                continue
        return None

    def _load_insightface(self) -> Tuple[object, Optional[object]]:
        if self._face_app is None:
            from insightface.app import FaceAnalysis

            app = FaceAnalysis(name="buffalo_l", providers=["CPUExecutionProvider"])
            app.prepare(ctx_id=-1, det_size=(640, 640))
            self._face_app = app
        if self._swapper is None:
            model_path = self._ensure_inswapper()
            if model_path:
                import insightface

                self._swapper = insightface.model_zoo.get_model(
                    model_path, providers=["CPUExecutionProvider"]
                )
        return self._face_app, self._swapper

    def _load_fast_detector(self):
        if self._fast_det_app is None:
            from insightface.app import FaceAnalysis

            det_app = FaceAnalysis(
                name="buffalo_l",
                allowed_modules=["detection"],
                providers=["CPUExecutionProvider"],
            )
            det_app.prepare(ctx_id=-1, det_size=(480, 480))
            self._fast_det_app = det_app
        return self._fast_det_app

    def _load_gfpgan(self):
        if self._gfpgan is not None:
            return self._gfpgan
        if not os.path.exists(GFPGAN_PATH) or os.path.getsize(GFPGAN_PATH) < 50_000_000:
            try:
                os.makedirs(MODELS_DIR, exist_ok=True)
                tmp_p = GFPGAN_PATH + ".tmp"
                urllib.request.urlretrieve(GFPGAN_URL, tmp_p)
                if os.path.exists(tmp_p) and os.path.getsize(tmp_p) > 50_000_000:
                    os.replace(tmp_p, GFPGAN_PATH)
            except Exception:
                return None
        if os.path.exists(GFPGAN_PATH) and os.path.getsize(GFPGAN_PATH) > 50_000_000:
            import onnxruntime as ort

            self._gfpgan = ort.InferenceSession(GFPGAN_PATH, providers=["CPUExecutionProvider"])
        return self._gfpgan

    def _load_realesrgan(self):
        if self._realesrgan is not None:
            return self._realesrgan
        if not os.path.exists(REALESRGAN_PATH) or os.path.getsize(REALESRGAN_PATH) < 10_000_000:
            try:
                os.makedirs(MODELS_DIR, exist_ok=True)
                tmp_p = REALESRGAN_PATH + ".tmp"
                urllib.request.urlretrieve(REALESRGAN_URL, tmp_p)
                if os.path.exists(tmp_p) and os.path.getsize(tmp_p) > 10_000_000:
                    os.replace(tmp_p, REALESRGAN_PATH)
            except Exception:
                return None
        if os.path.exists(REALESRGAN_PATH) and os.path.getsize(REALESRGAN_PATH) > 10_000_000:
            import onnxruntime as ort

            self._realesrgan = ort.InferenceSession(REALESRGAN_PATH, providers=["CPUExecutionProvider"])
        return self._realesrgan

    def _enhance_full_image(self, bgr_img, tile_size: int = 256, pad: int = 16):
        import cv2
        import numpy as np

        sess = self._load_realesrgan()
        if sess is None:
            return bgr_img

        # Cap input max dimension to 1024px so 2x output is up to 2048px and fast on CPU
        h, w = bgr_img.shape[:2]
        if max(h, w) > 1024:
            scale_in = 1024.0 / max(h, w)
            bgr_img = cv2.resize(
                bgr_img, (max(64, int(w * scale_in)), max(64, int(h * scale_in))), interpolation=cv2.INTER_AREA
            )
            h, w = bgr_img.shape[:2]

        rgb = cv2.cvtColor(bgr_img, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
        out_img = np.zeros((h * 2, w * 2, 3), dtype=np.float32)
        in_name = sess.get_inputs()[0].name

        tiles_x = math.ceil(w / tile_size)
        tiles_y = math.ceil(h / tile_size)
        for ty in range(tiles_y):
            for tx in range(tiles_x):
                x0 = tx * tile_size
                y0 = ty * tile_size
                x1 = min(x0 + tile_size, w)
                y1 = min(y0 + tile_size, h)

                ix0 = max(0, x0 - pad)
                iy0 = max(0, y0 - pad)
                ix1 = min(w, x1 + pad)
                iy1 = min(h, y1 + pad)

                tile = rgb[iy0:iy1, ix0:ix1]
                inp = np.transpose(tile, (2, 0, 1))[None, ...].astype(np.float32)
                pred = sess.run(None, {in_name: inp})[0][0]
                pred = np.clip(np.transpose(pred, (1, 2, 0)), 0.0, 1.0)

                ox0 = (x0 - ix0) * 2
                oy0 = (y0 - iy0) * 2
                ox1 = ox0 + (x1 - x0) * 2
                oy1 = oy0 + (y1 - y0) * 2
                out_img[y0 * 2 : y1 * 2, x0 * 2 : x1 * 2] = pred[oy0:oy1, ox0:ox1]

        out_rgb = np.clip(out_img * 255.0, 0, 255).astype(np.uint8)
        return cv2.cvtColor(out_rgb, cv2.COLOR_RGB2BGR)

    def enhance_pil_image(
        self, pil_img: Image.Image, restore_faces: bool = True, upscale_2x: bool = True
    ) -> Image.Image:
        import cv2
        import numpy as np
        from insightface.utils import face_align

        bgr = cv2.cvtColor(np.array(pil_img.convert("RGB")), cv2.COLOR_RGB2BGR)
        if restore_faces:
            try:
                det = self._load_fast_detector()
                faces = det.get(bgr)
                if faces:
                    h_out, w_out = bgr.shape[:2]
                    for face in faces[:3]:
                        crop_512, M_512 = face_align.norm_crop2(bgr, face.kps, 512)
                        restored_512 = self._restore_face_512(crop_512, blend=0.75)
                        mask = np.zeros((512, 512), dtype=np.float32)
                        cv2.ellipse(mask, (256, 260), (190, 220), 0, 0, 360, 1.0, -1)
                        mask = cv2.GaussianBlur(mask, (51, 51), 0)
                        IM = cv2.invertAffineTransform(M_512)
                        warped = cv2.warpAffine(
                            restored_512, IM, (w_out, h_out), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT_101
                        )
                        wmask = cv2.warpAffine(mask, IM, (w_out, h_out), flags=cv2.INTER_LINEAR, borderValue=0.0)[..., None]
                        bgr = np.clip(wmask * warped.astype(np.float32) + (1.0 - wmask) * bgr.astype(np.float32), 0, 255).astype(np.uint8)
            except Exception:
                pass
        if upscale_2x:
            try:
                bgr = self._enhance_full_image(bgr)
            except Exception:
                pass
        return Image.fromarray(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))

    def _color_match_lab(self, src_bgr, ref_bgr, strength: float = 0.55):
        import cv2
        import numpy as np

        src_lab = cv2.cvtColor(src_bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
        ref_lab = cv2.cvtColor(ref_bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
        # Sample inner face region (avoid border hair/background)
        h, w = src_lab.shape[:2]
        y0, y1 = int(h * 0.2), int(h * 0.85)
        x0, x1 = int(w * 0.2), int(w * 0.8)
        s_roi = src_lab[y0:y1, x0:x1]
        r_roi = ref_lab[y0:y1, x0:x1]
        matched = src_lab.copy()
        for c in range(3):
            s_mean, s_std = float(s_roi[:, :, c].mean()), max(1.0, float(s_roi[:, :, c].std()))
            r_mean, r_std = float(r_roi[:, :, c].mean()), max(1.0, float(r_roi[:, :, c].std()))
            adj = (src_lab[:, :, c] - s_mean) * (r_std / s_std) + r_mean
            matched[:, :, c] = (1.0 - strength) * src_lab[:, :, c] + strength * adj
        matched = np.clip(matched, 0, 255).astype(np.uint8)
        return cv2.cvtColor(matched, cv2.COLOR_LAB2BGR)

    def _restore_face_512(self, face_bgr_512, blend: float = 0.78):
        import cv2
        import numpy as np

        sess = self._load_gfpgan()
        if sess is None:
            return face_bgr_512
        rgb = cv2.cvtColor(face_bgr_512, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
        inp = (rgb - 0.5) / 0.5
        inp = np.transpose(inp, (2, 0, 1))[None, ...].astype(np.float32)
        in_name = sess.get_inputs()[0].name
        out = sess.run(None, {in_name: inp})[0][0]
        out = np.clip((np.transpose(out, (1, 2, 0)) * 0.5 + 0.5) * 255.0, 0, 255).astype(np.uint8)
        restored_bgr = cv2.cvtColor(out, cv2.COLOR_RGB2BGR)
        return cv2.addWeighted(restored_bgr, blend, face_bgr_512, 1.0 - blend, 0)

    def _high_quality_swap_frame(self, tgt_bgr, tgt_face, src_face, swapper, restore: bool = True):
        import cv2
        import numpy as np
        from insightface.utils import face_align

        bgr_fake, M = swapper.get(tgt_bgr, tgt_face, src_face, paste_back=False)
        aimg, _ = face_align.norm_crop2(tgt_bgr, tgt_face.kps, 128)
        bgr_fake = self._color_match_lab(bgr_fake, aimg, strength=0.55)

        if restore:
            face_512 = cv2.resize(bgr_fake, (512, 512), interpolation=cv2.INTER_LANCZOS4)
            face_512 = self._restore_face_512(face_512, blend=0.80)
            M_paste = M * 4.0
            sz = 512
        else:
            face_512 = bgr_fake
            M_paste = M
            sz = 128

        # Soft elliptical inner-face mask so hair/ears/jawline blend seamlessly
        mask = np.zeros((sz, sz), dtype=np.float32)
        cv2.ellipse(
            mask,
            (sz // 2, int(sz * 0.51)),
            (int(sz * 0.37), int(sz * 0.43)),
            0,
            0,
            360,
            1.0,
            -1,
        )
        k = max(15, (sz // 10) | 1)
        mask = cv2.GaussianBlur(mask, (k, k), 0)

        IM = cv2.invertAffineTransform(M_paste)
        h_out, w_out = tgt_bgr.shape[:2]
        warped_face = cv2.warpAffine(
            face_512, IM, (w_out, h_out), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT_101
        )
        warped_mask = cv2.warpAffine(
            mask, IM, (w_out, h_out), flags=cv2.INTER_LINEAR, borderValue=0.0
        )[..., None]

        merged = warped_mask * warped_face.astype(np.float32) + (1.0 - warped_mask) * tgt_bgr.astype(np.float32)
        return np.clip(merged, 0, 255).astype(np.uint8)

    def _opencv_fallback_swap(self, src_bgr, tgt_bgr):
        import cv2
        import numpy as np

        cascade_path = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
        detector = cv2.CascadeClassifier(cascade_path)
        src_gray = cv2.cvtColor(src_bgr, cv2.COLOR_BGR2GRAY)
        tgt_gray = cv2.cvtColor(tgt_bgr, cv2.COLOR_BGR2GRAY)
        src_faces = detector.detectMultiScale(src_gray, 1.1, 4, minSize=(40, 40))
        tgt_faces = detector.detectMultiScale(tgt_gray, 1.1, 4, minSize=(40, 40))
        if len(src_faces) == 0:
            raise ValueError("No face detected in the Source Face image.")
        if len(tgt_faces) == 0:
            raise ValueError("No face detected in the Target Image.")

        sx, sy, sw, sh = max(src_faces, key=lambda r: r[2] * r[3])
        tx, ty, tw, th = max(tgt_faces, key=lambda r: r[2] * r[3])

        src_crop = src_bgr[sy : sy + sh, sx : sx + sw]
        resized_src = cv2.resize(src_crop, (tw, th), interpolation=cv2.INTER_LANCZOS4)

        mask = np.zeros((th, tw), dtype=np.uint8)
        cv2.ellipse(mask, (tw // 2, th // 2), (int(tw * 0.42), int(th * 0.48)), 0, 0, 360, 255, -1)
        center = (tx + tw // 2, ty + th // 2)
        blended = cv2.seamlessClone(resized_src, tgt_bgr, mask, center, cv2.NORMAL_CLONE)
        return blended, len(src_faces), len(tgt_faces)

    def swap_face(self, source_image_data_url: str, target_image_data_url: str) -> Dict[str, object]:
        if not source_image_data_url or not target_image_data_url:
            raise ValueError("Both Source Face and Target Image are required.")

        import cv2
        import numpy as np

        self.swapping = True
        self.progress = 10
        self.stage = "Decoding images..."
        try:
            src_pil = _decode_data_url(source_image_data_url)
            tgt_pil = _decode_data_url(target_image_data_url)

            src_bgr = cv2.cvtColor(np.array(src_pil), cv2.COLOR_RGB2BGR)
            tgt_bgr = cv2.cvtColor(np.array(tgt_pil), cv2.COLOR_RGB2BGR)

            backend = "insightface-inswapper"
            src_count = 0
            tgt_count = 0

            try:
                self.progress = 25
                self.stage = "Loading face detector & identity model..."
                app, swapper = self._load_insightface()
                self.progress = 48
                self.stage = "Detecting faces in Source & Target..."
                src_faces = app.get(src_bgr)
                tgt_faces = app.get(tgt_bgr)
                src_count = len(src_faces)
                tgt_count = len(tgt_faces)
                src_face = _largest_face(src_faces)
                tgt_face = _largest_face(tgt_faces)
                if src_face is None:
                    raise ValueError("No face detected in the Source Face image.")
                if tgt_face is None:
                    raise ValueError("No face detected in the Target Image.")
                if swapper is None:
                    raise RuntimeError("inswapper_128.onnx model unavailable")
                self.progress = 68
                self.stage = "Swapping & restoring 512px face detail (GFPGAN)..."
                out_bgr = self._high_quality_swap_frame(tgt_bgr, tgt_face, src_face, swapper, restore=True)
                if self._gfpgan is not None:
                    backend = "insightface-inswapper+gfpgan1.4"
            except ValueError:
                raise
            except Exception:
                self.progress = 65
                self.stage = "Running OpenCV seamless face swap..."
                backend = "opencv-seamless-clone"
                out_bgr, src_count, tgt_count = self._opencv_fallback_swap(src_bgr, tgt_bgr)

            self.progress = 94
            self.stage = "Finishing & applying Nan AI watermark..."
            out_rgb = cv2.cvtColor(out_bgr, cv2.COLOR_BGR2RGB)
            out_pil = Image.fromarray(out_rgb)
            # Subtle crispness pass without changing facial identity
            out_pil = out_pil.filter(ImageFilter.UnsharpMask(radius=0.8, percent=70, threshold=2))
            out_pil = _apply_nan_ai_watermark(out_pil)

            self.progress = 100
            self.stage = "Done"
            return {
                "width": out_pil.width,
                "height": out_pil.height,
                "sourceFaces": src_count,
                "targetFaces": tgt_count,
                "backend": backend,
                "dataUrl": _encode_png_data_url(out_pil),
            }
        finally:
            self.swapping = False

    def swap_face_video(
        self,
        source_image_data_url: str,
        target_video_data_url: str,
        max_frames: int = 0,
        max_seconds: float = 0.0,
        fast_mode: bool = True,
        restore_face: bool = False,
    ) -> Dict[str, object]:
        if not source_image_data_url or not target_video_data_url:
            raise ValueError("Both Source Face and Target Video are required.")

        import cv2
        import imageio_ffmpeg
        import numpy as np

        self.swapping = True
        self.progress = 5
        self.eta_seconds = None
        self.stage = "Decoding source face & target video..."
        try:
            src_pil = _decode_data_url(source_image_data_url)
            src_bgr = cv2.cvtColor(np.array(src_pil), cv2.COLOR_RGB2BGR)

            self.progress = 12
            self.stage = "Loading face detector & identity model..."
            app, swapper = self._load_insightface()
            if swapper is None:
                raise RuntimeError("inswapper_128.onnx model is required for video face swap.")

            src_faces = app.get(src_bgr)
            src_face = _largest_face(src_faces)
            if src_face is None:
                raise ValueError("No face detected in the Source Face image.")

            target_app = self._load_fast_detector() if fast_mode else app

            b64_vid = target_video_data_url.split(",", 1)[1] if "," in target_video_data_url else target_video_data_url
            vid_bytes = base64.b64decode(b64_vid)

            os.makedirs(OUTPUTS_DIR, exist_ok=True)
            out_filename = f"faceswap_{uuid.uuid4().hex[:12]}.mp4"
            out_path = os.path.join(OUTPUTS_DIR, out_filename)

            with tempfile.TemporaryDirectory() as tmp:
                in_path = os.path.join(tmp, "input.mp4")
                raw_path = os.path.join(tmp, "frames.rgb")
                with open(in_path, "wb") as f:
                    f.write(vid_bytes)

                cap = cv2.VideoCapture(in_path)
                if not cap.isOpened():
                    raise ValueError("Could not open the uploaded video file.")

                fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
                if fps <= 1.0 or fps > 60.0:
                    fps = 24.0
                raw_total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)

                limit = max_frames if max_frames and max_frames > 0 else 0
                if max_seconds and max_seconds > 0:
                    sec_limit = max(1, int(round(fps * float(max_seconds))))
                    limit = min(limit, sec_limit) if limit > 0 else sec_limit

                if raw_total > 0 and limit > 0:
                    total = min(raw_total, limit)
                elif raw_total > 0:
                    total = raw_total
                else:
                    total = limit if limit > 0 else 240

                out_w, out_h = 0, 0
                idx = 0
                swapped_frames = 0
                loop_start = time.time()

                with open(raw_path, "wb") as rf:
                    while limit == 0 or idx < limit:
                        ok, frame_bgr = cap.read()
                        if not ok or frame_bgr is None:
                            break
                        h, w = frame_bgr.shape[:2]
                        ew, eh = (w // 2) * 2, (h // 2) * 2
                        if ew != w or eh != h:
                            frame_bgr = cv2.resize(frame_bgr, (ew, eh), interpolation=cv2.INTER_AREA)
                        out_w, out_h = ew, eh

                        tgt_faces = target_app.get(frame_bgr)
                        tgt_face = _largest_face(tgt_faces)
                        if tgt_face is not None:
                            frame_bgr = self._high_quality_swap_frame(
                                frame_bgr, tgt_face, src_face, swapper, restore=restore_face
                            )
                            swapped_frames += 1

                        out_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
                        pil_fr = _apply_nan_ai_watermark(Image.fromarray(out_rgb))
                        rf.write(pil_fr.tobytes())
                        idx += 1

                        elapsed = time.time() - loop_start
                        avg_s = elapsed / max(1, idx)
                        rem_frames = max(0, total - idx)
                        self.eta_seconds = max(1, int(round(avg_s * rem_frames + 2)))
                        self.progress = 15 + int(75 * (idx / max(1, total)))
                        self.stage = f"Swapping frame {idx} / {total}..."

                cap.release()
                if idx == 0:
                    raise ValueError("No frames could be read from the uploaded video.")

                self.progress = 92
                self.eta_seconds = 2
                self.stage = "Encoding MP4 & preserving original audio..."
                ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
                cmd = [
                    ffmpeg_exe,
                    "-y",
                    "-f", "rawvideo",
                    "-vcodec", "rawvideo",
                    "-pix_fmt", "rgb24",
                    "-s", f"{out_w}x{out_h}",
                    "-r", f"{fps:.3f}",
                    "-i", raw_path,
                    "-i", in_path,
                    "-map", "0:v:0",
                    "-map", "1:a?",
                    "-c:v", "libx264",
                    "-pix_fmt", "yuv420p",
                    "-preset", "ultrafast",
                    "-c:a", "aac",
                    "-b:a", "128k",
                    "-shortest",
                    "-movflags", "+faststart",
                    out_path,
                ]
                proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                _, err = proc.communicate()
                if proc.returncode != 0 or not os.path.exists(out_path):
                    raise RuntimeError(f"ffmpeg video mux failed: {err.decode('utf-8', errors='ignore')[-300:]}")

            self.progress = 100
            self.eta_seconds = 0
            self.stage = "Done"
            return {
                "width": out_w,
                "height": out_h,
                "frames": idx,
                "swappedFrames": swapped_frames,
                "fps": round(fps, 2),
                "backend": "insightface-inswapper-video",
                "videoPath": f"/api/video/faceswap/file/{out_filename}",
            }
        finally:
            self.swapping = False


_SHARED_ENHANCER: Optional[PyTorchFaceSwapper] = None


def get_shared_enhancer() -> PyTorchFaceSwapper:
    global _SHARED_ENHANCER
    if _SHARED_ENHANCER is None:
        _SHARED_ENHANCER = PyTorchFaceSwapper()
    return _SHARED_ENHANCER
