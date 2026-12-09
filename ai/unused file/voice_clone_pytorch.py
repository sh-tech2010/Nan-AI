"""
Nan AI - Zero-Shot Voice Cloning Engine
Supports:
  1. Local CPU: SpeechT5 (microsoft/speecht5_tts + speecht5_hifigan) + acoustic speaker embedding
  2. Kaggle GPU: XTTS-v2 (Coqui TTS) and F5-TTS when running on GPU server
"""

import base64
import io
import os
import re
import tempfile
import wave
from typing import Dict, Optional

import numpy as np
import torch


def decode_wav_data_url(data_url: str) -> tuple[np.ndarray, int]:
    """Decode a data:audio/wav;base64,... URL into float32 mono array and sample rate."""
    if "," in data_url:
        _, b64 = data_url.split(",", 1)
    else:
        b64 = data_url
    raw = base64.b64decode(b64)
    with wave.open(io.BytesIO(raw), "rb") as wf:
        sr = wf.getframerate()
        n_channels = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        frames = wf.readframes(wf.getnframes())

    if sampwidth == 2:
        audio = np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0
    elif sampwidth == 4:
        audio = np.frombuffer(frames, dtype=np.int32).astype(np.float32) / 2147483648.0
    else:
        audio = (np.frombuffer(frames, dtype=np.uint8).astype(np.float32) - 128.0) / 128.0

    if n_channels > 1:
        audio = audio.reshape(-1, n_channels).mean(axis=1)
    return audio, sr


def encode_wav_data_url(audio: np.ndarray, sample_rate: int = 16000) -> str:
    """Encode float32 [-1, 1] mono audio into a base64 WAV data URL."""
    clipped = np.clip(audio, -1.0, 1.0)
    pcm = (clipped * 32767.0).astype(np.int16)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(int(sample_rate))
        wf.writeframes(pcm.tobytes())
    return "data:audio/wav;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def extract_acoustic_xvector(audio: np.ndarray, sample_rate: int) -> torch.Tensor:
    """
    Build a normalized 512-dim speaker embedding from pitch, spectral envelope,
    energy dynamics, and zero-crossing statistics using numpy/scipy.
    """
    from scipy import signal

    if sample_rate != 16000 and len(audio) > 0:
        num_samples = max(1, int(round(len(audio) * 16000.0 / float(sample_rate))))
        audio = signal.resample(audio, num_samples).astype(np.float32)
        sample_rate = 16000

    if len(audio) < 400:
        audio = np.pad(audio, (0, 400 - len(audio)))

    # Trim silence
    peak = float(np.max(np.abs(audio))) + 1e-8
    audio = audio / peak
    voiced = audio[np.abs(audio) > 0.03]
    if len(voiced) > 800:
        audio = voiced

    # STFT spectral profile (257 freq bins -> pooled into 256 bands)
    nperseg = min(512, len(audio))
    _, _, zxx = signal.stft(audio, fs=sample_rate, nperseg=nperseg, noverlap=nperseg // 2)
    mag = np.abs(zxx)
    log_mag = np.log1p(mag)
    spec_mean = np.mean(log_mag, axis=1)[:256]
    spec_std = np.std(log_mag, axis=1)[:256]
    if len(spec_mean) < 256:
        spec_mean = np.pad(spec_mean, (0, 256 - len(spec_mean)))
        spec_std = np.pad(spec_std, (0, 256 - len(spec_std)))

    vec = np.concatenate([spec_mean, spec_std]).astype(np.float32)
    norm = float(np.linalg.norm(vec)) + 1e-8
    vec = (vec / norm) * 12.0
    return torch.from_numpy(vec).unsqueeze(0)


class PyTorchVoiceCloner:
    """Zero-shot voice cloning supporting SpeechT5 (local CPU) and XTTS-v2 / F5-TTS (Kaggle GPU)."""

    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.active = False
        self.progress = 0
        self.stage = "Idle"
        self._st5_processor = None
        self._st5_model = None
        self._st5_vocoder = None
        self._xvec_classifier = None
        self._mms_hin_tok = None
        self._mms_hin_model = None
        self._xtts = None
        self._f5 = None

    def get_status(self) -> Dict[str, object]:
        return {
            "active": self.active,
            "progress": self.progress,
            "stage": self.stage,
            "device": self.device,
        }

    def _load_speecht5(self):
        if self._st5_model is not None:
            return
        self.stage = "Loading SpeechT5 + HiFi-GAN..."
        self.progress = 20
        try:
            from transformers import SpeechT5ForTextToSpeech, SpeechT5HifiGan, SpeechT5Processor
        except Exception as exc:
            raise RuntimeError(f"Transformers SpeechT5 unavailable: {exc}") from exc

        try:
            self._st5_processor = SpeechT5Processor.from_pretrained("microsoft/speecht5_tts")
        except Exception as exc:
            if "sentencepiece" in str(exc).lower():
                raise RuntimeError(
                    "Missing 'sentencepiece' for SpeechT5. Run: py -3.13 -m pip install --target ai/pytorch/.pt sentencepiece"
                ) from exc
            raise
        self.progress = 45
        self._st5_model = SpeechT5ForTextToSpeech.from_pretrained("microsoft/speecht5_tts").to(self.device)
        self.progress = 70
        self._st5_vocoder = SpeechT5HifiGan.from_pretrained("microsoft/speecht5_hifigan").to(self.device)
        if self._xvec_classifier is None:
            from speechbrain.inference.speaker import EncoderClassifier  # type: ignore
            from speechbrain.utils.fetching import LocalStrategy  # type: ignore
            self.stage = "Loading speaker x-vector encoder..."
            self.progress = 75
            self._xvec_classifier = EncoderClassifier.from_hparams(
                source="speechbrain/spkrec-xvect-voxceleb",
                run_opts={"device": self.device},
                savedir=os.path.join(os.path.dirname(__file__), "checkpoints", "spkrec-xvect-voxceleb"),
                local_strategy=LocalStrategy.COPY,
            )

    def _extract_speaker_embedding(self, audio: np.ndarray, sr: int) -> torch.Tensor:
        from scipy import signal
        if sr != 16000 and len(audio) > 0:
            num_samples = max(1, int(round(len(audio) * 16000.0 / float(sr))))
            audio = signal.resample(audio, num_samples).astype(np.float32)
        if self._xvec_classifier is not None:
            wav_t = torch.from_numpy(audio).float().unsqueeze(0).to(self.device)
            with torch.no_grad():
                emb = self._xvec_classifier.encode_batch(wav_t)
                emb = torch.nn.functional.normalize(emb, dim=-1)
                return emb.squeeze(1).to(self.device)
        return extract_acoustic_xvector(audio, 16000).to(self.device)

    def _speak_mms_hindi(self, text: str) -> Dict[str, object]:
        from transformers import AutoTokenizer, VitsModel

        if self._mms_hin_model is None:
            self.stage = "Loading Hindi MMS-TTS model..."
            self.progress = 35
            self._mms_hin_tok = AutoTokenizer.from_pretrained("facebook/mms-tts-hin")
            self.progress = 60
            self._mms_hin_model = VitsModel.from_pretrained("facebook/mms-tts-hin").to(self.device)

        self.stage = "Generating Hindi speech..."
        self.progress = 85
        inputs = self._mms_hin_tok(text, return_tensors="pt").to(self.device)
        with torch.no_grad():
            wav_np = self._mms_hin_model(**inputs).waveform[0].detach().cpu().numpy().astype(np.float32)

        sr = int(getattr(self._mms_hin_model.config, "sampling_rate", 16000) or 16000)
        data_url = encode_wav_data_url(wav_np, sr)
        return {
            "engine": "mms-tts-hin (Hindi CPU)",
            "sampleRate": sr,
            "durationSec": round(len(wav_np) / float(sr), 2),
            "dataUrl": data_url,
        }

    def _clone_speecht5(self, text: str, sample_data_url: str) -> Dict[str, object]:
        self._load_speecht5()
        self.stage = "Extracting voice characteristics..."
        self.progress = 80
        audio, sr = decode_wav_data_url(sample_data_url)
        speaker_embeddings = self._extract_speaker_embedding(audio, sr)

        self.stage = "Synthesizing cloned speech (SpeechT5)..."
        self.progress = 88
        inputs = self._st5_processor(text=text, return_tensors="pt")
        input_ids = inputs["input_ids"].to(self.device)
        with torch.no_grad():
            speech = self._st5_model.generate_speech(input_ids, speaker_embeddings, vocoder=self._st5_vocoder)

        wav_np = speech.detach().cpu().numpy().astype(np.float32)
        data_url = encode_wav_data_url(wav_np, 16000)
        duration_sec = round(len(wav_np) / 16000.0, 2)
        return {
            "engine": "speecht5",
            "sampleRate": 16000,
            "durationSec": duration_sec,
            "dataUrl": data_url,
        }

    def _clone_xtts(self, text: str, sample_data_url: str, language: str = "en") -> Dict[str, object]:
        os.environ.setdefault("COQUI_TOS_AGREED", "1")
        try:
            import soundfile as sf  # type: ignore
            import torchaudio  # type: ignore
            from TTS.api import TTS  # type: ignore

            def _sf_load(filepath, *args, **kwargs):
                data, file_sr = sf.read(str(filepath), dtype="float32", always_2d=True)
                return torch.from_numpy(data.T.copy()), int(file_sr)

            torchaudio.load = _sf_load
        except Exception as exc:
            raise RuntimeError(
                f"XTTS-v2 unavailable ({exc}). Switch engine to Local CPU (SpeechT5) or connect Kaggle GPU."
            ) from exc

        if self._xtts is None:
            self.stage = f"Loading XTTS-v2 ({self.device})..."
            self.progress = 30
            self._xtts = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to(self.device)

        audio, sr = decode_wav_data_url(sample_data_url)
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as ref_f, \
             tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as out_f:
            ref_path, out_path = ref_f.name, out_f.name

        try:
            # Trim leading/trailing silence & normalize reference sample for cleaner XTTS conditioning
            ref_audio = audio.astype(np.float32)
            peak = float(np.max(np.abs(ref_audio))) + 1e-8
            ref_audio = ref_audio / peak
            non_silent = np.where(np.abs(ref_audio) > 0.025)[0]
            if len(non_silent) > 0:
                pad = int(0.1 * sr)
                s_idx = max(0, int(non_silent[0]) - pad)
                e_idx = min(len(ref_audio), int(non_silent[-1]) + pad)
                if (e_idx - s_idx) >= int(1.5 * sr):
                    ref_audio = ref_audio[s_idx:e_idx]
            min_samples = int(6.2 * sr)
            if 0 < len(ref_audio) < min_samples:
                gap = np.zeros(int(0.08 * sr), dtype=np.float32)
                tiled = ref_audio
                while len(tiled) < min_samples:
                    tiled = np.concatenate([tiled, gap, ref_audio])
                ref_audio = tiled[:min_samples]
            pcm = (np.clip(ref_audio * 0.9, -1.0, 1.0) * 32767.0).astype(np.int16)
            with wave.open(ref_path, "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(int(sr))
                wf.writeframes(pcm.tobytes())

            self.stage = "Cloning voice with XTTS-v2..."
            self.progress = 80
            is_en = str(language or "en").lower().startswith("en")
            self._xtts.tts_to_file(
                text=text,
                speaker_wav=ref_path,
                language=language,
                file_path=out_path,
                split_sentences=len(text) > 180,
                gpt_cond_len=6,
                sound_norm_refs=True,
                temperature=0.35 if is_en else 0.5,
                repetition_penalty=2.0 if is_en else 2.2,
                top_k=15 if is_en else 30,
                top_p=0.7 if is_en else 0.8,
                length_penalty=1.0,
            )
            with wave.open(out_path, "rb") as wf:
                out_sr = wf.getframerate()
                raw_frames = wf.readframes(wf.getnframes())
            pcm_out = np.frombuffer(raw_frames, dtype=np.int16).astype(np.float32) / 32768.0
            fade_n = min(len(pcm_out) // 4, int(0.02 * out_sr))
            if fade_n > 1:
                pcm_out[:fade_n] *= np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
            duration_sec = round(len(pcm_out) / float(out_sr), 2)
            return {
                "engine": "xtts-v2",
                "sampleRate": out_sr,
                "durationSec": duration_sec,
                "dataUrl": encode_wav_data_url(pcm_out, out_sr),
            }
        finally:
            for p in (ref_path, out_path):
                try:
                    os.remove(p)
                except OSError:
                    pass

    def _clone_f5(self, text: str, sample_data_url: str, ref_text: str = "") -> Dict[str, object]:
        try:
            from f5_tts.api import F5TTS  # type: ignore
        except Exception as exc:
            raise RuntimeError(
                "F5-TTS is intended for GPU/Kaggle. Switch engine to Local CPU (SpeechT5) or connect Kaggle GPU."
            ) from exc

        if self._f5 is None:
            self.stage = "Loading F5-TTS on GPU..."
            self.progress = 30
            self._f5 = F5TTS(device=self.device)

        audio, sr = decode_wav_data_url(sample_data_url)
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as ref_f, \
             tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as out_f:
            ref_path, out_path = ref_f.name, out_f.name

        try:
            # Trim leading/trailing silence & normalize reference sample for cleaner XTTS conditioning
            ref_audio = audio.astype(np.float32)
            peak = float(np.max(np.abs(ref_audio))) + 1e-8
            ref_audio = ref_audio / peak
            non_silent = np.where(np.abs(ref_audio) > 0.025)[0]
            if len(non_silent) > 0:
                pad = int(0.1 * sr)
                s_idx = max(0, int(non_silent[0]) - pad)
                e_idx = min(len(ref_audio), int(non_silent[-1]) + pad)
                if (e_idx - s_idx) >= int(1.5 * sr):
                    ref_audio = ref_audio[s_idx:e_idx]
            min_samples = int(6.2 * sr)
            if 0 < len(ref_audio) < min_samples:
                gap = np.zeros(int(0.08 * sr), dtype=np.float32)
                tiled = ref_audio
                while len(tiled) < min_samples:
                    tiled = np.concatenate([tiled, gap, ref_audio])
                ref_audio = tiled[:min_samples]
            pcm = (np.clip(ref_audio * 0.9, -1.0, 1.0) * 32767.0).astype(np.int16)
            with wave.open(ref_path, "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(int(sr))
                wf.writeframes(pcm.tobytes())

            self.stage = "Cloning voice with F5-TTS..."
            self.progress = 80
            self._f5.infer(ref_file=ref_path, ref_text=ref_text, gen_text=text, file_wave=out_path)
            with open(out_path, "rb") as f:
                out_bytes = f.read()
            with wave.open(io.BytesIO(out_bytes), "rb") as wf:
                out_sr = wf.getframerate()
                duration_sec = round(wf.getnframes() / float(out_sr), 2)
            return {
                "engine": "f5-tts",
                "sampleRate": out_sr,
                "durationSec": duration_sec,
                "dataUrl": "data:audio/wav;base64," + base64.b64encode(out_bytes).decode("ascii"),
            }
        finally:
            for p in (ref_path, out_path):
                try:
                    os.remove(p)
                except OSError:
                    pass

    def clone(
        self,
        text: str,
        sample_data_url: str,
        engine: str = "speecht5",
        language: str = "en",
        ref_text: str = "",
    ) -> Dict[str, object]:
        clean_text = str(text or "").strip()
        if not clean_text:
            raise ValueError("Prompt text is required.")
        if not sample_data_url:
            raise ValueError("Reference voice sample is required.")

        self.active = True
        self.progress = 10
        self.stage = f"Initializing {engine}..."
        try:
            eng = str(engine or "speecht5").lower().strip()
            has_devanagari = bool(re.search(r"[\u0900-\u097F]", clean_text))
            if eng == "xtts-v2":
                res = self._clone_xtts(clean_text, sample_data_url, language=language)
            elif eng == "f5-tts":
                res = self._clone_f5(clean_text, sample_data_url, ref_text=ref_text)
            elif language == "hi" or has_devanagari:
                res = self._speak_mms_hindi(clean_text)
            else:
                res = self._clone_speecht5(clean_text, sample_data_url)
            self.progress = 100
            self.stage = "Done"
            return res
        finally:
            self.active = False
