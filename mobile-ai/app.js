(() => {
  'use strict';

  const STORAGE_KEY = 'nan_ai_mobile_gpu_url';

  function defaultBaseUrl() {
    if (typeof window === 'undefined' || !window.location) return 'http://127.0.0.1:8001';
    const { origin, protocol, port, hostname } = window.location;
    if (protocol === 'file:') return 'http://127.0.0.1:8001';
    if (port === '8000') return `${origin}/pt-api`;
    if (protocol === 'https:' || port === '8001' || port === '') return origin;
    return `http://${hostname || '127.0.0.1'}:8001`;
  }

  function getSavedUrl() {
    try {
      return String(localStorage.getItem(STORAGE_KEY) || '').trim().replace(/\/+$/, '');
    } catch (_) {
      return '';
    }
  }

  let baseUrl = getSavedUrl() || defaultBaseUrl();
  let serverOnline = false;

  const IMAGE_MODEL_ALIASES = {
    'stabilityai/sd-turbo': 'nanimg-4',
    'SimianLuo/LCM_Dreamshaper_v7': 'nandreamv7',
    'Lykon/dreamshaper-8': 'nandream8',
    'SG161222/Realistic_Vision_V5.1_noVAE': 'nanrealv5.1',
    'emilianJR/epiCRealism': 'nanepic2',
    'prompthero/openjourney-v4': 'nanjourny',
    'Lykon/AnyLoRA': 'nanloRa',
    'hakurei/waifu-diffusion': 'nanwaifu',
    'stable-diffusion-v1-5/stable-diffusion-v1-5': 'nanstable1.5',
  };

  function formatImageModelName(modelId) {
    return IMAGE_MODEL_ALIASES[modelId] || modelId || 'nanimg-4';
  }

  const statusPill = document.getElementById('m-status-pill');
  const deviceLabel = document.getElementById('m-device-label');
  const gpuUrlInput = document.getElementById('m-gpu-url');
  const gpuStatus = document.getElementById('m-gpu-status');
  const modelSelect = document.getElementById('m-model-select');
  const modelBadge = document.getElementById('m-model-badge');
  const modelStatus = document.getElementById('m-model-status');

  if (gpuUrlInput) gpuUrlInput.value = getSavedUrl();

  async function apiGet(path) {
    const res = await fetch(`${baseUrl}${path}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function apiPost(path, body) {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function refreshHealth() {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch(`${baseUrl}/health`, { signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) throw new Error('Offline');
      const info = await res.json();
      serverOnline = info && info.status === 'ok';
      if (statusPill) {
        statusPill.textContent = serverOnline ? `Online • ${info.device || 'gpu'}` : 'Offline';
        statusPill.className = `m-pill ${serverOnline ? 'online' : 'offline'}`;
      }
      if (deviceLabel) {
        const model = info.diffusersLoaded ? formatImageModelName(info.diffusersModel) : 'Kaggle GPU Studio';
        deviceLabel.textContent = `${info.device || 'cpu'} • ${model}`;
      }
      if (gpuStatus) {
        gpuStatus.textContent = `Connected to ${baseUrl} (${info.torchVersion || 'PyTorch'}, device=${info.device})`;
      }
      if (info.diffusers) {
        const d = info.diffusers;
        const mName = formatImageModelName(d.modelId);
        const msg = d.loaded
          ? `Ready: ${mName}`
          : d.loading
            ? `Loading ${mName} (${d.progress || 0}%)...`
            : d.error
              ? `Error: ${d.error}`
              : `Idle (${mName})`;
        if (modelStatus) modelStatus.textContent = msg;
        if (modelBadge) modelBadge.textContent = d.loaded ? 'Ready' : d.loading ? `${d.progress || 0}%` : 'Idle';
        if (modelSelect && d.modelId && !d.loading && document.activeElement !== modelSelect) {
          modelSelect.value = d.modelId;
        }
      }
      return info;
    } catch (_) {
      serverOnline = false;
      if (statusPill) {
        statusPill.textContent = 'Offline';
        statusPill.className = 'm-pill offline';
      }
      if (modelBadge) modelBadge.textContent = 'Offline';
      if (gpuStatus) {
        gpuStatus.textContent = `Offline (${baseUrl}). Paste your Kaggle GPU URL and tap Connect GPU.`;
      }
      return null;
    }
  }

  // Bottom Navigation
  document.querySelectorAll('.m-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.target;
      document.querySelectorAll('.m-nav-btn').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.m-view').forEach((v) => v.classList.toggle('active', v.id === target));
    });
  });

  // ===== 1. Image Generation Studio =====
  const imgPromptEl = document.getElementById('m-img-prompt');
  const imgFileEl = document.getElementById('m-img-file');
  const imgAttachBtn = document.getElementById('m-img-attach');
  const attachBar = document.getElementById('m-attach-bar');
  const attachThumb = document.getElementById('m-attach-thumb');
  const attachName = document.getElementById('m-attach-name');
  const attachClear = document.getElementById('m-attach-clear');
  const imgGenBtn = document.getElementById('m-img-gen-btn');
  const imgProgress = document.getElementById('m-img-progress');
  const imgStage = document.getElementById('m-img-stage');
  const imgPct = document.getElementById('m-img-pct');
  const imgFill = document.getElementById('m-img-fill');
  const imgStatus = document.getElementById('m-img-status');
  const imgResult = document.getElementById('m-img-result');
  const imgOut = document.getElementById('m-img-out');
  const imgDl = document.getElementById('m-img-dl');

  let attachedImageUrl = '';

  document.querySelectorAll('.m-chip[data-prompt]').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (imgPromptEl) imgPromptEl.value = chip.getAttribute('data-prompt') || '';
    });
  });

  if (imgAttachBtn && imgFileEl) {
    imgAttachBtn.addEventListener('click', () => imgFileEl.click());
    imgFileEl.addEventListener('change', () => {
      const f = imgFileEl.files && imgFileEl.files[0];
      if (!f || !f.type.startsWith('image/')) return;
      const r = new FileReader();
      r.onload = () => {
        attachedImageUrl = String(r.result || '');
        if (attachThumb) attachThumb.src = attachedImageUrl;
        if (attachName) attachName.textContent = f.name;
        if (attachBar) attachBar.hidden = false;
      };
      r.readAsDataURL(f);
    });
  }

  if (attachClear) {
    attachClear.addEventListener('click', () => {
      attachedImageUrl = '';
      if (imgFileEl) imgFileEl.value = '';
      if (attachBar) attachBar.hidden = true;
    });
  }

  if (imgGenBtn) {
    imgGenBtn.addEventListener('click', async () => {
      const prompt = (imgPromptEl ? imgPromptEl.value : '').trim();
      if (!prompt) {
        if (imgStatus) imgStatus.textContent = 'Enter a prompt first.';
        return;
      }
      if (/(?:18\+|\b(?:nsfw|nude|nudes|nudity|naked|topless|bottomless|porn|porno|pornography|xxx|hentai|erotic|erotica|sex|sexual|sexy|lingerie|bikini\s+model|cleavage|nipple|nipples|boobs|breasts|genitals|penis|vagina|pussy|dick|cock|ass|buttocks|fuck|fucking|fetish|bdsm|explicit|uncensored|lewd|ecchi)\b)/i.test(prompt)) {
        if (imgStatus) imgStatus.textContent = 'This request violates my rules and regulations. 18+ / NSFW image generation is not allowed.';
        return;
      }

      await refreshHealth();
      if (!serverOnline) {
        if (imgStatus) imgStatus.textContent = 'Backend is offline. Open the 🚀 GPU tab and connect your Kaggle GPU URL.';
        return;
      }

      imgGenBtn.disabled = true;
      imgGenBtn.textContent = 'Generating...';
      if (imgResult) imgResult.hidden = true;
      if (imgStatus) imgStatus.textContent = '';
      if (imgProgress) imgProgress.hidden = false;
      if (imgStage) imgStage.textContent = 'Starting image generation...';
      if (imgPct) imgPct.textContent = '8%';
      if (imgFill) imgFill.style.width = '8%';

      const poll = setInterval(async () => {
        try {
          const st = await apiGet('/api/image/status');
          if (st && typeof st.progress === 'number' && st.progress > 0) {
            const p = Math.max(5, Math.min(100, Math.round(st.progress)));
            if (imgStage && st.stage) imgStage.textContent = st.stage;
            if (imgPct) imgPct.textContent = `${p}%`;
            if (imgFill) imgFill.style.width = `${p}%`;
          }
        } catch (_) {}
      }, 350);

      try {
        if (modelSelect && modelSelect.value) {
          const h = await refreshHealth();
          if (h && (!h.diffusersLoaded || h.diffusersModel !== modelSelect.value)) {
            if (imgStage) imgStage.textContent = `Loading ${modelSelect.value}...`;
            await apiPost('/api/image/diffusers/load', { modelId: modelSelect.value });
          }
        }
        const res = await apiPost('/api/image/generate', { prompt });
        if (imgOut) imgOut.src = res.dataUrl;
        if (imgDl) imgDl.href = res.dataUrl;
        if (imgResult) imgResult.hidden = false;
        if (imgStatus) imgStatus.textContent = `Done (${res.scene || 'Diffusers'})`;
      } catch (err) {
        if (imgStatus) imgStatus.textContent = `Error: ${err.message}`;
      } finally {
        clearInterval(poll);
        if (imgProgress) imgProgress.hidden = true;
        imgGenBtn.disabled = false;
        imgGenBtn.textContent = '✨ Generate Image';
      }
    });
  }

  // ===== 2. Face Swap =====
  const fsSrcInput = document.getElementById('m-fs-src-input');
  const fsSrcImg = document.getElementById('m-fs-src-img');
  const fsSrcPh = document.getElementById('m-fs-src-ph');
  const fsTgtInput = document.getElementById('m-fs-tgt-input');
  const fsTgtImg = document.getElementById('m-fs-tgt-img');
  const fsTgtVid = document.getElementById('m-fs-tgt-vid');
  const fsTgtPh = document.getElementById('m-fs-tgt-ph');
  const fsVidOpts = document.getElementById('m-fs-vid-opts');
  const fsLimit = document.getElementById('m-fs-limit');
  const fsMode = document.getElementById('m-fs-mode');
  const fsBtn = document.getElementById('m-fs-btn');
  const fsProgress = document.getElementById('m-fs-progress');
  const fsStage = document.getElementById('m-fs-stage');
  const fsPct = document.getElementById('m-fs-pct');
  const fsFill = document.getElementById('m-fs-fill');
  const fsStatus = document.getElementById('m-fs-status');
  const fsResult = document.getElementById('m-fs-result');
  const fsOutImg = document.getElementById('m-fs-out-img');
  const fsOutVid = document.getElementById('m-fs-out-vid');
  const fsDl = document.getElementById('m-fs-dl');

  let fsSrcData = '';
  let fsTgtData = '';
  let fsIsVideo = false;

  if (fsSrcInput) {
    fsSrcInput.addEventListener('change', () => {
      const f = fsSrcInput.files && fsSrcInput.files[0];
      if (!f || !f.type.startsWith('image/')) return;
      const r = new FileReader();
      r.onload = () => {
        fsSrcData = String(r.result || '');
        fsSrcImg.src = fsSrcData;
        fsSrcImg.hidden = false;
        fsSrcPh.hidden = true;
      };
      r.readAsDataURL(f);
    });
  }

  if (fsTgtInput) {
    fsTgtInput.addEventListener('change', () => {
      const f = fsTgtInput.files && fsTgtInput.files[0];
      if (!f) return;
      fsIsVideo = f.type.startsWith('video/');
      if (fsVidOpts) fsVidOpts.hidden = !fsIsVideo;
      const r = new FileReader();
      r.onload = () => {
        fsTgtData = String(r.result || '');
        if (fsIsVideo) {
          fsTgtImg.hidden = true;
          fsTgtVid.src = fsTgtData;
          fsTgtVid.hidden = false;
        } else {
          fsTgtVid.hidden = true;
          fsTgtImg.src = fsTgtData;
          fsTgtImg.hidden = false;
        }
        fsTgtPh.hidden = true;
      };
      r.readAsDataURL(f);
    });
  }

  if (fsBtn) {
    fsBtn.addEventListener('click', async () => {
      if (!fsSrcData || !fsTgtData) {
        fsStatus.textContent = 'Select both Source Face and Target Image/Video.';
        return;
      }
      await refreshHealth();
      if (!serverOnline) {
        fsStatus.textContent = 'GPU server is offline. Connect in the 🚀 GPU tab.';
        return;
      }
      fsBtn.disabled = true;
      fsBtn.textContent = 'Swapping...';
      fsResult.hidden = true;
      fsProgress.hidden = false;
      fsStage.textContent = 'Starting face swap...';
      fsPct.textContent = '10%';
      fsFill.style.width = '10%';

      const poll = setInterval(async () => {
        try {
          const st = await apiGet('/api/image/faceswap/status');
          if (st && typeof st.progress === 'number' && st.progress > 0) {
            const p = Math.max(5, Math.min(100, Math.round(st.progress)));
            if (st.stage) fsStage.textContent = st.stage;
            fsPct.textContent = `${p}%`;
            fsFill.style.width = `${p}%`;
          }
        } catch (_) {}
      }, 450);

      try {
        if (fsIsVideo) {
          let res = await apiPost('/api/video/faceswap', {
            sourceImageDataUrl: fsSrcData,
            targetVideoDataUrl: fsTgtData,
            maxSeconds: parseInt(fsLimit ? fsLimit.value : '30', 10),
            fastMode: !(fsMode && fsMode.value === 'hq'),
            restoreFace: Boolean(fsMode && fsMode.value === 'hq'),
            async: true,
          });
          if (res.started) {
            while (true) {
              await new Promise((r) => setTimeout(r, 1000));
              const st = await apiGet('/api/image/faceswap/status').catch(() => null);
              if (!st) continue;
              if (st.error) throw new Error(st.error);
              if (!st.swapping && st.result) {
                res = st.result;
                break;
              }
            }
          }
          const vidSrc = res.dataUrl || (res.videoPath ? `${baseUrl}${res.videoPath}` : '');
          fsOutImg.hidden = true;
          fsOutVid.src = vidSrc;
          fsOutVid.hidden = false;
          fsDl.href = vidSrc;
          fsDl.download = 'nan-ai-faceswap.mp4';
          fsStatus.textContent = `Swapped ${res.framesProcessed}/${res.totalFrames} frames`;
        } else {
          const res = await apiPost('/api/image/faceswap', {
            sourceImageDataUrl: fsSrcData,
            targetImageDataUrl: fsTgtData,
          });
          fsOutVid.hidden = true;
          fsOutImg.src = res.dataUrl;
          fsOutImg.hidden = false;
          fsDl.href = res.dataUrl;
          fsDl.download = 'nan-ai-faceswap.png';
          fsStatus.textContent = `Face swap complete (${res.width}×${res.height})`;
        }
        fsResult.hidden = false;
      } catch (err) {
        fsStatus.textContent = `Error: ${err.message}`;
      } finally {
        clearInterval(poll);
        fsProgress.hidden = true;
        fsBtn.disabled = false;
        fsBtn.textContent = '🎭 Swap Face';
      }
    });
  }

  // ===== 3. Kaggle GPU Settings =====
  const gpuConnectBtn = document.getElementById('m-gpu-connect');
  const gpuResetBtn = document.getElementById('m-gpu-reset');
  const modelLoadBtn = document.getElementById('m-model-load');

  if (gpuConnectBtn) {
    gpuConnectBtn.addEventListener('click', async () => {
      const val = (gpuUrlInput ? gpuUrlInput.value : '').trim().replace(/\/+$/, '');
      try {
        if (val) localStorage.setItem(STORAGE_KEY, val);
        else localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
      baseUrl = val || defaultBaseUrl();
      gpuStatus.textContent = `Connecting to ${baseUrl}...`;
      await refreshHealth();
    });
  }

  if (gpuResetBtn) {
    gpuResetBtn.addEventListener('click', async () => {
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      if (gpuUrlInput) gpuUrlInput.value = '';
      baseUrl = defaultBaseUrl();
      await refreshHealth();
    });
  }

  if (modelLoadBtn) {
    modelLoadBtn.addEventListener('click', async () => {
      const m = modelSelect ? modelSelect.value : 'stabilityai/sd-turbo';
      modelLoadBtn.disabled = true;
      modelLoadBtn.textContent = 'Loading model...';
      modelStatus.textContent = `Loading ${m} on GPU...`;
      const poll = setInterval(refreshHealth, 1500);
      try {
        await apiPost('/api/image/diffusers/load', { modelId: m });
        await refreshHealth();
      } catch (err) {
        modelStatus.textContent = `Error: ${err.message}`;
      } finally {
        clearInterval(poll);
        modelLoadBtn.disabled = false;
        modelLoadBtn.textContent = 'Preload Selected Image Model';
      }
    });
  }

  refreshHealth();
  setInterval(refreshHealth, 8000);
})();
