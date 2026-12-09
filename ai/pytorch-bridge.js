/**
 * Nan AI - PyTorch Backend Bridge
 * Connects the browser UI to the local PyTorch server (http://127.0.0.1:8001).
 * Falls back silently to Nan AI's built-in JS core when the server is offline.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AIPyTorchBridge = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const hasBrowserOrigin =
    typeof window !== 'undefined' &&
    window.location &&
    window.location.protocol !== 'file:';
  const useSameOriginProxy =
    hasBrowserOrigin &&
    (window.location.protocol === 'https:' ||
      window.location.port === '8000' ||
      window.location.port === '');
  const resolvedHost =
    hasBrowserOrigin && window.location.hostname
      ? window.location.hostname
      : '127.0.0.1';
  const BASE_URL = useSameOriginProxy
    ? `${window.location.origin}/pt-api`
    : `http://${resolvedHost}:8001`;

  const REMOTE_STORAGE_KEY = 'nan_ai_remote_backend_url';
  const LLM_MODEL_STORAGE_KEY = 'nan_ai_llm_model';
  const IMG_RESTRICT_STORAGE_KEY = 'nan_ai_img_restrict_nsfw_v1';
  const DEFAULT_LLM_MODEL = 'gemma2-2b-local:latest';

  function getSavedRemoteUrl() {
    try {
      if (typeof localStorage !== 'undefined') {
        return String(localStorage.getItem(REMOTE_STORAGE_KEY) || '').trim().replace(/\/+$/, '');
      }
    } catch (_) {}
    return '';
  }

  function getSavedLlmModel() {
    try {
      if (typeof localStorage !== 'undefined') {
        return String(localStorage.getItem(LLM_MODEL_STORAGE_KEY) || '').trim();
      }
    } catch (_) {}
    return '';
  }

  function getSavedImageRestriction() {
    try {
      if (typeof localStorage !== 'undefined') {
        const val = localStorage.getItem(IMG_RESTRICT_STORAGE_KEY);
        if (val === 'false') return false;
      }
    } catch (_) {}
    return true;
  }

  class PyTorchBridge {
    constructor(baseUrl = null) {
      this.defaultUrl = baseUrl || BASE_URL;
      const saved = getSavedRemoteUrl();
      this.baseUrl = saved || this.defaultUrl;
      this.selectedLlmModel = getSavedLlmModel() || DEFAULT_LLM_MODEL;
      this.restrictNsfwImages = getSavedImageRestriction();
      this.online = false;
      this.localOnline = false;
      this.info = null;
      this._activeAbortController = null;
      this._activeRequestPath = null;
      this._aborted = false;
    }

    cancelActiveRequest() {
      this._aborted = true;
      const activePath = this._activeRequestPath;
      if (this._activeAbortController) {
        try {
          this._activeAbortController.abort();
        } catch (_) {}
        this._activeAbortController = null;
      }
      this._activeRequestPath = null;
      if (activePath === '/api/image/generate' && typeof fetch === 'function') {
        fetch(`${this.baseUrl}/api/image/cancel`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        }).catch(() => {});
      }
    }

    getLlmModel() {
      return this.selectedLlmModel || DEFAULT_LLM_MODEL;
    }

    setLlmModel(model) {
      const clean = String(model || '').trim() || DEFAULT_LLM_MODEL;
      this.selectedLlmModel = clean;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(LLM_MODEL_STORAGE_KEY, clean);
        }
      } catch (_) {}
      return clean;
    }

    getRemoteUrl() {
      return getSavedRemoteUrl();
    }

    setRemoteUrl(url) {
      const clean = String(url || '').trim().replace(/\/+$/, '');
      try {
        if (typeof localStorage !== 'undefined') {
          if (clean) localStorage.setItem(REMOTE_STORAGE_KEY, clean);
          else localStorage.removeItem(REMOTE_STORAGE_KEY);
        }
      } catch (_) {}
      this.baseUrl = clean || this.defaultUrl;
      this.online = false;
      return this.baseUrl;
    }

    async checkHealth() {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3500);
        const model = this.getLlmModel();
        const isHybrid = this.baseUrl !== this.defaultUrl;
        const mainReq = fetch(`${this.baseUrl}/health?model=${encodeURIComponent(model)}`, { signal: ctrl.signal });
        const localReq = isHybrid
          ? fetch(`${this.defaultUrl}/health?model=${encodeURIComponent(model)}`, { signal: ctrl.signal }).catch(() => null)
          : null;
        const res = await mainReq;
        clearTimeout(timer);
        if (!res.ok) {
          this.online = false;
          return null;
        }
        const data = await res.json();
        this.online = data && data.status === 'ok';
        if (isHybrid && localReq) {
          try {
            const lRes = await localReq;
            if (lRes && lRes.ok) {
              const lData = await lRes.json();
              this.localOnline = Boolean(lData && lData.status === 'ok');
              if (this.localOnline) {
                if (Array.isArray(lData.ollamaModels) && lData.ollamaModels.length) {
                  data.ollamaModels = lData.ollamaModels;
                }
                if (lData.ollamaInfo && Object.keys(lData.ollamaInfo).length) {
                  data.ollamaInfo = lData.ollamaInfo;
                }
                if (lData.llmParameters) data.llmParameters = lData.llmParameters;
                if (lData.llmConfig) data.llmConfig = lData.llmConfig;
                data.hybridLocalLlm = true;
              }
            } else {
              this.localOnline = false;
            }
          } catch (_) {
            this.localOnline = false;
          }
        } else {
          this.localOnline = this.online;
        }
        this.info = data;
        return data;
      } catch (_) {
        this.online = false;
        this.localOnline = false;
        return null;
      }
    }

    _llmBaseUrl() {
      return (this.localOnline || this.baseUrl === this.defaultUrl) ? this.defaultUrl : this.baseUrl;
    }

    async getSystemUsage() {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 2000);
        const res = await fetch(`${this.baseUrl}/api/system/usage`, { signal: ctrl.signal });
        clearTimeout(timer);
        if (!res.ok) return null;
        return res.json();
      } catch (_) {
        return null;
      }
    }

    async _post(path, payload, baseUrlOverride = null) {
      const trackAbort =
        path === '/api/llm/generate' ||
        path === '/api/image/generate' ||
        path === '/api/vision/mirage';
      let ctrl = null;
      if (trackAbort && typeof AbortController !== 'undefined') {
        ctrl = new AbortController();
        this._activeAbortController = ctrl;
        this._activeRequestPath = path;
        this._aborted = false;
      }
      try {
        const targetBase = baseUrlOverride || this.baseUrl;
        const res = await fetch(`${targetBase}${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload || {}),
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || `PyTorch API ${path} failed (${res.status})`);
        }
        return res.json();
      } finally {
        if (ctrl && this._activeAbortController === ctrl) {
          this._activeAbortController = null;
          this._activeRequestPath = null;
        }
      }
    }

    async _postStream(path, payload, onToken = null, baseUrlOverride = null) {
      let ctrl = null;
      if (typeof AbortController !== 'undefined') {
        ctrl = new AbortController();
        this._activeAbortController = ctrl;
        this._aborted = false;
      }
      try {
        const targetBase = baseUrlOverride || this.baseUrl;
        const res = await fetch(`${targetBase}${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload || {}),
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || `PyTorch API ${path} failed (${res.status})`);
        }
        if (!res.body || typeof res.body.getReader !== 'function') {
          const data = await res.json();
          if (data && data.reply && typeof onToken === 'function') {
            onToken(data.reply, data.reply);
          }
          return data;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let finalPayload = null;

        const processLine = (rawLine) => {
          const line = rawLine.trim();
          if (!line) return;
          let evt;
          try {
            evt = JSON.parse(line);
          } catch (_) {
            return;
          }
          if (evt.error) {
            throw new Error(evt.error);
          }
          if (typeof evt.token === 'string' && evt.token.length > 0) {
            accumulated += evt.token;
            if (typeof onToken === 'function') {
              onToken(evt.token, accumulated);
            }
          }
          if (evt.done) {
            finalPayload = evt;
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            processLine(line);
          }
        }
        buffer += decoder.decode();
        if (buffer.trim()) {
          processLine(buffer);
        }
        if (finalPayload) return finalPayload;
        return { reply: accumulated.trim(), model: payload && payload.model };
      } finally {
        if (ctrl && this._activeAbortController === ctrl) {
          this._activeAbortController = null;
        }
      }
    }

    async trainLLM(samples, epochs = 10, lr = 0.003) {
      return this._post('/api/llm/train', { samples, epochs, lr }, this._llmBaseUrl());
    }

    async generateLLM(prompt, maxNewTokens = 512, temperature = 0.7, model = null) {
      return this._post('/api/llm/generate', {
        prompt,
        maxNewTokens,
        temperature,
        model: model || this.getLlmModel(),
      }, this._llmBaseUrl());
    }

    async generateLLMStream(prompt, maxNewTokens = 512, temperature = 0.7, model = null, onToken = null) {
      return this._postStream('/api/llm/generate/stream', {
        prompt,
        maxNewTokens,
        temperature,
        model: model || this.getLlmModel(),
      }, onToken, this._llmBaseUrl());
    }

    async rewardSchema(delta, schemaIdx = null) {
      return this._post('/api/schema/reward', { delta, schemaIdx }, this._llmBaseUrl());
    }

    async teachVision(label, pixels, size = 16) {
      return this._post('/api/vision/teach', { label, pixels: Array.from(pixels), size }, this._llmBaseUrl());
    }

    async predictVision(pixels, size = 16) {
      return this._post('/api/vision/predict', { pixels: Array.from(pixels), size }, this._llmBaseUrl());
    }

    async askMirage(imageDataUrl, prompt = '', ocrText = '') {
      return this._post('/api/vision/mirage', {
        imageDataUrl,
        prompt,
        ocrText,
        model: this.getLlmModel(),
      }, this._llmBaseUrl());
    }

    async askMirageStream(imageDataUrl, prompt = '', ocrText = '', onToken = null) {
      return this._postStream('/api/vision/mirage/stream', {
        imageDataUrl,
        prompt,
        ocrText,
        model: this.getLlmModel(),
      }, onToken, this._llmBaseUrl());
    }

    getImageRestriction() {
      return Boolean(this.restrictNsfwImages);
    }

    async setImageRestriction(restrictNsfw) {
      const next = Boolean(restrictNsfw);
      this.restrictNsfwImages = next;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(IMG_RESTRICT_STORAGE_KEY, next ? 'true' : 'false');
        }
      } catch (_) {}
      if (!this.online) return { restrictNsfw: next };
      return this._post('/api/image/restriction', { restrictNsfw: next });
    }

    async generateImage(prompt, width = 512, height = 512) {
      return this._post('/api/image/generate', {
        prompt,
        width,
        height,
        restrictNsfw: this.getImageRestriction(),
      });
    }

    async teachImage(name, description = '') {
      return this._post('/api/image/teach', { name, description });
    }

    async trainImage(epochs = 16) {
      return this._post('/api/image/train', { epochs });
    }

    async loadDiffusers(modelId = null) {
      return this._post('/api/image/diffusers/load', modelId ? { modelId } : {});
    }

    async getImageStatus() {
      const res = await fetch(`${this.baseUrl}/api/image/status`);
      if (!res.ok) return { generating: false, progress: 0, stage: 'Idle' };
      return res.json();
    }

    async getLauncherStatus() {
      try {
        const res = await fetch('/api/launcher/status');
        if (!res.ok) return null;
        return res.json();
      } catch (_) {
        return null;
      }
    }

    async getFaceSwapStatus() {
      const res = await fetch(`${this.baseUrl}/api/image/faceswap/status`);
      if (!res.ok) return { swapping: false, progress: 0, stage: 'Idle' };
      return res.json();
    }

    async swapFace(sourceImageDataUrl, targetImageDataUrl) {
      const res = await fetch(`${this.baseUrl}/api/image/faceswap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceImageDataUrl, targetImageDataUrl }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || 'PyTorch face swap failed');
      }
      return payload;
    }

    async swapFaceVideo(sourceImageDataUrl, targetVideoDataUrl, maxSeconds = 0, fastMode = true, restoreFace = false) {
      const res = await fetch(`${this.baseUrl}/api/video/faceswap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceImageDataUrl,
          targetVideoDataUrl,
          maxSeconds,
          fastMode,
          restoreFace,
          async: true,
        }),
      });
      let payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || 'PyTorch video face swap failed');
      }
      if (payload.started) {
        while (true) {
          await new Promise((r) => setTimeout(r, 1000));
          const st = await this.getFaceSwapStatus().catch(() => null);
          if (!st) continue;
          if (st.error) throw new Error(st.error);
          if (!st.swapping && st.result) {
            payload = st.result;
            break;
          }
        }
      }
      if (payload.videoPath && !payload.dataUrl) {
        payload.videoUrl = `${this.baseUrl}${payload.videoPath}`;
      }
      return payload;
    }

    async enhanceImage(imageDataUrl) {
      const res = await fetch(`${this.baseUrl}/api/image/enhance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || 'Image enhancement failed');
      return payload;
    }

    async watermarkImage(imageDataUrl, text = 'Nan AI') {
      const res = await fetch(`${this.baseUrl}/api/image/watermark`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl, text }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || 'Image watermark failed');
      return payload;
    }

    async watermarkVideo(videoDataUrl, text = 'Nan AI') {
      const res = await fetch(`${this.baseUrl}/api/video/watermark`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoDataUrl, text }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || 'Video watermark failed');
      if (payload.videoPath && !payload.dataUrl) {
        payload.videoUrl = `${this.baseUrl}${payload.videoPath}`;
      }
      return payload;
    }

    async startServer() {
      const res = await fetch('/api/launcher/start', { method: 'POST' });
      if (!res.ok) throw new Error('Launcher not active');
      return res.json();
    }

    async stopServer() {
      const res = await fetch('/api/launcher/stop', { method: 'POST' });
      if (!res.ok) throw new Error('Launcher not active');
      return res.json();
    }

    async getTunnelStatus() {
      try {
        const res = await fetch('/api/launcher/tunnel/status');
        if (!res.ok) return { running: false, url: null };
        return res.json();
      } catch (_) {
        return { running: false, url: null };
      }
    }

    async startTunnel(provider = null) {
      const res = await fetch('/api/launcher/tunnel/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(provider ? { provider } : {}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to start tunnel');
      return data;
    }

    async getNgrokConfig() {
      const res = await fetch('/api/launcher/ngrok/config');
      if (!res.ok) return null;
      return res.json();
    }

    async saveNgrokConfig(authtoken, domain) {
      const res = await fetch('/api/launcher/ngrok/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authtoken, domain }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save ngrok config');
      return data;
    }

    async stopTunnel() {
      const res = await fetch('/api/launcher/tunnel/stop', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to stop tunnel');
      return res.json();
    }

    async getColabStatus() {
      try {
        const res = await fetch('/api/launcher/colab/status');
        if (!res.ok) return { running: false, starting: false, url: null };
        return res.json();
      } catch (_) {
        return { running: false, starting: false, url: null };
      }
    }

    async startColabGpu() {
      const res = await fetch('/api/launcher/colab/start', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to start Colab GPU');
      return data;
    }

    async stopColabGpu() {
      const res = await fetch('/api/launcher/colab/stop', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to stop Colab GPU');
      return res.json();
    }

    async startColabLlm() {
      const res = await fetch('/api/launcher/colab/llm/start', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to start LLM Server on Colab');
      return data;
    }

    async getApiKey() {
      const res = await fetch(`${this.baseUrl}/api/dev/key`);
      if (!res.ok) throw new Error('Failed to load API key');
      return res.json();
    }

    async regenerateApiKey() {
      return this._post('/api/dev/key/regenerate', {});
    }
  }

  return { PyTorchBridge, BASE_URL };
});
