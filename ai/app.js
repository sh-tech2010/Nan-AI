(function () {
  'use strict';

  const brain = new window.AIBrain.Brain({ name: 'Nan AI' });
  const pytorchBridge = window.AIPyTorchBridge ? new window.AIPyTorchBridge.PyTorchBridge() : null;
  if (pytorchBridge) {
    brain.pytorch = pytorchBridge;
    const statusBadge = document.getElementById('nan-ai-status');
    pytorchBridge.checkHealth().then((info) => {
      if (info && statusBadge) {
        statusBadge.textContent = `Nan AI: PyTorch (${info.device})`;
        statusBadge.title = `PyTorch ${info.torchVersion} • ${info.llmParameters.toLocaleString()} params • Loss: ${info.llmLoss ?? '—'}`;
      }
    });
  }

  // Chat DOM
  const messagesEl = document.getElementById('messages');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const showTraceToggle = document.getElementById('show-trace-toggle');
  const voiceReplyToggle = document.getElementById('voice-reply-toggle');
  const voiceSelect = document.getElementById('voice-select');
  const voiceMicBtn = document.getElementById('voice-mic-btn');
  const chatImageInput = document.getElementById('chat-image-input');
  const chatImageBtn = document.getElementById('chat-image-btn');
  const chatImagePreview = document.getElementById('chat-image-preview');
  const chatImageThumb = document.getElementById('chat-image-thumb');
  const chatImageName = document.getElementById('chat-image-name');
  const chatImageInfo = document.getElementById('chat-image-info');
  const chatImageClear = document.getElementById('chat-image-clear');
  const aiOrbEl = document.getElementById('ai-orb');
  const aiOrbStateEl = document.getElementById('ai-orb-state');

  let orbPulseTimer = null;
  let pendingImage = null;

  function setOrbState(state, label) {
    if (!aiOrbEl) return;
    aiOrbEl.classList.remove('state-idle', 'state-thinking', 'state-speaking', 'state-listening');
    aiOrbEl.classList.add(`state-${state}`);
    if (aiOrbStateEl && label) {
      aiOrbStateEl.textContent = label;
    }
    if (state !== 'speaking') {
      aiOrbEl.style.setProperty('--orb-scale', '1');
      if (orbPulseTimer) {
        clearInterval(orbPulseTimer);
        orbPulseTimer = null;
      }
    }
  }

  function pulseOrbSpeaking() {
    if (!aiOrbEl) return;
    const scale = (1.03 + Math.random() * 0.1).toFixed(3);
    aiOrbEl.style.setProperty('--orb-scale', scale);
  }

  // Sidebar & Memory DOM
  const memoryListEl = document.getElementById('memory-list');
  const turnCountEl = document.getElementById('turn-count');
  const lastResultEl = document.getElementById('last-result');
  const lastIntentEl = document.getElementById('last-intent');
  const clearMemBtn = document.getElementById('clear-memory-btn');
  const quickMemForm = document.getElementById('quick-memory-form');
  const memKeyInput = document.getElementById('mem-key');
  const memValInput = document.getElementById('mem-val');
  const navPairCountEl = document.getElementById('nav-pair-count');

  // Navigation Menu
  const navBtns = document.querySelectorAll('.nav-btn');
  const mainViews = document.querySelectorAll('.main-view');

  // Training Menu DOM
  const statPairsEl = document.getElementById('stat-pairs');
  const statWordsEl = document.getElementById('stat-words');
  const statCorpusEl = document.getElementById('stat-corpus');
  const statLlmParamsEl = document.getElementById('stat-llm-params');
  const statLlmLossEl = document.getElementById('stat-llm-loss');
  const trainLlmBtn = document.getElementById('train-llm-btn');
  const llmEpochsSelect = document.getElementById('llm-epochs-select');
  const teachPairForm = document.getElementById('teach-pair-form');
  const pairPatternInput = document.getElementById('pair-pattern');
  const pairResponseInput = document.getElementById('pair-response');
  const pairSearchInput = document.getElementById('pair-search');
  const trainedPairsListEl = document.getElementById('trained-pairs-list');

  const teachWordForm = document.getElementById('teach-word-form');
  const vocabWordInput = document.getElementById('vocab-word');
  const vocabLangInput = document.getElementById('vocab-lang');
  const vocabMeaningInput = document.getElementById('vocab-meaning');
  const trainedVocabListEl = document.getElementById('trained-vocab-list');

  const trainCorpusForm = document.getElementById('train-corpus-form');
  const corpusInput = document.getElementById('corpus-input');
  const corpusFeedbackEl = document.getElementById('corpus-feedback');

  const exportBtn = document.getElementById('export-training-btn');
  const importInput = document.getElementById('import-training-input');
  const resetTrainingBtn = document.getElementById('reset-training-btn');

  const isLocalBrowserHost =
    typeof window !== 'undefined' &&
    window.location &&
    (window.location.protocol === 'file:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '[::1]' ||
      window.location.hostname === '');
  const forceSharedPreview =
    typeof window !== 'undefined' &&
    window.location &&
    /[?&](?:shared|guest|chat)=1\b/i.test(window.location.search || '');
  const isSharedChatOnly = !isLocalBrowserHost || forceSharedPreview;
  if (isSharedChatOnly && typeof document !== 'undefined' && document.body) {
    document.body.classList.add('shared-chat-only');
    const footerHint = document.querySelector('.sidebar-footer-hint');
    if (footerHint) footerHint.textContent = 'Nan AI • Shared Chat';
  }

  function switchView(viewId) {
    const targetView = isSharedChatOnly ? 'chat-view' : viewId;
    navBtns.forEach((b) => b.classList.toggle('active', b.dataset.view === targetView));
    mainViews.forEach((v) => v.classList.toggle('active', v.id === targetView));
  }

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  function formatRichText(text) {
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return escaped
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  function cleanForSpeech(text) {
    return String(text || '')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/[•*#]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const VOICE_STORAGE_KEY = 'nan_ai_selected_voice_v1';
  let availableVoices = [];

  function loadVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !voiceSelect) return;
    availableVoices = window.speechSynthesis.getVoices() || [];
    if (availableVoices.length === 0) return;

    const savedName = localStorage.getItem(VOICE_STORAGE_KEY);
    voiceSelect.innerHTML = '';

    // Pick a crisp default voice if user hasn't chosen one yet
    let preferredIndex = 0;
    const preferredOrder = ['aria', 'jenny', 'neerja', 'swara', 'sonia', 'libby', 'google uk english female', 'zira', 'hazel', 'samantha', 'natural'];
    if (savedName) {
      const idx = availableVoices.findIndex((v) => v.name === savedName);
      if (idx !== -1) preferredIndex = idx;
    } else {
      for (const kw of preferredOrder) {
        const idx = availableVoices.findIndex((v) => v.name.toLowerCase().includes(kw));
        if (idx !== -1) {
          preferredIndex = idx;
          break;
        }
      }
    }

    availableVoices.forEach((v, idx) => {
      const opt = document.createElement('option');
      opt.value = v.name;
      opt.textContent = `${v.name} (${v.lang})`;
      if (idx === preferredIndex) opt.selected = true;
      voiceSelect.appendChild(opt);
    });
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  if (voiceSelect) {
    voiceSelect.addEventListener('change', () => {
      localStorage.setItem(VOICE_STORAGE_KEY, voiceSelect.value);
      speakText('Voice updated. I am Nan AI.');
    });
  }

  function speakText(text) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const spoken = cleanForSpeech(text);
    if (!spoken) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(spoken);
    if (voiceSelect && voiceSelect.value && availableVoices.length > 0) {
      const chosen = availableVoices.find((v) => v.name === voiceSelect.value);
      if (chosen) utter.voice = chosen;
    }
    utter.rate = 1.0;
    utter.pitch = 1.05;

    utter.onstart = () => {
      setOrbState('speaking', 'SPEAKING');
      if (orbPulseTimer) clearInterval(orbPulseTimer);
      orbPulseTimer = setInterval(pulseOrbSpeaking, 130);
    };
    utter.onboundary = () => pulseOrbSpeaking();
    utter.onend = () => setOrbState('idle', 'ONLINE');
    utter.onerror = () => setOrbState('idle', 'ONLINE');

    window.speechSynthesis.speak(utter);
  }

  function setWelcomeHeroVisible(visible) {
    const hero = document.getElementById('chat-welcome-hero');
    if (hero) hero.hidden = !visible;
  }

  const lightboxEl = document.getElementById('img-lightbox');
  const lightboxImg = document.getElementById('img-lightbox-img');
  const lightboxCaption = document.getElementById('img-lightbox-caption');
  const lightboxDl = document.getElementById('img-lightbox-dl');
  const lightboxClose = document.getElementById('img-lightbox-close');

  function openImageLightbox(src, filename = 'nan-ai-image.png', caption = 'Image Preview') {
    if (!lightboxEl || !lightboxImg || !src) return;
    lightboxImg.src = src;
    if (lightboxCaption) lightboxCaption.textContent = caption || 'Image Preview';
    if (lightboxDl) {
      lightboxDl.href = src;
      lightboxDl.download = filename;
    }
    lightboxEl.hidden = false;
  }

  function closeImageLightbox() {
    if (!lightboxEl) return;
    lightboxEl.hidden = true;
    if (lightboxImg) lightboxImg.removeAttribute('src');
  }

  if (lightboxClose) lightboxClose.addEventListener('click', closeImageLightbox);
  if (lightboxEl) {
    lightboxEl.addEventListener('click', (e) => {
      if (e.target === lightboxEl) closeImageLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightboxEl && !lightboxEl.hidden) {
      closeImageLightbox();
    }
  });

  function appendMessage(role, text, meta = {}) {
    setWelcomeHeroVisible(false);
    if (!meta._skipSave) {
      saveChatHistoryItem(role, text, meta);
    }
    const div = document.createElement('div');
    div.className = `msg ${role}`;
    if (meta.generatedVideo && meta.generatedVideo.dataUrl) {
      const textSpan = document.createElement('div');
      textSpan.innerHTML = formatRichText(text);
      div.appendChild(textSpan);
      const vidEl = document.createElement('video');
      vidEl.className = 'msg-image-thumb';
      vidEl.src = meta.generatedVideo.dataUrl;
      vidEl.controls = true;
      vidEl.autoplay = true;
      vidEl.loop = true;
      vidEl.playsInline = true;
      div.appendChild(vidEl);
      const dlLink = document.createElement('a');
      dlLink.href = meta.generatedVideo.dataUrl;
      dlLink.download = `nan-ai-${(meta.generatedVideo.scene || 'video').replace(/[^a-z0-9]+/gi, '-')}.mp4`;
      dlLink.className = 'msg-speak-btn';
      dlLink.style.display = 'inline-block';
      dlLink.style.marginTop = '6px';
      dlLink.style.textDecoration = 'none';
      dlLink.textContent = '⬇ Download MP4';
      div.appendChild(dlLink);
    } else if (meta.generatedImage && meta.generatedImage.dataUrl) {
      if (text && text.trim()) {
        const textSpan = document.createElement('div');
        textSpan.innerHTML = formatRichText(text);
        div.appendChild(textSpan);
      }
      const genImg = document.createElement('img');
      genImg.className = 'msg-image-thumb';
      genImg.src = meta.generatedImage.dataUrl;
      genImg.alt = meta.generatedImage.prompt || 'Generated image';
      genImg.title = 'Click to view fullscreen';
      const isGif = meta.generatedImage.dataUrl.startsWith('data:image/gif');
      const dlName = `nan-ai-${(meta.generatedImage.matchedConcept || 'image').replace(/\s+/g, '-')}.${isGif ? 'gif' : 'png'}`;
      genImg.addEventListener('click', () => openImageLightbox(meta.generatedImage.dataUrl, dlName, meta.generatedImage.prompt || 'Generated Image'));
      div.appendChild(genImg);

      const actionWrap = document.createElement('div');
      actionWrap.className = 'msg-actions';
      actionWrap.style.marginTop = '6px';

      const fullBtn = document.createElement('button');
      fullBtn.type = 'button';
      fullBtn.className = 'msg-speak-btn';
      fullBtn.textContent = '⛶ Fullscreen';
      fullBtn.addEventListener('click', () => openImageLightbox(meta.generatedImage.dataUrl, dlName, meta.generatedImage.prompt || 'Generated Image'));
      actionWrap.appendChild(fullBtn);

      const dlLink = document.createElement('a');
      dlLink.href = meta.generatedImage.dataUrl;
      dlLink.download = dlName;
      dlLink.className = 'msg-speak-btn';
      dlLink.style.textDecoration = 'none';
      dlLink.textContent = isGif ? '⬇ Download GIF' : '⬇ Download PNG';
      actionWrap.appendChild(dlLink);
      div.appendChild(actionWrap);
    } else if (meta.imageDataUrl) {
      const img = document.createElement('img');
      img.className = 'msg-image-thumb';
      img.src = meta.imageDataUrl;
      img.alt = meta.imageName || 'Uploaded picture';
      img.title = 'Click to view fullscreen';
      img.addEventListener('click', () => openImageLightbox(meta.imageDataUrl, meta.imageName || 'image.png', meta.imageName || 'Uploaded Image'));
      div.appendChild(img);
      const textSpan = document.createElement('div');
      textSpan.innerHTML = formatRichText(text);
      div.appendChild(textSpan);
    } else {
      div.innerHTML = formatRichText(text);
    }

    if (role === 'ai') {
      const actionsBar = document.createElement('div');
      actionsBar.className = 'msg-actions-bar';

      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'msg-speak-btn';
      speakBtn.textContent = '🔊 Speak';
      speakBtn.addEventListener('click', () => speakText(text));

      const rewardUp = document.createElement('button');
      rewardUp.type = 'button';
      rewardUp.className = 'msg-speak-btn';
      rewardUp.textContent = '👍 +1';
      rewardUp.title = 'Reinforcement reward (+1)';
      rewardUp.addEventListener('click', () => {
        if (typeof window.recordSchemaReward === 'function') {
          window.recordSchemaReward(1, text);
        }
        rewardUp.textContent = '👍 Saved';
        rewardUp.disabled = true;
      });

      const rewardDown = document.createElement('button');
      rewardDown.type = 'button';
      rewardDown.className = 'msg-speak-btn';
      rewardDown.textContent = '👎 -1';
      rewardDown.title = 'Reinforcement feedback (-1)';
      rewardDown.addEventListener('click', () => {
        if (typeof window.recordSchemaReward === 'function') {
          window.recordSchemaReward(-1, text);
        }
        rewardDown.textContent = '👎 Noted';
        rewardDown.disabled = true;
      });

      if (text && text.trim()) {
        actionsBar.appendChild(speakBtn);
      }
      actionsBar.appendChild(rewardUp);
      actionsBar.appendChild(rewardDown);
      if (meta.tokenStats && typeof meta.tokenStats.tokPerSec === 'number' && meta.tokenStats.tokens > 0) {
        const speedBadge = document.createElement('span');
        speedBadge.className = 'msg-token-speed-badge';
        speedBadge.textContent = `⚡ ${meta.tokenStats.tokPerSec.toFixed(1)} tok/s · ${meta.tokenStats.tokens} tok`;
        speedBadge.title = `${meta.tokenStats.tokens} tokens in ${meta.tokenStats.elapsedSec.toFixed(2)}s`;
        actionsBar.appendChild(speedBadge);
      }
      div.appendChild(actionsBar);
    } else if (role === 'user') {
      const userActions = document.createElement('div');
      userActions.className = 'msg-user-actions';
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'msg-edit-btn';
      editBtn.textContent = '✏️ Edit';
      editBtn.title = 'Edit prompt and regenerate';
      editBtn.addEventListener('click', () => {
        if (isGenerating || div.classList.contains('editing')) return;
        div.classList.add('editing');
        const origNodes = Array.from(div.childNodes);
        const origText = String(text || '');

        const editorWrap = document.createElement('div');
        editorWrap.className = 'msg-edit-wrap';
        const textarea = document.createElement('textarea');
        textarea.className = 'msg-edit-textarea';
        textarea.value = origText;
        textarea.rows = Math.min(8, Math.max(2, origText.split('\n').length));

        const btnRow = document.createElement('div');
        btnRow.className = 'msg-edit-actions';
        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'msg-edit-save';
        saveBtn.textContent = 'Save & Send';
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'msg-edit-cancel';
        cancelBtn.textContent = 'Cancel';

        const cancelEdit = () => {
          div.classList.remove('editing');
          div.replaceChildren(...origNodes);
        };

        const submitEdit = async () => {
          const nextText = textarea.value.trim();
          if (!nextText) return;
          const allMsgs = Array.from(messagesEl.querySelectorAll('.msg:not(.thinking):not(.streaming)'));
          const msgIdx = allMsgs.indexOf(div);
          const sess = sessionsCache.find((s) => s.id === currentSessionId);
          if (sess && msgIdx >= 0) {
            sess.messages = sess.messages.slice(0, msgIdx);
            await putSession(sess);
          }
          for (let i = allMsgs.length - 1; i >= Math.max(0, msgIdx); i -= 1) {
            allMsgs[i].remove();
          }
          if (meta && meta.imageDataUrl) {
            pendingImage = {
              dataUrl: meta.imageDataUrl,
              analysis: {
                filename: meta.imageName || 'image.png',
                dataUrl: meta.imageDataUrl,
                ocrText: '',
              },
            };
          }
          handleUserInput(nextText);
        };

        cancelBtn.addEventListener('click', cancelEdit);
        saveBtn.addEventListener('click', submitEdit);
        textarea.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' && !ev.shiftKey) {
            ev.preventDefault();
            submitEdit();
          } else if (ev.key === 'Escape') {
            ev.preventDefault();
            cancelEdit();
          }
        });

        btnRow.appendChild(cancelBtn);
        btnRow.appendChild(saveBtn);
        editorWrap.appendChild(textarea);
        editorWrap.appendChild(btnRow);
        div.innerHTML = '';
        div.appendChild(editorWrap);
        textarea.focus();
        textarea.setSelectionRange(textarea.value.length, textarea.value.length);
      });
      userActions.appendChild(editBtn);
      div.appendChild(userActions);
    }

    if (role === 'ai' && showTraceToggle.checked && Array.isArray(meta.trace) && meta.trace.length > 0) {
      const traceBox = document.createElement('div');
      traceBox.className = 'trace-box';
      const title = document.createElement('strong');
      title.textContent = `Brain Trace (${meta.intent || 'unknown'})`;
      const ul = document.createElement('ul');
      for (const step of meta.trace) {
        const li = document.createElement('li');
        li.textContent = step;
        ul.appendChild(li);
      }
      traceBox.appendChild(title);
      traceBox.appendChild(ul);
      div.appendChild(traceBox);
    }

    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function refreshInspector(lastIntent) {
    const turns = brain.memory.shortTerm.length;
    turnCountEl.textContent = `${turns} ${turns === 1 ? 'turn' : 'turns'}`;

    const ans = brain.memory.getLastResult();
    lastResultEl.textContent = ans !== null ? window.AICalculator.formatNumber(ans) : '—';

    if (lastIntent) {
      lastIntentEl.textContent = lastIntent;
    }

    const items = brain.memory.listAll();
    memoryListEl.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty-state';
      empty.textContent = 'No memories saved yet.';
      memoryListEl.appendChild(empty);
    } else {
      for (const item of items) {
        const li = document.createElement('li');
        li.className = 'memory-item';

        const textSpan = document.createElement('span');
        const keyStrong = document.createElement('strong');
        keyStrong.textContent = item.key;
        textSpan.appendChild(keyStrong);
        textSpan.appendChild(document.createTextNode(`: ${item.value}`));

        const delBtn = document.createElement('button');
        delBtn.className = 'memory-delete';
        delBtn.type = 'button';
        delBtn.title = `Forget ${item.key}`;
        delBtn.textContent = '×';
        delBtn.addEventListener('click', () => {
          brain.memory.forget(item.key);
          refreshInspector();
        });

        li.appendChild(textSpan);
        li.appendChild(delBtn);
        memoryListEl.appendChild(li);
      }
    }

    refreshTrainingMenu();
  }

  function refreshTrainingMenu() {
    const stats = brain.language.getStats();
    navPairCountEl.textContent = stats.pairCount;
    statPairsEl.textContent = stats.pairCount;
    statWordsEl.textContent = stats.wordCount;
    statCorpusEl.textContent = stats.corpusSentences;

    if (brain.llm) {
      const llmInfo = brain.llm.getArchitectureInfo();
      statLlmParamsEl.textContent = llmInfo.parameters.toLocaleString();
      statLlmLossEl.textContent = llmInfo.lastLoss !== null ? llmInfo.lastLoss : '—';
    }

    // Render Q&A pairs
    const filter = pairSearchInput.value.trim().toLowerCase();
    const pairs = brain.language.data.pairs.filter((p) => {
      if (!filter) return true;
      return (
        p.pattern.toLowerCase().includes(filter) ||
        p.responses.some((r) => r.toLowerCase().includes(filter))
      );
    });

    trainedPairsListEl.innerHTML = '';
    if (pairs.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-state';
      li.textContent = 'No matching phrases found.';
      trainedPairsListEl.appendChild(li);
    } else {
      const visiblePairs = pairs.slice(0, 100);
      for (const pair of visiblePairs) {
        const li = document.createElement('li');
        li.className = 'trained-item';

        const body = document.createElement('div');
        body.className = 'trained-item-body';

        const pat = document.createElement('span');
        pat.className = 'trained-pattern';
        pat.textContent = `"${pair.pattern}"`;

        const rep = document.createElement('span');
        rep.className = 'trained-reply';
        rep.textContent = `→ ${pair.responses.join(' | ')}`;

        body.appendChild(pat);
        body.appendChild(rep);

        const actions = document.createElement('div');
        actions.className = 'trained-actions';

        const testBtn = document.createElement('button');
        testBtn.className = 'btn-tiny';
        testBtn.type = 'button';
        testBtn.textContent = 'Test';
        testBtn.addEventListener('click', () => {
          switchView('chat-view');
          handleUserInput(pair.pattern);
        });

        const delBtn = document.createElement('button');
        delBtn.className = 'memory-delete';
        delBtn.type = 'button';
        delBtn.textContent = '×';
        delBtn.title = `Remove "${pair.pattern}"`;
        delBtn.addEventListener('click', () => {
          brain.language.removePair(pair.pattern);
          refreshTrainingMenu();
        });

        actions.appendChild(testBtn);
        actions.appendChild(delBtn);

        li.appendChild(body);
        li.appendChild(actions);
        trainedPairsListEl.appendChild(li);
      }

      if (pairs.length > 100) {
        const moreLi = document.createElement('li');
        moreLi.className = 'empty-state';
        moreLi.textContent = `Showing 100 of ${pairs.length} phrases — use search above to filter.`;
        trainedPairsListEl.appendChild(moreLi);
      }
    }

    // Render Vocabulary
    const words = brain.language.data.vocabulary;
    trainedVocabListEl.innerHTML = '';
    if (words.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-state';
      li.textContent = 'No vocabulary words taught yet.';
      trainedVocabListEl.appendChild(li);
    } else {
      for (const v of words) {
        const li = document.createElement('li');
        li.className = 'trained-item';

        const body = document.createElement('div');
        body.className = 'trained-item-body';

        const wordEl = document.createElement('span');
        wordEl.className = 'trained-pattern';
        wordEl.textContent = `${v.word} (${v.language})`;

        const meanEl = document.createElement('span');
        meanEl.className = 'trained-reply';
        meanEl.textContent = `= ${v.meaning}`;

        body.appendChild(wordEl);
        body.appendChild(meanEl);

        const delBtn = document.createElement('button');
        delBtn.className = 'memory-delete';
        delBtn.type = 'button';
        delBtn.textContent = '×';
        delBtn.addEventListener('click', () => {
          brain.language.removeWord(v.word);
          refreshTrainingMenu();
        });

        li.appendChild(body);
        li.appendChild(delBtn);
        trainedVocabListEl.appendChild(li);
      }
    }
  }

  function appendThinkingIndicator() {
    const div = document.createElement('div');
    div.className = 'msg ai thinking';
    div.innerHTML =
      '<span>Nan AI is thinking</span>' +
      '<span class="thinking-dots" aria-hidden="true"><span></span><span></span><span></span></span>';
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function appendMediaProgressIndicator() {
    const div = document.createElement('div');
    div.className = 'msg ai thinking media-progress';
    const label = 'Generating image...';
    div.innerHTML =
      '<div class="chat-media-progress-head">' +
        `<span class="chat-media-stage">${label}</span>` +
        '<strong class="chat-media-pct">5%</strong>' +
      '</div>' +
      '<div class="chat-media-track">' +
        '<div class="chat-media-fill" style="width:5%;"></div>' +
      '</div>';
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function clearPendingImage() {
    pendingImage = null;
    if (chatImageInput) chatImageInput.value = '';
    if (chatImagePreview) chatImagePreview.hidden = true;
  }

  function loadImageFile(file) {
    if (!file || !file.type || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(16, Math.round(img.width * scale));
        const h = Math.max(16, Math.round(img.height * scale));
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const ctx = off.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const raw = ctx.getImageData(0, 0, w, h);

        const analysis = window.AIImageReader
          ? window.AIImageReader.analyzePixels(w, h, raw.data, {
              vision: brain.vision,
              filename: file.name || 'pasted-image.png',
            })
          : { filename: file.name || 'image.png', width: w, height: h, dominantColor: 'Unknown', ocrText: '' };

        pendingImage = { dataUrl, analysis: { ...analysis, dataUrl } };
        if (chatImageThumb) chatImageThumb.src = dataUrl;
        if (chatImageName) chatImageName.textContent = analysis.filename;
        if (chatImageInfo) {
          chatImageInfo.textContent = analysis.ocrText
            ? `${w}×${h} • Read: "${analysis.ocrText}"`
            : `${w}×${h} • ${analysis.dominantColor} • Ready to learn or solve`;
        }
        if (chatImagePreview) chatImagePreview.hidden = false;
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  if (chatImageBtn && chatImageInput) {
    chatImageBtn.addEventListener('click', () => chatImageInput.click());
    chatImageInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) loadImageFile(file);
    });
  }

  if (chatImageClear) {
    chatImageClear.addEventListener('click', clearPendingImage);
  }

  if (chatInput) {
    chatInput.addEventListener('paste', (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            loadImageFile(file);
            break;
          }
        }
      }
    });
  }

  const sendBtn = document.getElementById('chat-send-btn');
  let isGenerating = false;
  let generationAborted = false;
  let activeJob = null;

  const SEND_ICON_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';

  function setSendWorking(working) {
    if (!sendBtn) return;
    sendBtn.classList.toggle('is-working', Boolean(working));
    if (working) {
      sendBtn.type = 'button';
      sendBtn.innerHTML = '<span class="stop-square"></span>';
      sendBtn.title = 'Stop generation';
      sendBtn.setAttribute('aria-label', 'Stop generation');
    } else {
      sendBtn.type = 'submit';
      sendBtn.innerHTML = SEND_ICON_SVG;
      sendBtn.title = 'Send';
      sendBtn.setAttribute('aria-label', 'Send');
    }
  }

  if (sendBtn) {
    sendBtn.addEventListener('click', (e) => {
      if (!isGenerating) return;
      e.preventDefault();
      e.stopPropagation();
      generationAborted = true;
      if (pytorchBridge && typeof pytorchBridge.cancelActiveRequest === 'function') {
        pytorchBridge.cancelActiveRequest();
      }
      setSendWorking(false);
      setOrbState('idle', 'ONLINE');
    });
  }

  async function handleUserInput(text) {
    if (isGenerating) return;
    const trimmed = String(text || '').trim();
    const attached = pendingImage;
    if (!trimmed && !attached) return;

    isGenerating = true;
    generationAborted = false;
    setSendWorking(true);

    const displayPrompt = trimmed || 'Read and solve this picture';
    appendMessage('user', displayPrompt, attached ? {
      imageDataUrl: attached.dataUrl,
      imageName: attached.analysis.filename,
    } : {});
    clearPendingImage();

    setOrbState('thinking', 'THINKING');
    const mediaKind = typeof brain.peekMediaIntent === 'function'
      ? brain.peekMediaIntent(displayPrompt, Boolean(attached && attached.analysis))
      : null;
    const isMediaGen = Boolean(mediaKind && pytorchBridge && pytorchBridge.online);
    const thinkingEl = isMediaGen
      ? appendMediaProgressIndicator(mediaKind)
      : appendThinkingIndicator();
    const jobSessionId = currentSessionId;
    activeJob = { sessionId: jobSessionId, thinkingEl };
    const t0 = performance.now();

    let mediaPollTimer = null;
    if (isMediaGen) {
      const stageEl = thinkingEl.querySelector('.chat-media-stage');
      const pctEl = thinkingEl.querySelector('.chat-media-pct');
      const fillEl = thinkingEl.querySelector('.chat-media-fill');
      mediaPollTimer = setInterval(async () => {
        try {
          const st = await pytorchBridge.getImageStatus();
          if (st && typeof st.progress === 'number' && st.progress > 0) {
            const pct = Math.max(5, Math.min(100, Math.round(st.progress)));
            if (stageEl && st.stage) stageEl.textContent = st.stage;
            if (pctEl) pctEl.textContent = `${pct}%`;
            if (fillEl) fillEl.style.width = `${pct}%`;
          }
        } catch (_) {
          // ignore transient poll errors
        }
      }, 350);
    }

    // Yield to browser paint, then simulate natural thinking pause
    const fastStreamDelay = !isMediaGen && pytorchBridge && pytorchBridge.online ? 50 : (isMediaGen ? 80 : 480);
    await new Promise((resolve) => setTimeout(resolve, fastStreamDelay));
    let result;
    let streamingEl = null;
    let streamingTextEl = null;
    let streamingSpeedEl = null;
    let streamTokenCount = 0;
    let streamStartMs = 0;
    try {
      if (!generationAborted) {
        result = await brain.processAsync(displayPrompt, attached ? attached.analysis : null, {
          onToken: (_tok, accumulated) => {
            if (generationAborted || currentSessionId !== jobSessionId) return;
            const now = performance.now();
            if (!streamingEl) {
              thinkingEl.remove();
              streamStartMs = now;
              streamingEl = document.createElement('div');
              streamingEl.className = 'msg ai streaming';
              streamingTextEl = document.createElement('div');
              streamingSpeedEl = document.createElement('div');
              streamingSpeedEl.className = 'msg-token-speed';
              streamingEl.appendChild(streamingTextEl);
              streamingEl.appendChild(streamingSpeedEl);
              messagesEl.appendChild(streamingEl);
              setOrbState('speaking', 'RESPONDING');
            }
            streamTokenCount += 1;
            const elapsedSec = Math.max(0.05, (now - streamStartMs) / 1000);
            const tokPerSec = streamTokenCount / elapsedSec;
            streamingTextEl.innerHTML = formatRichText(accumulated);
            streamingSpeedEl.textContent = streamTokenCount > 1
              ? `⚡ ${tokPerSec.toFixed(1)} tok/s · ${streamTokenCount} tok`
              : '⚡ streaming…';
            messagesEl.scrollTop = messagesEl.scrollHeight;
          },
        });
      }
    } finally {
      if (mediaPollTimer) clearInterval(mediaPollTimer);
      isGenerating = false;
      activeJob = null;
      setSendWorking(false);
    }
    const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
    const tokenStats = streamTokenCount > 0 && streamStartMs > 0
      ? (() => {
          const sec = Math.max(0.05, (performance.now() - streamStartMs) / 1000);
          return { tokens: streamTokenCount, elapsedSec: sec, tokPerSec: streamTokenCount / sec };
        })()
      : null;

    thinkingEl.remove();
    if (streamingEl) streamingEl.remove();
    if (generationAborted || (result && result.aborted)) {
      if (currentSessionId === jobSessionId) {
        appendMessage('ai', 'Generation stopped.', { intent: 'aborted', trace: ['Stopped by user.'] });
      } else {
        saveChatHistoryItem('ai', 'Generation stopped.', { intent: 'aborted', trace: ['Stopped by user.'] }, jobSessionId);
      }
      setOrbState('idle', 'ONLINE');
      return;
    }
    const traceWithTime = Array.isArray(result.trace)
      ? [...result.trace, `Thinking time: ${elapsedMs}ms`]
      : [`Thinking time: ${elapsedMs}ms`];

    if (currentSessionId === jobSessionId) {
      appendMessage('ai', result.reply, { ...result, tokenStats, trace: traceWithTime });
    } else {
      saveChatHistoryItem('ai', result.reply, { ...result, tokenStats, trace: traceWithTime }, jobSessionId);
    }
    if (voiceReplyToggle && voiceReplyToggle.checked) {
      speakText(result.reply);
    } else {
      // Brief visual pulse even when voice is muted
      setOrbState('speaking', 'RESPONDING');
      pulseOrbSpeaking();
      setTimeout(() => setOrbState('idle', 'ONLINE'), 550);
    }
    refreshInspector(result.intent);
    if (typeof window.refreshNeuralSchema === 'function') {
      window.refreshNeuralSchema(result.intent, traceWithTime, displayPrompt);
    }
  }

  if (voiceReplyToggle) {
    voiceReplyToggle.addEventListener('change', () => {
      if (!voiceReplyToggle.checked && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    });
  }

  if (voiceMicBtn) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      voiceMicBtn.style.display = 'none';
    } else {
      const recognition = new SpeechRec();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      voiceMicBtn.addEventListener('click', () => {
        voiceMicBtn.classList.add('listening');
        voiceMicBtn.textContent = '🎙️';
        setOrbState('listening', 'LISTENING');
        recognition.start();
      });

      recognition.addEventListener('result', (event) => {
        const transcript = event.results[0] && event.results[0][0] ? event.results[0][0].transcript : '';
        if (transcript) {
          handleUserInput(transcript);
        }
      });

      recognition.addEventListener('end', () => {
        voiceMicBtn.classList.remove('listening');
        voiceMicBtn.textContent = '🎤';
        if (aiOrbEl && aiOrbEl.classList.contains('state-listening')) {
          setOrbState('idle', 'ONLINE');
        }
      });

      recognition.addEventListener('error', () => {
        voiceMicBtn.classList.remove('listening');
        voiceMicBtn.textContent = '🎤';
      });
    }
  }

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = chatInput.value;
    chatInput.value = '';
    handleUserInput(val);
  });

  quickMemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const k = memKeyInput.value.trim();
    const v = memValInput.value.trim();
    if (!k || !v) return;
    brain.memory.remember(k, v);
    memKeyInput.value = '';
    memValInput.value = '';
    refreshInspector('memory_store');
  });

  clearMemBtn.addEventListener('click', () => {
    brain.memory.clearLongTerm();
    refreshInspector('memory_clear');
  });

  document.querySelectorAll('.quick-prompts .chip, .hero-cards-grid .chip, .chip[data-prompt]').forEach((chip) => {
    chip.addEventListener('click', () => {
      handleUserInput(chip.getAttribute('data-prompt') || '');
      chatInput.focus();
    });
  });

  // Training Menu handlers
  teachPairForm.addEventListener('submit', (e) => {
    e.preventDefault();
    brain.language.teachPair(pairPatternInput.value, pairResponseInput.value);
    pairPatternInput.value = '';
    pairResponseInput.value = '';
    refreshTrainingMenu();
  });

  pairSearchInput.addEventListener('input', refreshTrainingMenu);

  teachWordForm.addEventListener('submit', (e) => {
    e.preventDefault();
    brain.language.teachWord(
      vocabWordInput.value,
      vocabMeaningInput.value,
      vocabLangInput.value || 'General'
    );
    vocabWordInput.value = '';
    vocabMeaningInput.value = '';
    vocabLangInput.value = '';
    refreshTrainingMenu();
  });

  trainCorpusForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const rawText = corpusInput.value;
    const res = brain.language.trainCorpus(rawText);
    if (brain.llm) {
      brain.llm.train(brain.language.data.corpus, { epochs: 3 });
    }
    corpusInput.value = '';
    corpusFeedbackEl.textContent = `Trained ${res.sentencesAdded} sentence(s), +${res.tokensAdded} tokens!`;
    refreshTrainingMenu();
  });

  if (trainLlmBtn) {
    trainLlmBtn.addEventListener('click', () => {
      if (!brain.llm) return;
      const epochs = Number(llmEpochsSelect ? llmEpochsSelect.value : 25) || 25;
      const samples = [
        ...(window.AILLM ? window.AILLM.DEFAULT_CONVERSATIONS : []),
        ...brain.language.data.corpus,
        ...brain.language.data.pairs.slice(0, 60).map((p) => ({
          prompt: p.pattern,
          response: p.responses[0],
        })),
      ];
      const info = brain.llm.train(samples, { epochs, lr: 0.15 });
      corpusFeedbackEl.textContent = `Transformer trained (${epochs} epochs)! Loss: ${info.loss}, Vocab: ${info.vocabSize}`;
      refreshTrainingMenu();
    });
  }

  // Starter English packs
  document.getElementById('pack-casual').addEventListener('click', () => {
    brain.language.teachPair('what is up', "Not much, {name}! Just keeping my brain sharp.");
    brain.language.teachPair('tell me a joke', 'Why do programmers prefer dark mode? Because light attracts bugs!');
    brain.language.teachPair('you are smart', 'Thanks {name}! I get smarter every time you train me.');
    refreshTrainingMenu();
  });

  const packTechBtn = document.getElementById('pack-tech');
  if (packTechBtn) {
    packTechBtn.addEventListener('click', () => {
      brain.language.teachPair('what is debugging', 'Debugging is finding and fixing the root cause of an error.');
      brain.language.teachPair('how to write clean code', 'Keep functions small, name things clearly, and test often, {name}!');
      brain.language.teachWord('refactoring', 'restructuring code without changing its behavior', 'English');
      refreshTrainingMenu();
    });
  }

  exportBtn.addEventListener('click', () => {
    const blob = new Blob([brain.language.exportJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nova-ai-training.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  importInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        brain.language.importJSON(reader.result);
        refreshTrainingMenu();
      } catch (err) {
        alert(`Could not import training file: ${err.message}`);
      }
    };
    reader.readAsText(file);
    importInput.value = '';
  });

  resetTrainingBtn.addEventListener('click', () => {
    brain.language.reset();
    refreshTrainingMenu();
  });

  const CHAT_DB_NAME = 'nan_ai_sessions_db';
  const CHAT_STORE_NAME = 'sessions';
  const ACTIVE_SESSION_KEY = 'nan_ai_active_session_id';
  const chatHistoryListEl = document.getElementById('chat-history-list');
  const newChatBtn = document.getElementById('new-chat-btn');
  const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
  const appShellEl = document.querySelector('.app-shell');

  if (sidebarToggleBtn && appShellEl) {
    sidebarToggleBtn.addEventListener('click', () => {
      appShellEl.classList.toggle('sidebar-collapsed');
    });
  }

  let currentSessionId = null;
  let sessionsCache = [];

  function openChatDB() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(CHAT_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(CHAT_STORE_NAME)) {
          db.createObjectStore(CHAT_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function loadAllSessions() {
    try {
      const db = await openChatDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(CHAT_STORE_NAME, 'readonly');
        const req = tx.objectStore(CHAT_STORE_NAME).getAll();
        req.onsuccess = () => {
          const list = Array.isArray(req.result) ? req.result : [];
          list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
          resolve(list);
        };
        req.onerror = () => resolve([]);
      });
    } catch (_) {
      return [];
    }
  }

  async function putSession(session) {
    try {
      const db = await openChatDB();
      const tx = db.transaction(CHAT_STORE_NAME, 'readwrite');
      tx.objectStore(CHAT_STORE_NAME).put(session);
    } catch (_) {}
  }

  async function deleteSessionById(id) {
    try {
      const db = await openChatDB();
      const tx = db.transaction(CHAT_STORE_NAME, 'readwrite');
      tx.objectStore(CHAT_STORE_NAME).delete(id);
    } catch (_) {}
  }

  async function clearAllChatHistory() {
    try {
      const db = await openChatDB();
      const tx = db.transaction(CHAT_STORE_NAME, 'readwrite');
      tx.objectStore(CHAT_STORE_NAME).clear();
    } catch (_) {}
  }

  function cloneMetaForDB(meta) {
    if (!meta || typeof meta !== 'object') return {};
    const out = {};
    if (meta.intent) out.intent = meta.intent;
    if (Array.isArray(meta.trace)) out.trace = meta.trace;
    if (meta.imageName) out.imageName = meta.imageName;
    if (typeof meta.imageDataUrl === 'string') out.imageDataUrl = meta.imageDataUrl;
    if (meta.generatedImage && meta.generatedImage.dataUrl) out.generatedImage = meta.generatedImage;
    if (meta.generatedVideo && meta.generatedVideo.dataUrl) out.generatedVideo = meta.generatedVideo;
    return out;
  }

  function renderSessionSidebar() {
    if (!chatHistoryListEl) return;
    chatHistoryListEl.innerHTML = '';
    if (!sessionsCache.length) {
      const empty = document.createElement('li');
      empty.className = 'chat-history-empty';
      empty.textContent = 'No saved chats yet';
      chatHistoryListEl.appendChild(empty);
      return;
    }
    sessionsCache.forEach((sess) => {
      const li = document.createElement('li');
      li.className = `chat-history-item${sess.id === currentSessionId ? ' active' : ''}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chat-history-btn';
      btn.textContent = sess.title || 'New chat';
      btn.title = sess.title || 'New chat';
      btn.addEventListener('click', () => {
        switchToSession(sess.id);
        // Also switch to chat-view when clicking a chat history item
        const chatNav = document.querySelector('.nav-btn[data-view="chat-view"]');
        if (chatNav) chatNav.click();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'chat-history-del';
      del.textContent = '×';
      del.title = 'Delete chat';
      del.addEventListener('click', async (e) => {
        e.stopPropagation();
        await deleteSessionById(sess.id);
        sessionsCache = sessionsCache.filter((s) => s.id !== sess.id);
        if (currentSessionId === sess.id) {
          if (sessionsCache.length > 0) {
            switchToSession(sessionsCache[0].id);
          } else {
            startNewChatSession();
          }
        } else {
          renderSessionSidebar();
        }
      });

      li.appendChild(btn);
      li.appendChild(del);
      chatHistoryListEl.appendChild(li);
    });
  }

  function switchToSession(sessionId) {
    const sess = sessionsCache.find((s) => s.id === sessionId);
    if (!sess) return;
    currentSessionId = sess.id;
    try { localStorage.setItem(ACTIVE_SESSION_KEY, currentSessionId); } catch (_) {}
    messagesEl.innerHTML = '';
    if (Array.isArray(sess.messages) && sess.messages.length > 0) {
      setWelcomeHeroVisible(false);
      sess.messages.forEach((item) => {
        appendMessage(item.role, item.text, { ...(item.meta || {}), _skipSave: true });
      });
    } else {
      setWelcomeHeroVisible(true);
    }
    if (activeJob && activeJob.sessionId === sess.id && activeJob.thinkingEl) {
      setWelcomeHeroVisible(false);
      messagesEl.appendChild(activeJob.thinkingEl);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
    renderSessionSidebar();
  }

  function startNewChatSession() {
    const newId = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    currentSessionId = newId;
    try { localStorage.setItem(ACTIVE_SESSION_KEY, newId); } catch (_) {}
    messagesEl.innerHTML = '';
    setWelcomeHeroVisible(true);
    renderSessionSidebar();
  }

  async function saveChatHistoryItem(role, text, meta, targetSessionId = null) {
    const sid = targetSessionId || currentSessionId || `chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    if (!targetSessionId && !currentSessionId) {
      currentSessionId = sid;
    }
    let sess = sessionsCache.find((s) => s.id === sid);
    if (!sess) {
      const titleSeed = role === 'user' && text ? String(text).trim() : 'New chat';
      sess = {
        id: sid,
        title: titleSeed.length > 36 ? `${titleSeed.slice(0, 36)}…` : titleSeed,
        updatedAt: Date.now(),
        messages: [],
      };
      sessionsCache.unshift(sess);
    } else {
      if (role === 'user' && (sess.title === 'New chat' || !sess.title) && text) {
        const t = String(text).trim();
        sess.title = t.length > 36 ? `${t.slice(0, 36)}…` : t;
      }
      sess.updatedAt = Date.now();
      sessionsCache = [sess, ...sessionsCache.filter((s) => s.id !== sess.id)];
    }
    sess.messages.push({
      role,
      text: String(text || ''),
      meta: cloneMetaForDB(meta),
      ts: Date.now(),
    });
    if (!targetSessionId) {
      try { localStorage.setItem(ACTIVE_SESSION_KEY, sess.id); } catch (_) {}
    }
    renderSessionSidebar();
    await putSession(sess);
  }

  loadAllSessions().then((list) => {
    sessionsCache = list;
    let savedActive = '';
    try { savedActive = localStorage.getItem(ACTIVE_SESSION_KEY) || ''; } catch (_) {}
    const target = sessionsCache.find((s) => s.id === savedActive) || sessionsCache[0];
    if (target) {
      switchToSession(target.id);
    } else {
      startNewChatSession();
    }
  });

  if (newChatBtn) {
    newChatBtn.addEventListener('click', () => {
      startNewChatSession();
      const chatNav = document.querySelector('.nav-btn[data-view="chat-view"]');
      if (chatNav) chatNav.click();
      if (chatInput) chatInput.focus();
    });
  }

  const clearChatBtn = document.getElementById('clear-chat-btn');
  if (clearChatBtn) {
    clearChatBtn.addEventListener('click', async () => {
      await clearAllChatHistory();
      sessionsCache = [];
      startNewChatSession();
    });
  }
  refreshInspector('ready');

  // =========================================================================
  // Vision Trainer (Shapes, Letters A-Z/a-z & Numbers 0-9)
  // =========================================================================
  if (window.AIVision) {
    const vision = new window.AIVision.ShapeClassifier();
    const canvas = document.getElementById('vision-canvas');
    const ctx = canvas.getContext('2d');
    const clearBtn = document.getElementById('vision-clear-btn');
    const predictBtn = document.getElementById('vision-predict-btn');
    const resultEl = document.getElementById('vision-result');
    const trainForm = document.getElementById('vision-train-form');
    const labelInput = document.getElementById('vision-label-input');
    const categorySelect = document.getElementById('vision-category-select');
    const samplesListEl = document.getElementById('vision-samples-list');
    const clearCustomBtn = document.getElementById('vision-clear-custom-btn');
    const navVisionCountEl = document.getElementById('nav-vision-count');
    const classesCountEl = document.getElementById('vision-classes-count');
    const builtinCountEl = document.getElementById('vision-builtin-count');
    const customCountEl = document.getElementById('vision-custom-count');

    let drawing = false;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#ffffff';

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * canvas.width,
        y: ((clientY - rect.top) / rect.height) * canvas.height,
      };
    }

    function startDraw(e) {
      drawing = true;
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(pos.x + 0.01, pos.y + 0.01);
      ctx.stroke();
    }

    function moveDraw(e) {
      if (!drawing) return;
      e.preventDefault();
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }

    function endDraw() {
      drawing = false;
    }

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', endDraw);
    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    window.addEventListener('touchend', endDraw);

    function getNormalizedGrid() {
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return window.AIVision.normalizeImageData(img.data, canvas.width, canvas.height);
    }

    function refreshVisionUI() {
      const stats = vision.getStats();
      navVisionCountEl.textContent = stats.totalClasses;
      classesCountEl.textContent = stats.totalClasses;
      builtinCountEl.textContent = stats.builtInCount;
      customCountEl.textContent = stats.customCount;

      samplesListEl.innerHTML = '';
      if (vision.customSamples.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty-state';
        li.textContent = 'No custom drawings trained yet.';
        samplesListEl.appendChild(li);
        return;
      }
      for (const s of vision.customSamples) {
        const li = document.createElement('li');
        li.className = 'trained-item';
        const body = document.createElement('div');
        body.className = 'trained-item-body';
        const pat = document.createElement('span');
        pat.className = 'trained-pattern';
        pat.textContent = `${s.label} (${s.category})`;
        body.appendChild(pat);
        li.appendChild(body);
        samplesListEl.appendChild(li);
      }
    }

    clearBtn.addEventListener('click', () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      resultEl.innerHTML = 'Draw a shape, letter, or number and click <strong>Recognize</strong>.';
    });

    predictBtn.addEventListener('click', () => {
      const grid = getNormalizedGrid();
      const sum = grid.reduce((a, b) => a + b, 0);
      if (sum < 0.5) {
        resultEl.textContent = 'Canvas is empty — please draw something first!';
        return;
      }
      const top = vision.predict(grid, 3);
      const best = top[0];
      const others = top.slice(1).map((t) => `${t.label} (${t.confidence}%)`).join(' • ');
      resultEl.innerHTML = `<strong>Recognized: ${best.label}</strong> (${best.category}, ${best.confidence}%)` +
        (others ? `<br><span class="hint">Also close: ${others}</span>` : '');
    });

    trainForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const grid = getNormalizedGrid();
      const sum = grid.reduce((a, b) => a + b, 0);
      if (sum < 0.5) {
        resultEl.textContent = 'Please draw the shape/character before training!';
        return;
      }
      const label = labelInput.value.trim();
      const cat = categorySelect.value;
      vision.trainSample(label, grid, cat);
      labelInput.value = '';
      resultEl.innerHTML = `Trained <strong>${label}</strong> (${cat})! Draw again and click Recognize.`;
      refreshVisionUI();
    });

    clearCustomBtn.addEventListener('click', () => {
      vision.clearCustom();
      refreshVisionUI();
    });

    refreshVisionUI();
  }

  // Nan AI runs 100% locally using its built-in Neural Core, Memory, Dictionary & MiniTransformerLLM.

  // =========================================================================
  // Neural Schema View: Live Telemetry & Interactive Pipeline Simulator
  // =========================================================================
  (function initSchemaView() {
    const formatEl = document.getElementById('schema-format');
    const paramsEl = document.getElementById('schema-params');
    const dimsEl = document.getElementById('schema-dims');
    const lastIntentEl = document.getElementById('schema-last-intent');
    const gainNodesEl = document.getElementById('schema-gain-nodes');
    const traceOutEl = document.getElementById('schema-trace-out');
    const testForm = document.getElementById('schema-test-form');
    const testInput = document.getElementById('schema-test-input');
    const flowNodes = document.querySelectorAll('.schema-node');
    const schemaOrbEl = document.getElementById('schema-orb');
    const schemaOrbStateEl = document.getElementById('schema-orb-state');
    const nnSvg = document.getElementById('schema-nn-svg');
    const nnActiveEl = document.getElementById('schema-nn-active');
    const lossCanvas = document.getElementById('schema-loss-chart');
    const curveLabelEl = document.getElementById('schema-curve-label');
    const ctrlEpochs = document.getElementById('ctrl-epochs');
    const ctrlLr = document.getElementById('ctrl-lr');
    const ctrlTemp = document.getElementById('ctrl-temp');
    const valEpochs = document.getElementById('val-epochs');
    const valLr = document.getElementById('val-lr');
    const valTemp = document.getElementById('val-temp');
    const retrainBtn = document.getElementById('schema-retrain-btn');
    const trackListEl = document.getElementById('schema-track-list');
    const clearTrackBtn = document.getElementById('schema-clear-track-btn');
    const rewardTotalEl = document.getElementById('schema-reward-total');

    const lossHistory = [];
    const trackRecords = [];
    let totalEpochsRun = 0;
    let totalRewardScore = 0;

    window.recordSchemaReward = function (delta, replyText) {
      totalRewardScore += delta;
      if (rewardTotalEl) {
        rewardTotalEl.textContent = (totalRewardScore >= 0 ? '+' : '') + totalRewardScore;
      }
      // Continuous / Reinforcement update on positive reward
      if (delta > 0 && brain.llm && replyText) {
        const clean = String(replyText).slice(0, 140);
        brain.llm.train([clean], { epochs: 1, lr: 0.08 });
      }
      if (brain.schema) {
        brain.schema.applyReward(delta, brain.lastSchemaId);
        if (gainNodesEl) {
          const s = brain.schema.getSummary();
          gainNodesEl.textContent = `${s.gain} • ${s.totalNodes}`;
        }
      }
      trackRecords.unshift({
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        input: `RL Feedback (${delta > 0 ? '+1' : '-1'})`,
        intent: 'reinforcement_update',
        bucket: 'neural',
      });
      if (trackRecords.length > 30) trackRecords.pop();
      renderTrackRecord();
    };

    let currentGraphPattern = 'cascade';
    let lastGraphBucket = 'input';

    function isNodeHotForPattern(pattern, cIdx, nIdx, colLen, bucketIdx, totalCols) {
      if (cIdx === totalCols - 1) {
        return nIdx === bucketIdx || (pattern !== 'spotlight' && nIdx % 4 === bucketIdx && nIdx >= 4);
      }
      const center = (colLen - 1) / 2;
      switch (pattern) {
        case 'spotlight': {
          const dist = Math.abs(nIdx - center);
          return cIdx >= 1 && cIdx <= totalCols - 2 && dist <= 2.2 && ((cIdx + bucketIdx) % 2 === 0 || dist <= 1.1);
        }
        case 'wave': {
          const phase = Math.sin(cIdx * 0.95 + nIdx * 0.58 + bucketIdx * 1.1);
          return phase > 0.2;
        }
        case 'radial': {
          const dx = (cIdx - (totalCols - 1) / 2) / 1.8;
          const dy = (nIdx - center) / 4.2;
          const r = Math.hypot(dx, dy);
          return (r > 0.35 && r < 0.88) || r < 0.24;
        }
        case 'diamond':
          return (cIdx + nIdx + bucketIdx) % 2 === 0 && Math.abs(nIdx - center) <= (cIdx <= 2 ? cIdx + 2.5 : totalCols - cIdx + 2);
        case 'schema': {
          const gain = brain.schema ? brain.schema.getSummary().gain : 0.65;
          const threshold = 1 - Math.max(0.25, Math.min(0.85, gain));
          const hash = Math.abs(Math.sin((cIdx + 1) * 12.9898 + (nIdx + 1) * 78.233 + bucketIdx * 3.17));
          return (hash % 1) > threshold;
        }
        case 'cascade':
        default:
          return (nIdx + cIdx) % 3 === bucketIdx % 3 || (cIdx === 0 && nIdx % 4 === bucketIdx);
      }
    }

    function renderNeuralGraph(activeBucket, patternOverride) {
      if (!nnSvg) return;
      lastGraphBucket = activeBucket || lastGraphBucket || 'input';
      const pattern = patternOverride || currentGraphPattern || 'cascade';

      const cols = [
        { x: 56, nodes: 12, labels: ['tok_0', 'tok_1', 'tok_2', 'tok_3', 'tok_4', 'tok_5', 'mem', 'ctx', 'goal', 'gain', 'focus', 'bias'] },
        { x: 134, nodes: 14, labels: [] },
        { x: 214, nodes: 16, labels: [] },
        { x: 294, nodes: 14, labels: [] },
        { x: 374, nodes: 12, labels: [] },
        { x: 446, nodes: 10, labels: ['input', 'tools', 'language', 'neural', 'schema', 'memory', 'math', 'code', 'vision', 'goal'] },
      ];
      const bucketIdx = { input: 0, tools: 1, language: 2, neural: 3 }[lastGraphBucket] ?? 0;

      const positions = cols.map((col, cIdx) => {
        const arr = [];
        const step = 250 / (col.nodes + 1);
        for (let i = 0; i < col.nodes; i++) {
          arr.push({
            x: col.x,
            y: 15 + step * (i + 1),
            label: col.labels[i] || '',
            hot: isNodeHotForPattern(pattern, cIdx, i, col.nodes, bucketIdx, cols.length),
          });
        }
        return arr;
      });

      let svgHtml = '';
      // Draw connections
      for (let c = 0; c < positions.length - 1; c++) {
        for (let i = 0; i < positions[c].length; i++) {
          for (let j = 0; j < positions[c + 1].length; j++) {
            const src = positions[c][i];
            const dst = positions[c + 1][j];
            const isHot = src.hot && dst.hot;
            const isSemi = !isHot && (src.hot || dst.hot) && ((i + j + c) % 5 === 0);
            if (!isHot && !isSemi && (i + j) % 3 !== 0) continue; // Keep dense 78-node mesh crisp
            const stroke = isHot
              ? 'rgba(34, 211, 238, 0.72)'
              : isSemi
                ? 'rgba(56, 189, 248, 0.20)'
                : 'rgba(56, 189, 248, 0.07)';
            const width = isHot ? '1.35' : '0.65';
            svgHtml += `<line x1="${src.x}" y1="${src.y}" x2="${dst.x}" y2="${dst.y}" stroke="${stroke}" stroke-width="${width}" />`;
          }
        }
      }

      // Draw neurons (points)
      const totalCols = positions.length;
      positions.forEach((col, cIdx) => {
        col.forEach((pt, nIdx) => {
          const isOutHot = cIdx === totalCols - 1 && nIdx === bucketIdx;
          const isHot = pt.hot;
          const r = isOutHot ? 6.2 : isHot ? 4.4 : 3.5;
          const fill = isOutHot
            ? '#22d3ee'
            : isHot
              ? '#38bdf8'
              : '#0f172a';
          const stroke = isOutHot || isHot ? '#a5f3fc' : 'rgba(56, 189, 248, 0.42)';
          if (isOutHot || isHot) {
            svgHtml += `<circle cx="${pt.x}" cy="${pt.y}" r="${r + 3.2}" fill="none" stroke="rgba(34, 211, 238, ${isOutHot ? 0.45 : 0.25})" stroke-width="1" />`;
          }
          svgHtml += `<circle cx="${pt.x}" cy="${pt.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.35" />`;
          if (pt.label) {
            const lx = cIdx === totalCols - 1 ? pt.x + 11 : pt.x - 9;
            const anchor = cIdx === totalCols - 1 ? 'start' : 'end';
            svgHtml += `<text x="${lx}" y="${pt.y + 3}" fill="${isOutHot || isHot ? '#67e8f9' : '#8ea4c8'}" font-size="9" font-family="monospace" text-anchor="${anchor}">${pt.label}</text>`;
          }
        });
      });

      nnSvg.innerHTML = svgHtml;
      if (nnActiveEl) nnActiveEl.textContent = `Active: ${lastGraphBucket} (${pattern})`;
    }

    document.querySelectorAll('.nn-pattern-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentGraphPattern = btn.dataset.pattern || 'cascade';
        document.querySelectorAll('.nn-pattern-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderNeuralGraph(lastGraphBucket, currentGraphPattern);
      });
    });

    function renderLossChart() {
      if (!lossCanvas) return;
      const ctx = lossCanvas.getContext('2d');
      const w = lossCanvas.width;
      const h = lossCanvas.height;
      ctx.clearRect(0, 0, w, h);

      if (curveLabelEl) {
        curveLabelEl.textContent = `Training Curve (${totalEpochsRun} epochs)`;
      }

      if (lossHistory.length === 0) {
        ctx.fillStyle = '#8ea4c8';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Click "Retrain Neural Network" to plot live training loss', w / 2, h / 2 + 4);
        return;
      }

      const maxLoss = Math.max(...lossHistory, 1);
      const minLoss = Math.min(...lossHistory, 0);
      const span = Math.max(0.2, maxLoss - minLoss);

      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      lossHistory.forEach((val, idx) => {
        const x = lossHistory.length === 1 ? w / 2 : 16 + (idx / (lossHistory.length - 1)) * (w - 32);
        const y = h - 18 - ((val - minLoss) / span) * (h - 34);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Latest loss label
      const last = lossHistory[lossHistory.length - 1];
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`loss: ${last}`, w - 10, 16);
    }

    function renderTrackRecord() {
      if (!trackListEl) return;
      trackListEl.innerHTML = '';
      if (trackRecords.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty-state';
        li.textContent = 'No interactions recorded yet. Chat or run a trace above!';
        trackListEl.appendChild(li);
        return;
      }
      for (const rec of trackRecords) {
        const li = document.createElement('li');
        li.className = 'trained-item';
        const body = document.createElement('div');
        body.className = 'trained-item-body';
        const pat = document.createElement('span');
        pat.className = 'trained-pattern';
        pat.textContent = `[${rec.time}] "${rec.input}"`;
        const rep = document.createElement('span');
        rep.className = 'track-meta';
        rep.textContent = `Route: ${rec.bucket.toUpperCase()} • Intent: ${rec.intent}`;
        body.appendChild(pat);
        body.appendChild(rep);
        li.appendChild(body);
        trackListEl.appendChild(li);
      }
    }

    // Interactive Architecture & File Map Treemap
    const archTreemapEl = document.getElementById('arch-treemap');
    const archPathEl = document.getElementById('arch-insp-path');
    const archRoleEl = document.getElementById('arch-insp-role');
    const archGroupEl = document.getElementById('arch-insp-group');
    const archDescEl = document.getElementById('arch-insp-desc');
    const archRouteBadge = document.getElementById('arch-active-route');

    const ARCH_COLUMNS = [
      [
        {
          title: 'ai/knowledge/',
          files: [
            { path: 'ai/websters-dictionary.js', name: 'websters-dictionary.js', size: '22.9 MB', sizeCls: 'span-2', role: 'Offline Webster Dictionary', desc: 'Full offline English dictionary dataset (200K+ words) for instant definitions without internet.' },
            { path: 'ai/wordnet-dictionary.js', name: 'wordnet-dictionary.js', size: '14.9 MB', sizeCls: 'tall', role: 'WordNet Lexical Graph', desc: 'Synonyms, antonyms, and semantic word relationships used by dictionary.js.' },
            { path: 'ai/chapters-knowledge.js', name: 'chapters-knowledge.js', size: '182 KB', sizeCls: 'tall', role: 'Study Chapters Knowledge', desc: 'Structured study notes and chapter explanations for Science, Math, and Social topics.' },
            { path: 'ai/world-knowledge.js', name: 'world-knowledge.js', size: '107 KB', role: 'World Facts Base', desc: 'Offline factual Q&A knowledge base (countries, capitals, history, science).' },
            { path: 'ai/dictionary.js', name: 'dictionary.js', size: '94 KB', role: 'Dictionary Lookup Engine', desc: 'Indexes Webster + WordNet data for fast word lookup, spelling, and examples.' },
            { path: 'ai/formulas-knowledge.js', name: 'formulas-knowledge.js', size: '44 KB', role: 'Math & Physics Formulas', desc: 'Formula reference and step-by-step equation solver definitions.' },
            { path: 'ai/language.js', name: 'language.js', size: '14 KB', role: 'Language & Phrase Corpus', desc: 'Handles multilingual phrase matching and custom user-taught vocabulary.' },
            { path: 'ai/phrases-1000.js', name: 'phrases-1000.js', size: '12 KB', role: 'Built-in Chat Phrases', desc: 'Starter conversational pairs and quick-reply patterns.' },
          ],
        },
      ],
      [
        {
          title: 'ai/core/',
          files: [
            { path: 'ai/app.js', name: 'app.js', size: '110 KB', sizeCls: 'span-2', role: 'UI Controller & Chat History', desc: 'Manages all views, IndexedDB chat history, live CPU/RAM bar, Stop button, Voice TTS, Face Swap, and Enhance studios.' },
            { path: 'ai/brain.js', name: 'brain.js', size: '76 KB', sizeCls: 'tall', role: 'Central Intent Router', desc: 'Routes every prompt: math, memory, picture reading, image generation/editing, or Ollama nan2-2b-local.' },
            { path: 'ai/llm.js', name: 'llm.js', size: '93 KB', role: 'Local JS Transformer', desc: 'Browser-side lightweight Transformer + training pairs when running offline without backend.' },
            { path: 'ai/styles.css', name: 'styles.css', size: '54 KB', role: 'Theme & Studio Bento CSS', desc: 'Emerald dark chat UI + Studio Bento design system for all non-chat menus.' },
            { path: 'ai/index.html', name: 'index.html', size: '45 KB', role: 'Main App Shell', desc: 'Defines sidebar, Chat view, Server, Face Swap, Enhance, Nan Tag, Train, Vision, Architecture, and Lab views.' },
            { path: 'ai/image-reader.js', name: 'image-reader.js', size: '22 KB', role: 'Picture Reader & OCR', desc: 'Reads attached photos, extracts colors/text/math problems, and feeds Brain.' },
            { path: 'ai/vision.js', name: 'vision.js', size: '14 KB', role: 'Browser Vision CNN', desc: 'Recognizes 69 hand-drawn shapes, letters, and digits on the Vision canvas.' },
            { path: 'ai/pytorch-bridge.js', name: 'pytorch-bridge.js', size: '12 KB', role: 'HTTP/Abort Bridge', desc: 'Connects frontend to 127.0.0.1:8001 (or Kaggle URL), handles AbortController Stop & model selection.' },
            { path: 'ai/neural-schema.js', name: 'neural-schema.js', size: '10 KB', role: 'McCauley Neural Schema', desc: 'Tracks node activations, gain (Eq. 9.1), and RL reward updates.' },
            { path: 'ai/calculator.js', name: 'calculator.js', size: '9 KB', role: 'Math & Step Solver', desc: 'Evaluates arithmetic, percentages, equations, and stores last ans.' },
            { path: 'ai/memory.js', name: 'memory.js', size: '5 KB', role: 'Long-Term Memory', desc: 'Saves and recalls user facts ("remember my name is...") in localStorage.' },
          ],
        },
        {
          title: 'mobile-ai/',
          files: [
            { path: 'mobile-ai/index.html', name: 'index.html', size: '7 KB', role: 'Mobile Studio UI', desc: 'Mobile-first UI focused on Image Generation, Face Swap, and Kaggle GPU connection.' },
            { path: 'mobile-ai/app.js', name: 'app.js', size: '13 KB', role: 'Mobile Controller', desc: 'Connects phone browser to Kaggle trycloudflare.com URL for Diffusers & Face Swap.' },
            { path: 'mobile-ai/nan_ai_mobile_kaggle.ipynb', name: 'nan_ai_mobile_kaggle.ipynb', size: '16 KB', role: 'Kaggle T4 GPU Notebook', desc: 'Runs Nan AI backend on free Kaggle T4 GPU with Cloudflare tunnel for mobile.' },
          ],
        },
      ],
      [
        {
          title: 'ai/pytorch/',
          files: [
            { path: 'ai/pytorch/image_gen_pytorch.py', name: 'image_gen_pytorch.py', size: '64 KB', sizeCls: 'span-2', role: 'Diffusers & ControlNet Engine', desc: 'Runs all 9 SD models (nanimg-4 .. nanstable1.5), ControlNet Canny (sd15_canny), img2img, and Nan Tag watermarks.' },
            { path: 'ai/pytorch/server.py', name: 'server.py', size: '29 KB', sizeCls: 'tall', role: 'Backend HTTP Server (:8001)', desc: 'Connects Ollama (nan2-2b-local), Diffusers, Face Swap, Enhance, Vision, and live CPU/RAM sampler.' },
            { path: 'ai/pytorch/face_swap_pytorch.py', name: 'face_swap_pytorch.py', size: '24 KB', sizeCls: 'tall', role: 'Face Swap & GFPGAN/ESRGAN', desc: 'InsightFace + InSwapper 128 for photo/video face swap plus GFPGAN 1.4 & Real-ESRGAN 2x enhance.' },
            { path: 'ai/pytorch/llm_pytorch.py', name: 'llm_pytorch.py', size: '21 KB', role: 'PyTorch Transformer LLM', desc: 'Local RMSNorm + RoPE + GQA + SwiGLU PyTorch Transformer model & trainer.' },
            { path: 'ai/pytorch/schema_pytorch.py', name: 'schema_pytorch.py', size: '3.6 KB', role: 'PyTorch Schema Engine', desc: 'Backend McCauley Neural Schema state & RL reward updates.' },
            { path: 'ai/pytorch/vision_pytorch.py', name: 'vision_pytorch.py', size: '3.1 KB', role: 'PyTorch Vision CNN', desc: 'Conv2d (1->16->32) backend classifier for 16x16 drawings.' },
            { path: 'ai/start_nan_ai.py', name: 'start_nan_ai.py', size: '10 KB', role: 'One-Click Launcher', desc: 'Serves frontend (:8000), proxies /pt-api, and starts/stops server.py + permanent ngrok tunnel.' },
          ],
        },
      ],
    ];

    let selectedArchPath = 'ai/brain.js';

    function activeFilesForIntent(intent) {
      const base = new Set(['ai/index.html', 'ai/app.js', 'ai/brain.js']);
      const i = String(intent || '').toLowerCase();
      if (i.includes('image_gen') || i.includes('image_edit')) {
        base.add('ai/pytorch-bridge.js');
        base.add('ai/pytorch/server.py');
        base.add('ai/pytorch/image_gen_pytorch.py');
      } else if (i.includes('calculation')) {
        base.add('ai/calculator.js');
      } else if (i.includes('memory')) {
        base.add('ai/memory.js');
      } else if (i.includes('dictionary')) {
        base.add('ai/dictionary.js');
        base.add('ai/websters-dictionary.js');
        base.add('ai/wordnet-dictionary.js');
      } else if (i.includes('image_')) {
        base.add('ai/image-reader.js');
        base.add('ai/vision.js');
      } else if (i && i !== 'ready' && i !== 'idle') {
        base.add('ai/pytorch-bridge.js');
        base.add('ai/pytorch/server.py');
      }
      return base;
    }

    function selectArchFile(file, groupTitle) {
      selectedArchPath = file.path;
      if (archPathEl) archPathEl.textContent = file.path;
      if (archRoleEl) archRoleEl.textContent = file.role;
      if (archGroupEl) archGroupEl.textContent = groupTitle;
      if (archDescEl) archDescEl.textContent = file.desc;
      if (archTreemapEl) {
        archTreemapEl.querySelectorAll('.arch-tile').forEach((el) => {
          el.classList.toggle('is-selected', el.dataset.path === selectedArchPath);
        });
      }
    }

    window.renderArchTreemap = function (intent) {
      if (!archTreemapEl) return;
      const activeSet = activeFilesForIntent(intent);
      if (archRouteBadge) archRouteBadge.textContent = `Route: ${intent || 'ready'}`;
      archTreemapEl.innerHTML = '';

      ARCH_COLUMNS.forEach((colGroups) => {
        const colEl = document.createElement('div');
        colEl.className = 'arch-col';

        colGroups.forEach((grp) => {
          const grpEl = document.createElement('div');
          grpEl.className = 'arch-group';

          const titleEl = document.createElement('div');
          titleEl.className = 'arch-group-title';
          titleEl.textContent = grp.title;
          grpEl.appendChild(titleEl);

          const tilesEl = document.createElement('div');
          tilesEl.className = 'arch-tiles';

          grp.files.forEach((file) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `arch-tile ${file.sizeCls || ''}`.trim();
            btn.dataset.path = file.path;
            if (file.path === selectedArchPath) btn.classList.add('is-selected');
            if (activeSet.has(file.path)) btn.classList.add('is-active');

            const nameSpan = document.createElement('span');
            nameSpan.className = 'arch-tile-name';
            nameSpan.textContent = file.name;

            const metaSpan = document.createElement('span');
            metaSpan.className = 'arch-tile-meta';
            metaSpan.textContent = `${file.size} • ${file.role}`;

            btn.appendChild(nameSpan);
            btn.appendChild(metaSpan);
            btn.addEventListener('click', () => selectArchFile(file, grp.title));
            btn.addEventListener('mouseenter', () => selectArchFile(file, grp.title));
            tilesEl.appendChild(btn);
          });

          grpEl.appendChild(tilesEl);
          colEl.appendChild(grpEl);
        });

        archTreemapEl.appendChild(colEl);
      });
    };

    window.renderArchTreemap('ready');

    function routeBucketForIntent(intent) {
      if (!intent) return 'input';
      if (
        intent.startsWith('calculation') ||
        intent.startsWith('memory_') ||
        intent.startsWith('dictionary_') ||
        intent === 'vocabulary_lookup' ||
        intent === 'time' ||
        intent === 'date'
      ) {
        return 'tools';
      }
      if (
        intent.startsWith('language_') ||
        intent.startsWith('natural_') ||
        intent === 'greeting' ||
        intent === 'help' ||
        intent === 'identity' ||
        intent === 'learn_meaning'
      ) {
        return 'language';
      }
      if (intent === 'llm_generate' || intent === 'chat_llm') {
        return 'neural';
      }
      return 'input';
    }

    window.refreshNeuralSchema = function (intent, trace, inputText) {
      if (brain.llm && formatEl && paramsEl && dimsEl) {
        const info = brain.llm.getArchitectureInfo();
        formatEl.textContent = info.format || 'GGUF v3';
        paramsEl.textContent = info.parameters.toLocaleString();
        dimsEl.textContent = `${info.nLayers}L • d=${info.dModel} • ${info.nHeads}H`;
      }
      if (intent && lastIntentEl) {
        lastIntentEl.textContent = intent;
      }
      if (brain.schema && gainNodesEl) {
        const s = brain.schema.getSummary();
        gainNodesEl.textContent = `${s.gain} • ${s.totalNodes}`;
      }
      const bucket = routeBucketForIntent(intent);
      if (schemaOrbEl && schemaOrbStateEl) {
        schemaOrbStateEl.textContent = bucket.toUpperCase();
        schemaOrbEl.classList.remove('state-thinking', 'state-speaking');
        schemaOrbEl.classList.add(bucket === 'neural' ? 'state-speaking' : 'state-thinking');
        schemaOrbEl.style.setProperty('--orb-scale', '1.07');
        setTimeout(() => {
          schemaOrbEl.classList.remove('state-thinking', 'state-speaking');
          schemaOrbEl.style.setProperty('--orb-scale', '1');
        }, 650);
      }
      flowNodes.forEach((node) => {
        node.classList.toggle(
          'active-route',
          node.dataset.route === 'input' || node.dataset.route === bucket
        );
      });
      renderNeuralGraph(bucket);
      if (typeof window.renderArchTreemap === 'function') {
        window.renderArchTreemap(intent);
      }
      if (inputText) {
        trackRecords.unshift({
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          input: inputText,
          intent,
          bucket,
        });
        if (trackRecords.length > 30) trackRecords.pop();
        renderTrackRecord();
      }
      if (traceOutEl && Array.isArray(trace)) {
        traceOutEl.textContent =
          (inputText ? `Input: "${inputText}"\nIntent: ${intent}\n\n` : '') +
          trace.map((t, i) => `${i + 1}. ${t}`).join('\n');
      }
    };

    if (testForm) {
      testForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const val = testInput.value.trim();
        if (!val) return;
        const res = await brain.processAsync(val);
        window.refreshNeuralSchema(res.intent, res.trace, val);
      });
    }

    document.querySelectorAll('.schema-chip').forEach((chip) => {
      chip.addEventListener('click', async () => {
        const sample = chip.dataset.sample || '';
        if (testInput) testInput.value = sample;
        const res = await brain.processAsync(sample);
        window.refreshNeuralSchema(res.intent, res.trace, sample);
      });
    });

    if (ctrlEpochs && valEpochs) {
      ctrlEpochs.addEventListener('input', () => { valEpochs.textContent = ctrlEpochs.value; });
    }
    if (ctrlLr && valLr) {
      ctrlLr.addEventListener('input', () => { valLr.textContent = Number(ctrlLr.value).toFixed(3); });
    }
    if (ctrlTemp && valTemp) {
      ctrlTemp.addEventListener('input', () => {
        valTemp.textContent = Number(ctrlTemp.value).toFixed(2);
        if (brain.llm) brain.llm.temperature = Number(ctrlTemp.value);
      });
    }
    if (retrainBtn) {
      retrainBtn.addEventListener('click', async () => {
        if (!brain.llm || retrainBtn.disabled) return;
        const originalLabel = retrainBtn.textContent;
        retrainBtn.disabled = true;
        try {
          const epochs = Number(ctrlEpochs ? ctrlEpochs.value : 15) || 15;
          const lr = Number(ctrlLr ? ctrlLr.value : 0.12) || 0.12;
          const samples = [
            ...(window.AILLM ? window.AILLM.DEFAULT_CONVERSATIONS : []),
            ...brain.language.data.corpus.slice(0, 12),
          ];
          // Run small batches asynchronously so the UI stays responsive and plots live
          const trainer = (brain.llm.importedTinyLlama && !brain.llm._localTrainer && window.AILLM)
            ? (brain.llm._localTrainer = new window.AILLM.MiniTransformerLLM({ nLayers: 2, dModel: 64, nHeads: 4, nKvHeads: 2, dFF: 128 }))
            : brain.llm;
          const chunk = Math.max(1, Math.ceil(epochs / 6));
          let completed = 0;
          for (let e = 0; e < epochs; e += chunk) {
            const runEpochs = Math.min(chunk, epochs - e);
            retrainBtn.textContent = `Retraining... (${completed}/${epochs})`;
            await new Promise((r) => setTimeout(r, 0));
            let out;
            if (pytorchBridge && pytorchBridge.online) {
              out = await pytorchBridge.trainLLM(samples.slice(0, 40), runEpochs, Math.max(0.0005, lr * 0.03));
            } else {
              out = trainer.train(samples, { epochs: runEpochs, lr });
              if (trainer !== brain.llm) {
                brain.llm.trainSteps = trainer.trainSteps;
                brain.llm.lastLoss = trainer.lastLoss;
              }
            }
            completed += runEpochs;
            if (typeof out.loss === 'number') lossHistory.push(out.loss);
            totalEpochsRun += runEpochs;
            renderLossChart();
            refreshTrainingMenu();
          }
          if (brain.schema) {
            brain.schema.applyReward(1, brain.lastSchemaId);
          }
          window.refreshNeuralSchema('llm_retrain', [
            `Retrained for ${epochs} epochs (lr=${lr})`,
            `Latest loss: ${lossHistory[lossHistory.length - 1] ?? '—'}`,
          ], 'Retrain Neural Network');
        } catch (err) {
          console.error('[Nan AI] Retrain error:', err);
          if (curveLabelEl) curveLabelEl.textContent = `Retrain error: ${err.message}`;
        } finally {
          retrainBtn.disabled = false;
          retrainBtn.textContent = originalLabel;
        }
      });
    }
    if (clearTrackBtn) {
      clearTrackBtn.addEventListener('click', () => {
        trackRecords.length = 0;
        renderTrackRecord();
      });
    }

    renderLossChart();
    renderTrackRecord();
    window.refreshNeuralSchema('ready', ['Brain initialized', 'Neural Schema ready']);
  })();

  // =========================================================================
  // PyTorch Server Menu: Start/Stop Controls & Full Parameter Telemetry
  // =========================================================================
  (function initPyTorchView() {
    const navPill = document.getElementById('nav-pytorch-status');
    const statusBadge = document.getElementById('nan-ai-status');
    const startBtn = document.getElementById('pt-start-btn');
    const stopBtn = document.getElementById('pt-stop-btn');
    const tunnelStartBtn = document.getElementById('pt-tunnel-start-btn');
    const tunnelStopBtn = document.getElementById('pt-tunnel-stop-btn');
    const tunnelBanner = document.getElementById('pt-tunnel-banner');
    const tunnelUrlEl = document.getElementById('pt-tunnel-url');
    const tunnelCopyBtn = document.getElementById('pt-tunnel-copy-btn');
    const remoteUrlInput = document.getElementById('pt-remote-url');
    const colabStartBtn = document.getElementById('pt-colab-start-btn');
    const colabLlmStartBtn = document.getElementById('pt-colab-llm-start-btn');
    const colabStopBtn = document.getElementById('pt-colab-stop-btn');
    const remoteConnectBtn = document.getElementById('pt-remote-connect-btn');
    const remoteResetBtn = document.getElementById('pt-remote-reset-btn');
    const copyKaggleBtn = document.getElementById('pt-copy-kaggle-btn');
    const refreshBtn = document.getElementById('pt-refresh-btn');
    const copyCmdBtn = document.getElementById('pt-copy-cmd-btn');
    const trainLlmBtn = document.getElementById('pt-train-llm-btn');
    const loadDiffusersBtn = document.getElementById('pt-load-diffusers-btn');
    const trainImgBtn = document.getElementById('pt-train-img-btn');
    const msgEl = document.getElementById('pt-control-msg');

    const statStatus = document.getElementById('pt-stat-status');
    const statDevice = document.getElementById('pt-stat-device');
    const statTotal = document.getElementById('pt-stat-total-params');
    const statLoss = document.getElementById('pt-stat-llm-loss');

    const llmSpecs = document.getElementById('pt-llm-specs');
    const imgSpecs = document.getElementById('pt-img-specs');
    const visionSpecs = document.getElementById('pt-vision-specs');
    const schemaSpecs = document.getElementById('pt-schema-specs');
    const diffStageEl = document.getElementById('pt-diffusers-stage');
    const diffPctEl = document.getElementById('pt-diffusers-pct');
    const diffFillEl = document.getElementById('pt-diffusers-fill');
    const diffMetaEl = document.getElementById('pt-diffusers-meta');
    const diffusersModelSelect = document.getElementById('pt-diffusers-model');
    const imageRestrictionSelect = document.getElementById('pt-image-restriction');
    const apiBaseUrlEl = document.getElementById('pt-api-base-url');
    const apiKeyValEl = document.getElementById('pt-api-key-val');
    const apiCopyUrlBtn = document.getElementById('pt-api-copy-url-btn');
    const apiCopyKeyBtn = document.getElementById('pt-api-copy-key-btn');
    const apiRegenKeyBtn = document.getElementById('pt-api-regen-key-btn');
    const apiCurlBtn = document.getElementById('pt-api-curl-btn');
    let diffPollTimer = null;
    const chatLlmSelect = document.getElementById('chat-llm-model');
    const composerLlmSelect = document.getElementById('composer-llm-model');

    const IMAGE_MODEL_ALIASES = {
      'stabilityai/sd-turbo': 'nanimg-4',
      'SimianLuo/LCM_Dreamshaper_v7': 'nandreamv7',
      'Lykon/dreamshaper-8': 'nandream8',
      'SG161222/Realistic_Vision_V5.1_noVAE': 'nanrealv5.1',
      'emilianJR/epiCRealism': 'nanepic2',
      'Lykon/AnyLoRA': 'nanloRa',
      'hakurei/waifu-diffusion': 'nanwaifu',
      'eimiss/EimisAnimeDiffusion_1.0v': 'naneimis',
      'dreamlike-art/dreamlike-anime-1.0': 'nandreamanime',
      'Ojimi/anime-kawai-diffusion': 'nankawai',
      'stable-diffusion-v1-5/stable-diffusion-v1-5': 'nanstable1.5',
    };

    function formatImageModelName(modelId) {
      return IMAGE_MODEL_ALIASES[modelId] || modelId || 'nanimg-4';
    }

    function populateLlmSelectOptions(selectEl, current) {
      if (!selectEl) return;
      selectEl.innerHTML = '';
      const opts = [
        ['gemma2-2b-local:latest', 'nan2-2b-local'],
        ['nan-1.7-local:latest', 'nan-1.7-local'],
        ['nan-0.6-local:latest', 'nan-0.6-local'],
        ['pytorch-local', 'Nan AI PyTorch LLM'],
      ];
      for (const [val, label] of opts) {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = label;
        selectEl.appendChild(opt);
      }
      selectEl.value = current;
    }

    function syncChatLlmOptions() {
      if (!pytorchBridge) return;
      const allowedModels = new Set(['gemma2-2b-local:latest', 'nan-1.7-local:latest', 'nan-0.6-local:latest', 'pytorch-local']);
      const rawCurrent = typeof pytorchBridge.getLlmModel === 'function'
        ? pytorchBridge.getLlmModel()
        : 'gemma2-2b-local:latest';
      const current = allowedModels.has(rawCurrent) ? rawCurrent : 'gemma2-2b-local:latest';
      if (rawCurrent !== current && typeof pytorchBridge.setLlmModel === 'function') {
        pytorchBridge.setLlmModel(current);
      }
      populateLlmSelectOptions(chatLlmSelect, current);
      populateLlmSelectOptions(composerLlmSelect, current);
    }

    if ((chatLlmSelect || composerLlmSelect) && pytorchBridge) {
      syncChatLlmOptions(null);
      const onModelChange = (sourceEl) => {
        const nextVal = sourceEl.value;
        if (typeof pytorchBridge.setLlmModel === 'function') {
          pytorchBridge.setLlmModel(nextVal);
        }
        if (chatLlmSelect && chatLlmSelect !== sourceEl) chatLlmSelect.value = nextVal;
        if (composerLlmSelect && composerLlmSelect !== sourceEl) composerLlmSelect.value = nextVal;
        refreshPyTorchView();
      };
      if (chatLlmSelect) chatLlmSelect.addEventListener('change', () => onModelChange(chatLlmSelect));
      if (composerLlmSelect) composerLlmSelect.addEventListener('change', () => onModelChange(composerLlmSelect));
    }

    function renderSpecList(el, rows) {
      if (!el) return;
      el.innerHTML = rows
        .map(([k, v]) => `<li><span>${k}</span><strong>${v}</strong></li>`)
        .join('');
    }

    async function refreshPyTorchView() {
      if (!pytorchBridge) return;
      const info = await pytorchBridge.checkHealth();
      const launcher = isSharedChatOnly ? null : await pytorchBridge.getLauncherStatus();

      if (launcher && launcher.tunnelRunning) {
        if (tunnelStartBtn) tunnelStartBtn.hidden = true;
        if (tunnelStopBtn) tunnelStopBtn.hidden = false;
        if (tunnelBanner) tunnelBanner.hidden = false;
        if (tunnelUrlEl) {
          const u = launcher.tunnelUrl || 'Connecting...';
          tunnelUrlEl.textContent = u;
          tunnelUrlEl.href = launcher.tunnelUrl || '#';
        }
        if (apiBaseUrlEl) {
          apiBaseUrlEl.textContent = launcher.tunnelUrl
            ? `${launcher.tunnelUrl.replace(/\/+$/, '')}/v1`
            : 'http://127.0.0.1:8001/v1';
        }
      } else {
        if (tunnelStartBtn) tunnelStartBtn.hidden = false;
        if (tunnelStopBtn) tunnelStopBtn.hidden = true;
        if (tunnelBanner) tunnelBanner.hidden = true;
        if (apiBaseUrlEl) apiBaseUrlEl.textContent = 'http://127.0.0.1:8001/v1';
      }

      if (info && !isSharedChatOnly && apiKeyValEl && typeof pytorchBridge.getApiKey === 'function') {
        try {
          const kd = await pytorchBridge.getApiKey();
          if (kd && kd.apiKey) apiKeyValEl.textContent = kd.apiKey;
        } catch (_) {}
      }

      if (!isSharedChatOnly && (colabStartBtn || colabStopBtn || colabLlmStartBtn) && typeof pytorchBridge.getColabStatus === 'function') {
        try {
          const cs = await pytorchBridge.getColabStatus();
          if (colabStartBtn) colabStartBtn.hidden = Boolean(cs && cs.running);
          if (colabStopBtn) colabStopBtn.hidden = !(cs && (cs.running || cs.starting));
          if (colabLlmStartBtn) {
            colabLlmStartBtn.disabled = Boolean(cs && cs.llmStarting);
            colabLlmStartBtn.textContent = cs && cs.llmStarting
              ? 'Starting LLM Server...'
              : (cs && cs.llmRunning ? '✓ LLM Server Running' : '▶ LLM Server Start');
          }
        } catch (_) {}
      }

      if (info) {
        syncChatLlmOptions(info);
        if (navPill) navPill.textContent = 'Online';
        if (statusBadge) {
          statusBadge.textContent = `Nan AI: PyTorch (${info.device})`;
          statusBadge.title = `PyTorch ${info.torchVersion} • ${(info.totalParameters || info.llmParameters).toLocaleString()} params`;
        }
        const activeLlm = typeof pytorchBridge.getLlmModel === 'function'
          ? pytorchBridge.getLlmModel()
          : 'gemma2-2b-local:latest';
        const oInfo = info.ollamaInfo || {};
        const diff = info.diffusers || {};
        const usingOllama = activeLlm !== 'pytorch-local' && oInfo && Number(oInfo.parameters) > 0;
        const activeLlmParams = usingOllama
          ? Number(oInfo.parameters)
          : (info.llmParameters || 0);
        const diffParams = Number(diff.parameters || 0);
        const otherParams = (info.visionParameters || 0) + (info.schemaParameters || 0) + (info.imageGenParameters || 0) + diffParams;

        if (statStatus) statStatus.textContent = 'ONLINE (8001)';
        if (statDevice) statDevice.textContent = `${info.torchVersion} • ${info.device.toUpperCase()}`;
        if (statTotal) statTotal.textContent = (activeLlmParams + otherParams).toLocaleString();
        if (statLoss) statLoss.textContent = usingOllama
          ? `${oInfo.quantization || 'GGUF'} • ${oInfo.parameterSize || '2.6B'}`
          : `${info.llmLoss ?? '—'} • ${info.llmSteps ?? 0}`;
        if (msgEl) {
          msgEl.innerHTML = `<strong>PyTorch Server is ONLINE</strong> at <code>http://127.0.0.1:8001</code> (${info.cudaAvailable ? 'CUDA GPU' : 'CPU'} mode). Checkpoint: <code>${info.checkpointPath || 'ai/pytorch/checkpoints/nan_ai_llm_v2.pt'}</code>`;
        }

        if (usingOllama) {
          const sizeGb = oInfo.sizeBytes ? `${(oInfo.sizeBytes / (1024 ** 3)).toFixed(2)} GB` : '—';
          const archFamily = String(oInfo.family || 'gemma2').replace(/^gemma2$/i, 'nan2');
          const activeDisplay = String(oInfo.model || activeLlm)
            .replace('gemma2-2b-local:latest', 'nan2-2b-local')
            .replace(/:latest$/, '');
          const kvHeadsLabel = Array.isArray(oInfo.nKvHeads)
            ? `hybrid (${Array.from(new Set(oInfo.nKvHeads)).join('/')})`
            : (oInfo.nKvHeads ?? '—');
          renderSpecList(llmSpecs, [
            ['Active Model', activeDisplay],
            ['Parameters', `${Number(oInfo.parameters).toLocaleString()} (${oInfo.parameterSize || '2.6B'})`],
            ['Architecture', `${archFamily} • ${String(oInfo.format || 'gguf').toUpperCase()} (${oInfo.quantization || 'Q4_K_M'})`],
            ['Layers / d_model', `${oInfo.layers ?? '—'} layers • d=${oInfo.dModel ?? '—'}`],
            ['Heads / KV Heads', `${oInfo.nHeads ?? '—'} Q • ${kvHeadsLabel} KV`],
            ['FFN Dim / Context', `d_ff=${oInfo.dFF ?? '—'} • ctx=${oInfo.contextLength ?? '—'}`],
            ['Model Size', sizeGb],
          ]);
        } else {
          const cfg = info.llmConfig || {};
          renderSpecList(llmSpecs, [
            ['Parameters', (info.llmParameters || 0).toLocaleString()],
            ['Architecture', 'RMSNorm + RoPE + GQA + SwiGLU'],
            ['Layers / d_model', `${cfg.layers ?? 3} layers • d=${cfg.dModel ?? 128}`],
            ['Heads / KV Heads', `${cfg.nHeads ?? 4} Q • ${cfg.nKvHeads ?? 2} KV`],
            ['FFN Dim / Seq Len', `d_ff=${cfg.dFF ?? 256} • max_seq=${cfg.maxSeqLen ?? 96}`],
            ['Vocab / Pairs', `${info.vocabSize ?? 0} tokens • ${cfg.pairsIndexed ?? 0} pairs`],
            ['Train Steps / Loss', `${info.llmSteps ?? 0} steps • loss=${info.llmLoss ?? '—'}`],
          ]);
        }

        const diffLoaded = Boolean(info.diffusersLoaded || diff.loaded);
        const diffLoading = Boolean(info.diffusersLoading || diff.loading);
        const diffPct = diffLoaded ? 100 : (diff.progress ?? 0);
        if (diffStageEl) {
          diffStageEl.textContent = diffLoaded
            ? 'Diffusers: Ready'
            : diffLoading
              ? `Diffusers: ${diff.stage || 'Loading...'}`
              : diff.error
                ? `Diffusers Error: ${diff.error}`
                : 'Diffusers: Idle (click Load Diffusers)';
        }
        if (diffPctEl) diffPctEl.textContent = `${diffPct}%`;
        if (diffFillEl) diffFillEl.style.width = `${diffPct}%`;
        if (diffMetaEl) {
          diffMetaEl.textContent = `Model: ${formatImageModelName(info.diffusersModel || 'stabilityai/sd-turbo')} • Cache: ${diff.cacheMb ?? 0} MB`;
        }
        const selectedModel = diffusersModelSelect ? diffusersModelSelect.value : 'stabilityai/sd-turbo';
        const activeModel = info.diffusersModel || 'stabilityai/sd-turbo';
        const isDifferentModel = diffLoaded && selectedModel !== activeModel;
        if (loadDiffusersBtn) {
          loadDiffusersBtn.disabled = diffLoading || (diffLoaded && !isDifferentModel);
          loadDiffusersBtn.textContent = isDifferentModel
            ? 'Switch Model'
            : diffLoaded
              ? 'Diffusers Ready'
              : diffLoading
                ? `Loading (${diffPct}%)`
                : 'Load Diffusers';
        }
        if (diffLoading && !diffPollTimer) {
          diffPollTimer = setInterval(refreshPyTorchView, 1500);
        } else if (!diffLoading && diffPollTimer) {
          clearInterval(diffPollTimer);
          diffPollTimer = null;
        }

        const imgRows = [];
        if (diffLoaded && Number(diff.parameters) > 0) {
          imgRows.push(['Diffusers Parameters', Number(diff.parameters).toLocaleString()]);
          if (diff.unetParameters || diff.vaeParameters || diff.textEncoderParameters) {
            const uM = Math.round((diff.unetParameters || 0) / 1e6);
            const vM = Math.round((diff.vaeParameters || 0) / 1e6);
            const tM = Math.round((diff.textEncoderParameters || 0) / 1e6);
            imgRows.push(['UNet / VAE / Text Enc', `${uM}M • ${vM}M • ${tM}M`]);
          }
        }
        imgRows.push(
          ['Encoder Parameters', (info.imageGenParameters || 0).toLocaleString()],
          ['Renderer', diffLoaded ? `Diffusers (${formatImageModelName(info.diffusersModel)})` : 'PyTorch Tensor FBM + ACES Filmic'],
          ['Diffusers Status', diffLoaded ? 'READY' : diffLoading ? `LOADING (${diffPct}%)` : info.diffusersInstalled ? 'Installed (click Load Diffusers)' : 'Not installed'],
          ['Visual Concepts', String(info.imageGenConcepts ?? 16)],
          ['Prompt Tokens', String(info.imageGenTokens ?? 0)],
          ['Trained Epochs / Loss', `${info.imageGenEpochs ?? 0} epochs • loss=${info.imageGenLoss ?? '—'}`]
        );
        renderSpecList(imgSpecs, imgRows);

        renderSpecList(visionSpecs, [
          ['Parameters', (info.visionParameters || 0).toLocaleString()],
          ['Backbone', 'Conv2d(1→16→32) + BatchNorm + Pool'],
          ['Learned Classes', String(info.visionClasses ?? 0)],
          ['Training Samples', String(info.visionSamples ?? 0)],
        ]);

        renderSpecList(schemaSpecs, [
          ['Parameters', (info.schemaParameters || 0).toLocaleString()],
          ['Total Nodes', String(info.schemaNodes ?? 20)],
          ['System Gain (Eq. 9.1)', String(info.schemaGain ?? '0.84')],
          ['Cycle / Spotlight', `#${info.schemaCycle ?? 0} • ${info.schemaSpotlight ?? 'schema_chat'}`],
        ]);
      } else {
        if (navPill) navPill.textContent = 'Offline';
        if (statusBadge) statusBadge.textContent = 'Nan AI: Local Neural Core';
        if (statStatus) statStatus.textContent = 'OFFLINE';
        if (statDevice) statDevice.textContent = 'Not running';
        if (statTotal) statTotal.textContent = '—';
        if (statLoss) statLoss.textContent = '—';
        if (msgEl) {
          msgEl.innerHTML = launcher && launcher.launcher
            ? 'PyTorch Server is offline. Click <strong>▶ Start PyTorch Server</strong> above to launch it directly.'
            : 'PyTorch Server is offline. Run <code>py -3.13 ai/start_nan_ai.py</code> (enables one-click Start/Stop here) or <code>py -3.13 ai/pytorch/server.py</code> in a terminal.';
        }
        const offlineRows = [['Status', 'Server offline (JS fallback active)']];
        renderSpecList(llmSpecs, offlineRows);
        renderSpecList(imgSpecs, offlineRows);
        renderSpecList(visionSpecs, offlineRows);
        renderSpecList(schemaSpecs, offlineRows);
      }
    }

    if (startBtn) {
      startBtn.addEventListener('click', async () => {
        if (!pytorchBridge) return;
        startBtn.disabled = true;
        const orig = startBtn.textContent;
        startBtn.textContent = 'Starting...';
        try {
          await pytorchBridge.startServer();
          await refreshPyTorchView();
        } catch (_) {
          if (msgEl) {
            msgEl.innerHTML = 'Direct start requires launching with <code>py -3.13 ai/start_nan_ai.py</code> (or run <code>py -3.13 ai/pytorch/server.py</code> directly in your terminal).';
          }
        } finally {
          startBtn.disabled = false;
          startBtn.textContent = orig;
        }
      });
    }

    if (stopBtn) {
      stopBtn.addEventListener('click', async () => {
        if (!pytorchBridge) return;
        try {
          await pytorchBridge.stopServer();
          await refreshPyTorchView();
        } catch (_) {
          if (msgEl) msgEl.textContent = 'Stop is available when launched via start_nan_ai.py.';
        }
      });
    }

    if (tunnelStartBtn) {
      tunnelStartBtn.addEventListener('click', async () => {
        if (!pytorchBridge) return;
        tunnelStartBtn.disabled = true;
        const orig = tunnelStartBtn.textContent;
        tunnelStartBtn.textContent = 'Starting ngrok...';
        try {
          const res = await pytorchBridge.startTunnel('ngrok');
          if (res && res.url && msgEl) {
            msgEl.textContent = `Permanent ngrok tunnel active: ${res.url}`;
          } else if (res && res.error && msgEl) {
            msgEl.textContent = `ngrok error: ${res.error}`;
          }
          await refreshPyTorchView();
        } catch (err) {
          if (msgEl) msgEl.textContent = `Tunnel failed: ${err.message}`;
        } finally {
          tunnelStartBtn.disabled = false;
          tunnelStartBtn.textContent = orig;
        }
      });
    }

    if (tunnelStopBtn) {
      tunnelStopBtn.addEventListener('click', async () => {
        if (!pytorchBridge) return;
        try {
          await pytorchBridge.stopTunnel();
          await refreshPyTorchView();
        } catch (err) {
          if (msgEl) msgEl.textContent = `Stop tunnel failed: ${err.message}`;
        }
      });
    }

    if (remoteUrlInput && pytorchBridge && typeof pytorchBridge.getRemoteUrl === 'function') {
      remoteUrlInput.value = pytorchBridge.getRemoteUrl();
    }

    if (colabStartBtn && pytorchBridge) {
      let colabPollTimer = null;
      const pollColab = async () => {
        const cs = await pytorchBridge.getColabStatus();
        if (cs.status && msgEl && cs.starting) msgEl.textContent = cs.status;
        if (cs.running && cs.url) {
          clearInterval(colabPollTimer);
          colabPollTimer = null;
          if (remoteUrlInput) remoteUrlInput.value = cs.url;
          pytorchBridge.setRemoteUrl(cs.url);
          colabStartBtn.disabled = false;
          colabStartBtn.textContent = '⚡ Start Colab GPU (T4)';
          const info = await pytorchBridge.checkHealth();
          await refreshPyTorchView();
          if (msgEl) {
            msgEl.textContent = info
              ? `Connected to Google Colab GPU (${info.device}) at ${cs.url}!`
              : `Colab tunnel ready at ${cs.url} — click Connect GPU if still warming up.`;
          }
        } else if (cs.status === 'error') {
          clearInterval(colabPollTimer);
          colabPollTimer = null;
          colabStartBtn.disabled = false;
          colabStartBtn.textContent = '⚡ Start Colab GPU (T4)';
          if (msgEl) msgEl.textContent = `Colab error: ${cs.error || 'Failed to start'}`;
          await refreshPyTorchView();
        }
      };
      colabStartBtn.addEventListener('click', async () => {
        colabStartBtn.disabled = true;
        colabStartBtn.textContent = 'Starting Colab T4...';
        if (colabStopBtn) colabStopBtn.hidden = false;
        try {
          const st = await pytorchBridge.startColabGpu();
          if (msgEl) msgEl.textContent = st.status || 'Starting Colab T4 GPU...';
          if (colabPollTimer) clearInterval(colabPollTimer);
          colabPollTimer = setInterval(pollColab, 3000);
        } catch (err) {
          colabStartBtn.disabled = false;
          colabStartBtn.textContent = '⚡ Start Colab GPU (T4)';
          if (msgEl) msgEl.textContent = `Colab failed: ${err.message}`;
        }
      });
    }

    if (colabStopBtn && pytorchBridge) {
      colabStopBtn.addEventListener('click', async () => {
        colabStopBtn.disabled = true;
        try {
          await pytorchBridge.stopColabGpu();
          pytorchBridge.setRemoteUrl('');
          if (remoteUrlInput) remoteUrlInput.value = '';
          await refreshPyTorchView();
          if (msgEl) msgEl.textContent = 'Stopped Colab T4 GPU and switched back to Local Backend.';
        } catch (err) {
          if (msgEl) msgEl.textContent = `Stop Colab failed: ${err.message}`;
        } finally {
          colabStopBtn.disabled = false;
        }
      });
    }

    if (colabLlmStartBtn && pytorchBridge) {
      let colabLlmPoll = null;
      const pollColabLlm = async () => {
        const cs = await pytorchBridge.getColabStatus();
        if (cs.llmStatus && msgEl && cs.llmStarting) msgEl.textContent = cs.llmStatus;
        if (cs.llmRunning) {
          clearInterval(colabLlmPoll);
          colabLlmPoll = null;
          colabLlmStartBtn.disabled = false;
          colabLlmStartBtn.textContent = '✓ LLM Server Running';
          await refreshPyTorchView();
          if (msgEl) msgEl.textContent = 'Colab LLM Server (Ollama) is ready! Select a chat model and start chatting.';
        } else if (cs.llmStatus === 'error') {
          clearInterval(colabLlmPoll);
          colabLlmPoll = null;
          colabLlmStartBtn.disabled = false;
          colabLlmStartBtn.textContent = '▶ LLM Server Start';
          if (msgEl) msgEl.textContent = `LLM Server error: ${cs.llmError || 'Failed to start'}`;
        }
      };
      colabLlmStartBtn.addEventListener('click', async () => {
        colabLlmStartBtn.disabled = true;
        colabLlmStartBtn.textContent = 'Starting LLM Server...';
        try {
          const st = await pytorchBridge.startColabLlm();
          if (msgEl) msgEl.textContent = st.llmStatus || 'Starting Ollama LLM Server on Colab GPU...';
          if (colabLlmPoll) clearInterval(colabLlmPoll);
          colabLlmPoll = setInterval(pollColabLlm, 3000);
        } catch (err) {
          colabLlmStartBtn.disabled = false;
          colabLlmStartBtn.textContent = '▶ LLM Server Start';
          if (msgEl) msgEl.textContent = `LLM Server failed: ${err.message}`;
        }
      });
    }

    if (remoteConnectBtn) {
      remoteConnectBtn.addEventListener('click', async () => {
        if (!pytorchBridge || !remoteUrlInput) return;
        const url = remoteUrlInput.value.trim();
        if (!url) {
          if (msgEl) msgEl.textContent = 'Paste your Kaggle / Remote GPU https://...trycloudflare.com URL first.';
          return;
        }
        pytorchBridge.setRemoteUrl(url);
        remoteConnectBtn.disabled = true;
        remoteConnectBtn.textContent = 'Connecting...';
        try {
          const info = await pytorchBridge.checkHealth();
          await refreshPyTorchView();
          if (info && msgEl) {
            msgEl.textContent = `Connected to Remote GPU (${info.device}) at ${pytorchBridge.baseUrl}!`;
          } else if (msgEl) {
            msgEl.textContent = `Could not reach ${pytorchBridge.baseUrl}/health. Make sure Kaggle tunnel is running.`;
          }
        } finally {
          remoteConnectBtn.disabled = false;
          remoteConnectBtn.textContent = 'Connect GPU';
        }
      });
    }

    if (remoteResetBtn) {
      remoteResetBtn.addEventListener('click', async () => {
        if (!pytorchBridge) return;
        pytorchBridge.setRemoteUrl('');
        if (remoteUrlInput) remoteUrlInput.value = '';
        await refreshPyTorchView();
        if (msgEl) msgEl.textContent = 'Switched back to Local Backend Server.';
      });
    }

    if (copyKaggleBtn) {
      copyKaggleBtn.addEventListener('click', () => {
        const script = [
          '!pip -q install diffusers transformers accelerate safetensors imageio imageio-ffmpeg insightface onnxruntime-gpu opencv-python-headless',
          '!wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -O /tmp/cloudflared && chmod +x /tmp/cloudflared',
          '# Upload your ai/pytorch folder as a Kaggle Dataset or clone your repo, then run:',
          '# python ai/pytorch/server.py &',
          '# /tmp/cloudflared tunnel --url http://127.0.0.1:8001',
        ].join('\n');
        if (navigator.clipboard) navigator.clipboard.writeText(script);
        copyKaggleBtn.textContent = 'Copied!';
        setTimeout(() => { copyKaggleBtn.textContent = 'Copy Kaggle Script'; }, 1600);
      });
    }

    if (tunnelCopyBtn) {
      tunnelCopyBtn.addEventListener('click', () => {
        const url = tunnelUrlEl ? tunnelUrlEl.textContent : '';
        if (url && url.startsWith('http') && navigator.clipboard) {
          navigator.clipboard.writeText(url);
          tunnelCopyBtn.textContent = 'Copied!';
          setTimeout(() => { tunnelCopyBtn.textContent = 'Copy Link'; }, 1500);
        }
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', refreshPyTorchView);
    }

    if (copyCmdBtn) {
      copyCmdBtn.addEventListener('click', () => {
        const cmd = 'py -3.13 ai/start_nan_ai.py';
        if (navigator.clipboard) navigator.clipboard.writeText(cmd);
        copyCmdBtn.textContent = 'Copied!';
        setTimeout(() => { copyCmdBtn.textContent = 'Copy Launch Cmd'; }, 1500);
      });
    }

    if (trainLlmBtn) {
      trainLlmBtn.addEventListener('click', async () => {
        if (!pytorchBridge || !pytorchBridge.online) return;
        trainLlmBtn.disabled = true;
        trainLlmBtn.textContent = 'Training...';
        try {
          const samples = window.AILLM ? window.AILLM.DEFAULT_CONVERSATIONS.slice(0, 48) : [];
          await pytorchBridge.trainLLM(samples, 10, 0.003);
          await refreshPyTorchView();
        } finally {
          trainLlmBtn.disabled = false;
          trainLlmBtn.textContent = 'Train +10 Epochs';
        }
      });
    }

    if (diffusersModelSelect) {
      diffusersModelSelect.addEventListener('change', refreshPyTorchView);
    }

    if (imageRestrictionSelect && pytorchBridge) {
      imageRestrictionSelect.value = pytorchBridge.getImageRestriction() ? 'restricted' : 'unrestricted';
      imageRestrictionSelect.addEventListener('change', async () => {
        const restricted = imageRestrictionSelect.value === 'restricted';
        try {
          await pytorchBridge.setImageRestriction(restricted);
          if (msgEl) {
            msgEl.textContent = restricted
              ? 'Image restriction enabled: 18+ / NSFW prompts are blocked.'
              : 'Image restriction turned off: unrestricted image generation enabled.';
          }
        } catch (err) {
          if (msgEl) msgEl.textContent = `Could not update image restriction: ${err.message}`;
        }
      });
    }

    if (apiCopyUrlBtn && apiBaseUrlEl) {
      apiCopyUrlBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(apiBaseUrlEl.textContent.trim()).then(() => {
          if (msgEl) msgEl.textContent = `Copied API Base URL: ${apiBaseUrlEl.textContent.trim()}`;
        }).catch(() => {});
      });
    }

    if (apiCopyKeyBtn && apiKeyValEl) {
      apiCopyKeyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(apiKeyValEl.textContent.trim()).then(() => {
          if (msgEl) msgEl.textContent = 'Copied Nan AI API Key to clipboard.';
        }).catch(() => {});
      });
    }

    if (apiRegenKeyBtn && pytorchBridge) {
      apiRegenKeyBtn.addEventListener('click', async () => {
        if (!pytorchBridge.online) return;
        try {
          const res = await pytorchBridge.regenerateApiKey();
          if (res && res.apiKey && apiKeyValEl) apiKeyValEl.textContent = res.apiKey;
          if (msgEl) msgEl.textContent = 'Generated new Nan AI API Key. Old key is now invalid.';
        } catch (err) {
          if (msgEl) msgEl.textContent = `Could not regenerate API key: ${err.message}`;
        }
      });
    }

    if (apiCurlBtn) {
      apiCurlBtn.addEventListener('click', () => {
        const baseUrl = apiBaseUrlEl ? apiBaseUrlEl.textContent.trim() : 'http://127.0.0.1:8001/v1';
        const apiKey = apiKeyValEl ? apiKeyValEl.textContent.trim() : 'YOUR_NAN_API_KEY';
        const cmd = `curl ${baseUrl}/chat/completions -H "Content-Type: application/json" -H "Authorization: Bearer ${apiKey}" -d "{\\"model\\":\\"nan-1.7-local\\",\\"messages\\":[{\\"role\\":\\"user\\",\\"content\\":\\"Hello Nan AI!\\"}]}"`;
        navigator.clipboard.writeText(cmd).then(() => {
          if (msgEl) msgEl.textContent = 'Copied curl example to clipboard!';
        }).catch(() => {});
      });
    }

    if (loadDiffusersBtn) {
      loadDiffusersBtn.addEventListener('click', async () => {
        if (!pytorchBridge || !pytorchBridge.online) return;
        const selectedModel = diffusersModelSelect ? diffusersModelSelect.value : 'stabilityai/sd-turbo';
        loadDiffusersBtn.disabled = true;
        loadDiffusersBtn.textContent = 'Starting...';
        if (msgEl) msgEl.textContent = `Starting Hugging Face Diffusers (${selectedModel}) in background... Watch the progress bar below.`;
        try {
          await pytorchBridge.loadDiffusers(selectedModel);
          await refreshPyTorchView();
        } catch (err) {
          if (msgEl) msgEl.textContent = `Diffusers load failed: ${err.message}`;
          loadDiffusersBtn.disabled = false;
          loadDiffusersBtn.textContent = 'Load Diffusers';
        }
      });
    }

    if (trainImgBtn) {
      trainImgBtn.addEventListener('click', async () => {
        if (!pytorchBridge || !pytorchBridge.online) return;
        trainImgBtn.disabled = true;
        trainImgBtn.textContent = 'Training...';
        try {
          await pytorchBridge.trainImage(16);
          await refreshPyTorchView();
        } finally {
          trainImgBtn.disabled = false;
          trainImgBtn.textContent = 'Train +16 Epochs';
        }
      });
    }

    refreshPyTorchView();

    const sysUsageEl = document.getElementById('floating-sys-usage');
    const sysCpuBar = document.getElementById('sys-cpu-bar');
    const sysCpuPct = document.getElementById('sys-cpu-pct');
    const sysRamBar = document.getElementById('sys-ram-bar');
    const sysRamPct = document.getElementById('sys-ram-pct');

    async function pollSystemUsage() {
      if (!pytorchBridge || typeof pytorchBridge.getSystemUsage !== 'function') return;
      const u = await pytorchBridge.getSystemUsage();
      if (!u) {
        if (sysCpuPct) sysCpuPct.textContent = '--%';
        if (sysRamPct) sysRamPct.textContent = '--%';
        if (sysCpuBar) sysCpuBar.style.width = '0%';
        if (sysRamBar) sysRamBar.style.width = '0%';
        if (sysUsageEl) sysUsageEl.title = 'Backend Server offline';
        return;
      }
      const cpu = Math.max(0, Math.min(100, Number(u.cpuPercent) || 0));
      const ram = Math.max(0, Math.min(100, Number(u.ramPercent) || 0));
      if (sysCpuBar) {
        sysCpuBar.style.width = `${cpu}%`;
        sysCpuBar.classList.toggle('is-high', cpu >= 85);
      }
      if (sysCpuPct) sysCpuPct.textContent = `${cpu.toFixed(1).replace(/\.0$/, '')}%`;
      if (sysRamBar) {
        sysRamBar.style.width = `${ram}%`;
        sysRamBar.classList.toggle('is-high', ram >= 85);
      }
      if (sysRamPct) sysRamPct.textContent = `${Math.round(ram)}%`;
      if (sysUsageEl && u.ramTotalGb) {
        sysUsageEl.title = `CPU: ${cpu.toFixed(1)}% • RAM: ${u.ramUsedGb} / ${u.ramTotalGb} GB (${Math.round(ram)}%)`;
      }
    }

    pollSystemUsage();
    setInterval(pollSystemUsage, 2000);
  })();

  // ===== Face Swap Studio View =====
  (() => {
    const srcDrop = document.getElementById('fs-source-drop');
    const srcInput = document.getElementById('fs-source-input');
    const srcPreview = document.getElementById('fs-source-preview');
    const srcPlaceholder = document.getElementById('fs-source-placeholder');
    const srcInfo = document.getElementById('fs-source-info');

    const tgtDrop = document.getElementById('fs-target-drop');
    const tgtInput = document.getElementById('fs-target-input');
    const tgtPreview = document.getElementById('fs-target-preview');
    const tgtVideoPreview = document.getElementById('fs-target-video-preview');
    const tgtPlaceholder = document.getElementById('fs-target-placeholder');
    const tgtInfo = document.getElementById('fs-target-info');

    const swapBtn = document.getElementById('fs-swap-btn');
    const clearBtn = document.getElementById('fs-clear-btn');
    const statusEl = document.getElementById('fs-status');
    const videoBar = document.getElementById('fs-video-bar');
    const videoLimitSelect = document.getElementById('fs-video-limit');
    const videoModeSelect = document.getElementById('fs-video-mode');
    const estTimeEl = document.getElementById('fs-est-time');
    const progressWrap = document.getElementById('fs-progress-wrap');
    const progressBar = document.getElementById('fs-progress-bar');
    const progressPct = document.getElementById('fs-progress-pct');
    const progressStage = document.getElementById('fs-progress-stage');
    const resultCard = document.getElementById('fs-result-card');
    const resultImg = document.getElementById('fs-result-img');
    const resultVideo = document.getElementById('fs-result-video');
    const downloadLink = document.getElementById('fs-download-link');

    if (!srcDrop || !tgtDrop || !swapBtn) return;

    if (resultImg) {
      resultImg.title = 'Click to view fullscreen';
      resultImg.addEventListener('click', () => {
        if (resultImg.src) openImageLightbox(resultImg.src, 'nan-ai-faceswap.png', 'Face Swap Result');
      });
    }

    function formatDuration(sec) {
      const s = Math.max(0, Math.round(sec || 0));
      if (s < 60) return `${s}s`;
      const m = Math.floor(s / 60);
      const rem = s % 60;
      if (m < 60) return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
      const h = Math.floor(m / 60);
      const rm = m % 60;
      return `${h}h ${rm}m`;
    }

    function setSwapProgress(pct, stage) {
      const clamped = Math.max(0, Math.min(100, Math.round(pct || 0)));
      if (progressWrap) progressWrap.hidden = false;
      if (progressBar) progressBar.style.width = `${clamped}%`;
      if (progressPct) progressPct.textContent = `${clamped}%`;
      if (progressStage && stage) progressStage.textContent = stage;
    }

    let sourceDataUrl = '';
    let targetDataUrl = '';
    let targetIsVideo = false;
    let targetVideoDurationSec = 0;

    function updateVideoEstimate() {
      if (!estTimeEl || !videoLimitSelect) return;
      if (!targetIsVideo) return;
      const selectedSec = Number(videoLimitSelect.value || 0);
      const modeVal = videoModeSelect ? videoModeSelect.value : 'fast';
      const rawDur = targetVideoDurationSec > 0 ? targetVideoDurationSec : 30;
      const effSec = selectedSec > 0 ? Math.min(rawDur, selectedSec) : rawDur;
      const estFrames = Math.max(1, Math.round(effSec * 30));
      const secPerFrame = modeVal === 'hq' ? 1.5 : modeVal === 'full' ? 2.5 : 0.7;
      const estProcessSec = Math.max(4, Math.round(estFrames * secPerFrame + 4));
      estTimeEl.textContent = `Video: ${formatDuration(rawDur)} • Processing ${formatDuration(effSec)} (~${estFrames} frames) • Est. time needed: ~${formatDuration(estProcessSec)}`;
    }

    function bindDropBox(dropEl, inputEl, previewImgEl, previewVidEl, placeholderEl, infoEl, allowVideo, onLoaded) {
      const handleFile = (file) => {
        if (!file) return;
        const isImg = file.type.startsWith('image/');
        const isVid = allowVideo && file.type.startsWith('video/');
        if (!isImg && !isVid) return;
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          if (isVid && previewVidEl) {
            previewImgEl.hidden = true;
            previewImgEl.removeAttribute('src');
            previewVidEl.src = dataUrl;
            previewVidEl.hidden = false;
          } else {
            if (previewVidEl) {
              previewVidEl.hidden = true;
              previewVidEl.removeAttribute('src');
            }
            previewImgEl.src = dataUrl;
            previewImgEl.hidden = false;
          }
          placeholderEl.hidden = true;
          infoEl.textContent = file.name;
          onLoaded(dataUrl, isVid);
        };
        reader.readAsDataURL(file);
      };

      dropEl.addEventListener('click', () => inputEl.click());
      dropEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputEl.click();
        }
      });
      inputEl.addEventListener('change', () => {
        if (inputEl.files && inputEl.files[0]) handleFile(inputEl.files[0]);
      });
      dropEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropEl.classList.add('dragover');
      });
      dropEl.addEventListener('dragleave', () => dropEl.classList.remove('dragover'));
      dropEl.addEventListener('drop', (e) => {
        e.preventDefault();
        dropEl.classList.remove('dragover');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleFile(e.dataTransfer.files[0]);
        }
      });
    }

    bindDropBox(srcDrop, srcInput, srcPreview, null, srcPlaceholder, srcInfo, false, (url) => {
      sourceDataUrl = url;
    });
    bindDropBox(tgtDrop, tgtInput, tgtPreview, tgtVideoPreview, tgtPlaceholder, tgtInfo, true, (url, isVid) => {
      targetDataUrl = url;
      targetIsVideo = Boolean(isVid);
      if (videoBar) videoBar.hidden = !targetIsVideo;
      if (!targetIsVideo) {
        targetVideoDurationSec = 0;
      } else {
        updateVideoEstimate();
      }
    });

    if (tgtVideoPreview) {
      tgtVideoPreview.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(tgtVideoPreview.duration) && tgtVideoPreview.duration > 0) {
          targetVideoDurationSec = tgtVideoPreview.duration;
          updateVideoEstimate();
        }
      });
    }

    if (videoLimitSelect) {
      videoLimitSelect.addEventListener('change', updateVideoEstimate);
    }
    if (videoModeSelect) {
      videoModeSelect.addEventListener('change', updateVideoEstimate);
    }

    swapBtn.addEventListener('click', async () => {
      if (!sourceDataUrl || !targetDataUrl) {
        statusEl.textContent = 'Please upload both a Source Face (Box 1) and a Target Image (Box 2) first.';
        return;
      }
      if (!pytorchBridge) {
        statusEl.textContent = 'PyTorch bridge is not loaded.';
        return;
      }
      await pytorchBridge.checkHealth();
      if (!pytorchBridge.online) {
        statusEl.textContent = 'PyTorch Server is offline. Open 🔥 PyTorch Server and start it first.';
        return;
      }

      swapBtn.disabled = true;
      swapBtn.textContent = 'Swapping...';
      statusEl.textContent = 'Swapping face identity...';
      setSwapProgress(8, 'Starting face swap...');
      const pollTimer = setInterval(async () => {
        try {
          const st = await pytorchBridge.getFaceSwapStatus();
          if (st && typeof st.progress === 'number' && st.progress > 0) {
            const etaTxt = typeof st.etaSeconds === 'number' && st.etaSeconds > 0
              ? ` • ~${formatDuration(st.etaSeconds)} left`
              : '';
            setSwapProgress(st.progress, `${st.stage || 'Processing...'}${etaTxt}`);
          }
        } catch (_) {
          // ignore transient poll errors
        }
      }, 300);
      try {
        const maxSec = targetIsVideo && videoLimitSelect ? Number(videoLimitSelect.value || 0) : 0;
        const modeVal = videoModeSelect ? videoModeSelect.value : 'fast';
        const fastMode = modeVal !== 'full';
        const restoreFace = modeVal === 'hq';
        const res = targetIsVideo
          ? await pytorchBridge.swapFaceVideo(sourceDataUrl, targetDataUrl, maxSec, fastMode, restoreFace)
          : await pytorchBridge.swapFace(sourceDataUrl, targetDataUrl);
        const outUrl = res && (res.videoUrl || res.dataUrl);
        if (res && outUrl) {
          setSwapProgress(100, 'Done! Face identity preserved.');
          if (targetIsVideo && resultVideo) {
            resultImg.hidden = true;
            resultImg.removeAttribute('src');
            resultVideo.src = outUrl;
            resultVideo.hidden = false;
            downloadLink.href = outUrl;
            downloadLink.download = 'nan-ai-faceswap.mp4';
            downloadLink.textContent = '⬇ Download MP4';
            statusEl.textContent = `Done! Swapped ${res.swappedFrames}/${res.frames} video frames (${res.width}×${res.height}px @ ${res.fps}fps) — source face identity & audio preserved.`;
          } else {
            if (resultVideo) {
              resultVideo.hidden = true;
              resultVideo.removeAttribute('src');
            }
            resultImg.src = outUrl;
            resultImg.hidden = false;
            downloadLink.href = outUrl;
            downloadLink.download = 'nan-ai-faceswap.png';
            downloadLink.textContent = '⬇ Download PNG';
            statusEl.textContent = `Done! Swapped using ${res.backend} (${res.width}×${res.height}px) — source face identity preserved.`;
          }
          resultCard.hidden = false;
        } else {
          if (progressWrap) progressWrap.hidden = true;
          statusEl.textContent = 'Face swap returned no media.';
        }
      } catch (err) {
        if (progressWrap) progressWrap.hidden = true;
        statusEl.textContent = `Face swap failed: ${err.message}`;
      } finally {
        clearInterval(pollTimer);
        swapBtn.disabled = false;
        swapBtn.textContent = '🎭 Swap Face';
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        sourceDataUrl = '';
        targetDataUrl = '';
        targetIsVideo = false;
        targetVideoDurationSec = 0;
        if (videoBar) videoBar.hidden = true;
        srcInput.value = '';
        tgtInput.value = '';
        srcPreview.hidden = true;
        srcPreview.removeAttribute('src');
        srcPlaceholder.hidden = false;
        srcInfo.textContent = 'No image';
        tgtPreview.hidden = true;
        tgtPreview.removeAttribute('src');
        if (tgtVideoPreview) {
          tgtVideoPreview.hidden = true;
          tgtVideoPreview.removeAttribute('src');
        }
        tgtPlaceholder.hidden = false;
        tgtInfo.textContent = 'No image/video';
        if (progressWrap) progressWrap.hidden = true;
        if (progressBar) progressBar.style.width = '0%';
        if (progressPct) progressPct.textContent = '0%';
        resultCard.hidden = true;
        resultImg.hidden = true;
        resultImg.removeAttribute('src');
        if (resultVideo) {
          resultVideo.hidden = true;
          resultVideo.removeAttribute('src');
        }
        statusEl.textContent = 'Upload a Source Face and a Target Image or Video below, then click Swap Face. (Requires Backend Server online.)';
      });
    }
  })();

  // ===== Nan AI Tag / Watermark Studio View =====
  (() => {
    const dropEl = document.getElementById('wm-drop');
    const inputEl = document.getElementById('wm-input');
    const previewImg = document.getElementById('wm-preview-img');
    const previewVid = document.getElementById('wm-preview-vid');
    const placeholder = document.getElementById('wm-placeholder');
    const infoEl = document.getElementById('wm-info');
    const applyBtn = document.getElementById('wm-apply-btn');
    const clearBtn = document.getElementById('wm-clear-btn');
    const statusEl = document.getElementById('wm-status');
    const resultCard = document.getElementById('wm-result-card');
    const resultImg = document.getElementById('wm-result-img');
    const resultVid = document.getElementById('wm-result-vid');
    const downloadLink = document.getElementById('wm-download-link');

    if (!dropEl || !inputEl || !applyBtn) return;

    if (resultImg) {
      resultImg.title = 'Click to view fullscreen';
      resultImg.addEventListener('click', () => {
        if (resultImg.src) openImageLightbox(resultImg.src, 'nan-ai-enhanced.png', 'Enhanced Output (2×)');
      });
    }

    let mediaDataUrl = '';
    let isVideo = false;

    function canvasTagImageFallback(dataUrl) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);

          const fontSize = Math.max(13, Math.round(Math.min(w, h) * 0.032));
          ctx.font = `600 ${fontSize}px system-ui, Segoe UI, sans-serif`;
          const text = 'Nan AI';
          const tw = ctx.measureText(text).width;
          const padX = Math.max(8, Math.round(fontSize * 0.55));
          const padY = Math.max(5, Math.round(fontSize * 0.35));
          const margin = Math.max(10, Math.round(Math.min(w, h) * 0.025));
          const boxW = tw + padX * 2;
          const boxH = fontSize + padY * 2;
          const x0 = Math.max(0, w - margin - boxW);
          const y0 = Math.max(0, h - margin - boxH);
          const r = Math.max(4, Math.round(boxH * 0.35));

          ctx.beginPath();
          ctx.roundRect(x0, y0, boxW, boxH, r);
          ctx.fillStyle = 'rgba(7, 11, 20, 0.65)';
          ctx.fill();
          ctx.lineWidth = Math.max(1, Math.floor(fontSize / 12));
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
          ctx.stroke();

          ctx.fillStyle = 'rgba(224, 247, 250, 0.94)';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, x0 + padX, y0 + boxH / 2);
          resolve({ width: w, height: h, dataUrl: canvas.toDataURL('image/png') });
        };
        img.onerror = () => reject(new Error('Could not load image'));
        img.src = dataUrl;
      });
    }

    function handleFile(file) {
      if (!file) return;
      const imgOk = file.type.startsWith('image/');
      const vidOk = file.type.startsWith('video/');
      if (!imgOk && !vidOk) return;
      const reader = new FileReader();
      reader.onload = () => {
        mediaDataUrl = String(reader.result || '');
        isVideo = vidOk;
        if (isVideo) {
          previewImg.hidden = true;
          previewImg.removeAttribute('src');
          previewVid.src = mediaDataUrl;
          previewVid.hidden = false;
        } else {
          previewVid.hidden = true;
          previewVid.removeAttribute('src');
          previewImg.src = mediaDataUrl;
          previewImg.hidden = false;
        }
        placeholder.hidden = true;
        infoEl.textContent = file.name;
      };
      reader.readAsDataURL(file);
    }

    dropEl.addEventListener('click', () => inputEl.click());
    dropEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inputEl.click();
      }
    });
    inputEl.addEventListener('change', () => {
      if (inputEl.files && inputEl.files[0]) handleFile(inputEl.files[0]);
    });
    dropEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropEl.classList.add('dragover');
    });
    dropEl.addEventListener('dragleave', () => dropEl.classList.remove('dragover'));
    dropEl.addEventListener('drop', (e) => {
      e.preventDefault();
      dropEl.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    });

    applyBtn.addEventListener('click', async () => {
      if (!mediaDataUrl) {
        statusEl.textContent = 'Please upload an image or video first.';
        return;
      }
      applyBtn.disabled = true;
      const orig = applyBtn.textContent;
      applyBtn.textContent = 'Tagging...';
      statusEl.textContent = isVideo ? 'Applying Nan AI tag to video...' : 'Applying Nan AI tag to image...';
      try {
        let res;
        if (isVideo) {
          if (!pytorchBridge) throw new Error('Bridge not loaded');
          await pytorchBridge.checkHealth();
          if (!pytorchBridge.online) {
            throw new Error('Backend Server must be online to tag videos.');
          }
          res = await pytorchBridge.watermarkVideo(mediaDataUrl, 'Nan AI');
          const outUrl = res && (res.videoUrl || res.dataUrl);
          if (!outUrl) throw new Error('No tagged video returned');
          resultImg.hidden = true;
          resultImg.removeAttribute('src');
          resultVid.src = outUrl;
          resultVid.hidden = false;
          downloadLink.href = outUrl;
          downloadLink.download = 'nan-ai-tagged.mp4';
          downloadLink.textContent = '⬇ Download MP4';
          resultCard.hidden = false;
          statusEl.textContent = `Done! Stamped "Nan AI" tag on video (${res.width}×${res.height}px, original audio preserved).`;
        } else {
          if (pytorchBridge) {
            await pytorchBridge.checkHealth();
          }
          res = pytorchBridge && pytorchBridge.online
            ? await pytorchBridge.watermarkImage(mediaDataUrl, 'Nan AI')
            : await canvasTagImageFallback(mediaDataUrl);
          if (!res || !res.dataUrl) throw new Error('No tagged image returned');
          resultVid.hidden = true;
          resultVid.removeAttribute('src');
          resultImg.src = res.dataUrl;
          resultImg.hidden = false;
          downloadLink.href = res.dataUrl;
          downloadLink.download = 'nan-ai-tagged.png';
          downloadLink.textContent = '⬇ Download PNG';
          resultCard.hidden = false;
          statusEl.textContent = `Done! Stamped "Nan AI" tag on image (${res.width}×${res.height}px).`;
        }
      } catch (err) {
        statusEl.textContent = `Failed: ${err.message}`;
      } finally {
        applyBtn.disabled = false;
        applyBtn.textContent = orig;
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        mediaDataUrl = '';
        isVideo = false;
        inputEl.value = '';
        previewImg.hidden = true;
        previewImg.removeAttribute('src');
        previewVid.hidden = true;
        previewVid.removeAttribute('src');
        placeholder.hidden = false;
        infoEl.textContent = 'No file selected';
        resultCard.hidden = true;
        resultImg.hidden = true;
        resultImg.removeAttribute('src');
        resultVid.hidden = true;
        resultVid.removeAttribute('src');
        statusEl.textContent = 'Upload any image or video below, then click Add Nan AI Tag.';
      });
    }
  })();

  // ===== Image Enhancer Studio View =====
  (() => {
    const dropEl = document.getElementById('enh-drop');
    const inputEl = document.getElementById('enh-input');
    const previewImg = document.getElementById('enh-preview-img');
    const placeholder = document.getElementById('enh-placeholder');
    const infoEl = document.getElementById('enh-info');
    const applyBtn = document.getElementById('enh-apply-btn');
    const clearBtn = document.getElementById('enh-clear-btn');
    const statusEl = document.getElementById('enh-status');
    const resultCard = document.getElementById('enh-result-card');
    const resultImg = document.getElementById('enh-result-img');
    const downloadLink = document.getElementById('enh-download-link');

    if (!dropEl || !inputEl || !applyBtn) return;

    if (resultImg) {
      resultImg.title = 'Click to view fullscreen';
      resultImg.addEventListener('click', () => {
        if (resultImg.src) openImageLightbox(resultImg.src, 'nan-ai-enhanced.png', 'Enhanced Output (2×)');
      });
    }

    let imageDataUrl = '';

    function handleFile(file) {
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        imageDataUrl = String(reader.result || '');
        previewImg.src = imageDataUrl;
        previewImg.hidden = false;
        placeholder.hidden = true;
        infoEl.textContent = file.name;
      };
      reader.readAsDataURL(file);
    }

    dropEl.addEventListener('click', () => inputEl.click());
    dropEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inputEl.click();
      }
    });
    inputEl.addEventListener('change', () => {
      if (inputEl.files && inputEl.files[0]) handleFile(inputEl.files[0]);
    });
    dropEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropEl.classList.add('dragover');
    });
    dropEl.addEventListener('dragleave', () => dropEl.classList.remove('dragover'));
    dropEl.addEventListener('drop', (e) => {
      e.preventDefault();
      dropEl.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    });

    applyBtn.addEventListener('click', async () => {
      if (!imageDataUrl) {
        statusEl.textContent = 'Please upload an image first.';
        return;
      }
      if (!pytorchBridge) {
        statusEl.textContent = 'Bridge is not loaded.';
        return;
      }
      await pytorchBridge.checkHealth();
      if (!pytorchBridge.online) {
        statusEl.textContent = 'Backend Server is offline. Open 🔥 Backend Server and start it first.';
        return;
      }

      applyBtn.disabled = true;
      const orig = applyBtn.textContent;
      applyBtn.textContent = 'Enhancing...';
      statusEl.textContent = 'Enhancing faces (GFPGAN 1.4) & upscaling full image 2× (Real-ESRGAN)...';
      try {
        const res = await pytorchBridge.enhanceImage(imageDataUrl);
        if (!res || !res.dataUrl) throw new Error('No enhanced image returned');
        resultImg.src = res.dataUrl;
        resultImg.hidden = false;
        downloadLink.href = res.dataUrl;
        resultCard.hidden = false;
        statusEl.textContent = `Done! Enhanced to ${res.width}×${res.height}px via ${res.backend}.`;
      } catch (err) {
        statusEl.textContent = `Enhance failed: ${err.message}`;
      } finally {
        applyBtn.disabled = false;
        applyBtn.textContent = orig;
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        imageDataUrl = '';
        inputEl.value = '';
        previewImg.hidden = true;
        previewImg.removeAttribute('src');
        placeholder.hidden = false;
        infoEl.textContent = 'No image selected';
        resultCard.hidden = true;
        resultImg.hidden = true;
        resultImg.removeAttribute('src');
        statusEl.textContent = 'Upload an image below, then click Enhance Image. (Requires Backend Server online.)';
      });
    }
  })();
})();
