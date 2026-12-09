(() => {
  'use strict';

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  const STORAGE_URL = 'nan_mobile_api_url_v1';
  const STORAGE_KEY = 'nan_mobile_api_key_v1';
  const STORAGE_MODEL = 'nan_mobile_model_v1';
  const STORAGE_SESSIONS = 'nan_mobile_sessions_v1';

  const PERMANENT_TUNNEL_URL = 'https://unstirred-asparagus-unsuited.ngrok-free.dev/v1';
  const isLocalHostOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(window.location.origin || '');
  const defaultApiUrl = (window.location.protocol.startsWith('http') && !isLocalHostOrigin)
    ? `${window.location.origin}/v1`
    : PERMANENT_TUNNEL_URL;

  function normalizeApiUrl(raw) {
    let clean = String(raw || '').trim().replace(/\/+$/, '');
    if (!clean) return '';
    if (!/\/v1$/i.test(clean)) {
      clean = `${clean}/v1`;
    }
    return clean;
  }

  const savedRawUrl = localStorage.getItem(STORAGE_URL) || '';
  const isStaleUrl = /^https?:\/\/(localhost|127\.0\.0\.1|[a-z0-9-]+\.trycloudflare\.com)(:\d+)?(\/v1)?$/i.test(savedRawUrl.trim());
  let apiUrl = normalizeApiUrl((!savedRawUrl || isStaleUrl) ? defaultApiUrl : savedRawUrl);
  let apiKey = localStorage.getItem(STORAGE_KEY) || '';
  let selectedModel = localStorage.getItem(STORAGE_MODEL) || 'nan-1.7-local';
  let sessions = [];
  try {
    sessions = JSON.parse(localStorage.getItem(STORAGE_SESSIONS) || '[]') || [];
  } catch (_) {
    sessions = [];
  }
  let currentSessionId = sessions[0]?.id || null;
  let imageMode = false;
  let activeController = null;

  const messagesEl = document.getElementById('m-messages');
  const emptyEl = document.getElementById('m-empty');
  const setupBanner = document.getElementById('m-setup-banner');
  const connDot = document.getElementById('m-conn-dot');
  const modelSelect = document.getElementById('m-model-select');
  const imgModeBtn = document.getElementById('m-img-mode-btn');
  const chatForm = document.getElementById('m-chat-form');
  const inputEl = document.getElementById('m-input');
  const sendBtn = document.getElementById('m-send-btn');

  const historyDrawer = document.getElementById('m-history-drawer');
  const historyBackdrop = document.getElementById('m-history-backdrop');
  const historyListEl = document.getElementById('m-history-list');

  const settingsModal = document.getElementById('m-settings-modal');
  const apiUrlInput = document.getElementById('m-api-url');
  const apiKeyInput = document.getElementById('m-api-key');
  const connStatusEl = document.getElementById('m-conn-status');

  function saveSessions() {
    try {
      localStorage.setItem(STORAGE_SESSIONS, JSON.stringify(sessions.slice(0, 30)));
    } catch (_) {}
  }

  function getActiveSession() {
    let sess = sessions.find((s) => s.id === currentSessionId);
    if (!sess) {
      sess = { id: `m_${Date.now()}`, title: 'New chat', messages: [] };
      sessions.unshift(sess);
      currentSessionId = sess.id;
      saveSessions();
    }
    return sess;
  }

  function updateBanner() {
    setupBanner.hidden = Boolean(apiUrl && apiKey);
  }

  function setWorking(working) {
    sendBtn.classList.toggle('working', working);
    sendBtn.textContent = working ? '■' : '↑';
    sendBtn.setAttribute('aria-label', working ? 'Stop' : 'Send');
  }

  function formatText(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function appendBubble(role, content, meta = {}) {
    if (emptyEl) emptyEl.hidden = true;
    const div = document.createElement('div');
    div.className = `m-msg ${role}`;
    if (meta.imageDataUrl) {
      const caption = document.createElement('div');
      caption.innerHTML = formatText(content);
      div.appendChild(caption);
      const img = document.createElement('img');
      img.className = 'm-gen-img';
      img.src = meta.imageDataUrl;
      img.alt = content || 'Generated image';
      div.appendChild(img);
    } else {
      div.innerHTML = formatText(content);
    }

    if (role === 'ai') {
      const metaBar = document.createElement('div');
      metaBar.className = 'm-msg-meta';
      const speedSpan = document.createElement('span');
      speedSpan.textContent = meta.speedText || '';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'm-msg-btn';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(content).then(() => {
          copyBtn.textContent = 'Copied';
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1200);
        }).catch(() => {});
      });
      metaBar.appendChild(speedSpan);
      metaBar.appendChild(copyBtn);
      div.appendChild(metaBar);
    }

    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function renderSession() {
    Array.from(messagesEl.querySelectorAll('.m-msg')).forEach((el) => el.remove());
    const sess = sessions.find((s) => s.id === currentSessionId);
    if (!sess || !sess.messages.length) {
      if (emptyEl) emptyEl.hidden = false;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;
    sess.messages.forEach((m) => appendBubble(m.role, m.content, m.meta || {}));
  }

  function renderHistoryList() {
    historyListEl.innerHTML = '';
    if (!sessions.length) {
      const li = document.createElement('li');
      li.style.color = '#a1a1aa';
      li.style.fontSize = '0.82rem';
      li.textContent = 'No chats yet';
      historyListEl.appendChild(li);
      return;
    }
    sessions.forEach((s) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `m-history-item${s.id === currentSessionId ? ' active' : ''}`;
      btn.textContent = s.title || 'New chat';
      btn.addEventListener('click', () => {
        currentSessionId = s.id;
        renderSession();
        toggleHistory(false);
      });
      li.appendChild(btn);
      historyListEl.appendChild(li);
    });
  }

  function toggleHistory(show) {
    historyDrawer.hidden = !show;
    historyBackdrop.hidden = !show;
    if (show) renderHistoryList();
  }

  function openSettings() {
    apiUrlInput.value = apiUrl;
    apiKeyInput.value = apiKey;
    settingsModal.hidden = false;
  }

  async function testConnection(showMsg = true) {
    const base = normalizeApiUrl(apiUrlInput.value || apiUrl);
    const key = (apiKeyInput.value || apiKey).trim();
    if (!base || !key) {
      connDot.classList.remove('online');
      if (showMsg) connStatusEl.textContent = 'Enter both Base URL and API Key.';
      return false;
    }
    try {
      const res = await fetch(`${base}/models`, {
        headers: {
          Authorization: `Bearer ${key}`,
          'ngrok-skip-browser-warning': 'true',
        },
      });
      if (!res.ok) {
        connDot.classList.remove('online');
        if (showMsg) connStatusEl.textContent = `Auth / Server error (HTTP ${res.status}) at ${base}`;
        return false;
      }
      const data = await res.json();
      const models = (data.data || []).map((m) => m.id);
      if (models.length) {
        modelSelect.innerHTML = '';
        models.forEach((id) => {
          const opt = document.createElement('option');
          opt.value = id;
          opt.textContent = id;
          modelSelect.appendChild(opt);
        });
        if (models.includes(selectedModel)) modelSelect.value = selectedModel;
        else selectedModel = models[0];
      }
      connDot.classList.add('online');
      if (showMsg) connStatusEl.textContent = `Connected (${models.length} models ready)`;
      return true;
    } catch (err) {
      connDot.classList.remove('online');
      if (showMsg) connStatusEl.textContent = `Unreachable: ${err.message}`;
      return false;
    }
  }

  async function sendPrompt(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return;
    if (!apiUrl || !apiKey) {
      openSettings();
      return;
    }

    const sess = getActiveSession();
    if (sess.title === 'New chat') {
      sess.title = text.length > 34 ? `${text.slice(0, 34)}…` : text;
    }
    sess.messages.push({ role: 'user', content: text });
    saveSessions();
    appendBubble('user', text);

    const isImg = imageMode || /^\/img\s+/i.test(text) || /^(?:generate|create|draw)\s+(?:an?\s+)?image\s+(?:of\s+)?/i.test(text);
    const cleanImgPrompt = text.replace(/^\/img\s+/i, '').replace(/^(?:generate|create|draw)\s+(?:an?\s+)?image\s+(?:of\s+)?/i, '').trim() || text;

    const ctrl = new AbortController();
    activeController = ctrl;
    setWorking(true);

    const aiDiv = appendBubble('ai', isImg ? 'Generating image…' : 'Thinking…');
    const t0 = performance.now();

    try {
      if (isImg) {
        const res = await fetch(`${apiUrl.replace(/\/+$/, '')}/images/generations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'ngrok-skip-browser-warning': 'true',
          },
          body: JSON.stringify({ prompt: cleanImgPrompt, size: '512x512' }),
          signal: ctrl.signal,
        });
        const data = await res.json();
        if (!res.ok) throw new Error((data.error && data.error.message) || `HTTP ${res.status}`);
        const b64 = data.data && data.data[0] && data.data[0].b64_json;
        if (!b64) throw new Error('No image returned');
        const dataUrl = `data:image/png;base64,${b64}`;
        aiDiv.remove();
        const caption = `Generated image for: "${cleanImgPrompt}"`;
        appendBubble('ai', caption, { imageDataUrl: dataUrl });
        sess.messages.push({ role: 'ai', content: caption, meta: { imageDataUrl: dataUrl } });
        saveSessions();
      } else {
        const historyPayload = sess.messages.slice(-10).map((m) => ({
          role: m.role === 'ai' ? 'assistant' : 'user',
          content: m.content,
        }));
        const res = await fetch(`${apiUrl.replace(/\/+$/, '')}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
            'ngrok-skip-browser-warning': 'true',
          },
          body: JSON.stringify({
            model: selectedModel,
            messages: historyPayload,
            stream: true,
          }),
          signal: ctrl.signal,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error((err.error && err.error.message) || `HTTP ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let fullText = '';
        let tokCount = 0;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const payload = line.slice(5).trim();
            if (payload === '[DONE]') continue;
            try {
              const chunk = JSON.parse(payload);
              const tok = chunk.choices && chunk.choices[0] && chunk.choices[0].delta && chunk.choices[0].delta.content;
              if (tok) {
                fullText += tok;
                tokCount += 1;
                const sec = Math.max(0.05, (performance.now() - t0) / 1000);
                aiDiv.innerHTML = `${formatText(fullText)}<div class="m-msg-meta"><span>⚡ ${(tokCount / sec).toFixed(1)} tok/s · ${tokCount} tok</span></div>`;
                messagesEl.scrollTop = messagesEl.scrollHeight;
              }
            } catch (_) {}
          }
        }
        const sec = Math.max(0.05, (performance.now() - t0) / 1000);
        const speedText = tokCount > 0 ? `⚡ ${(tokCount / sec).toFixed(1)} tok/s · ${tokCount} tok` : '';
        aiDiv.remove();
        appendBubble('ai', fullText || '(empty response)', { speedText });
        sess.messages.push({ role: 'ai', content: fullText || '(empty response)', meta: { speedText } });
        saveSessions();
      }
    } catch (err) {
      aiDiv.remove();
      const msg = err.name === 'AbortError' ? 'Generation stopped.' : `Error: ${err.message}`;
      appendBubble('ai', msg);
    } finally {
      activeController = null;
      setWorking(false);
    }
  }

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (activeController) {
      activeController.abort();
      return;
    }
    const val = inputEl.value;
    inputEl.value = '';
    inputEl.style.height = 'auto';
    sendPrompt(val);
  });

  inputEl.addEventListener('input', () => {
    inputEl.style.height = 'auto';
    inputEl.style.height = `${Math.min(120, inputEl.scrollHeight)}px`;
  });

  modelSelect.value = selectedModel;
  modelSelect.addEventListener('change', () => {
    selectedModel = modelSelect.value;
    localStorage.setItem(STORAGE_MODEL, selectedModel);
  });

  imgModeBtn.addEventListener('click', () => {
    imageMode = !imageMode;
    imgModeBtn.classList.toggle('active', imageMode);
    inputEl.placeholder = imageMode ? 'Describe image to generate...' : 'Message Nan AI...';
  });

  document.getElementById('m-new-chat-btn').addEventListener('click', () => {
    const sess = { id: `m_${Date.now()}`, title: 'New chat', messages: [] };
    sessions.unshift(sess);
    currentSessionId = sess.id;
    saveSessions();
    renderSession();
  });

  document.getElementById('m-history-btn').addEventListener('click', () => toggleHistory(true));
  document.getElementById('m-history-close').addEventListener('click', () => toggleHistory(false));
  historyBackdrop.addEventListener('click', () => toggleHistory(false));
  document.getElementById('m-clear-history-btn').addEventListener('click', () => {
    sessions = [];
    currentSessionId = null;
    saveSessions();
    renderSession();
    toggleHistory(false);
  });

  document.getElementById('m-settings-btn').addEventListener('click', openSettings);
  document.getElementById('m-open-setup-btn').addEventListener('click', openSettings);
  document.getElementById('m-settings-close').addEventListener('click', () => { settingsModal.hidden = true; });
  document.getElementById('m-test-btn').addEventListener('click', () => testConnection(true));
  document.getElementById('m-save-settings-btn').addEventListener('click', async () => {
    apiUrl = normalizeApiUrl(apiUrlInput.value || defaultApiUrl);
    apiUrlInput.value = apiUrl;
    apiKey = apiKeyInput.value.trim();
    localStorage.setItem(STORAGE_URL, apiUrl);
    localStorage.setItem(STORAGE_KEY, apiKey);
    updateBanner();
    const ok = await testConnection(true);
    if (ok) settingsModal.hidden = true;
  });

  document.querySelectorAll('.m-chip').forEach((btn) => {
    btn.addEventListener('click', () => sendPrompt(btn.dataset.prompt));
  });

  updateBanner();
  renderSession();
  if (apiUrl && apiKey) testConnection(false);
})();
