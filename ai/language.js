/**
 * Trainable AI Language Engine:
 * - Learns custom Q&A / conversational pairs in any language (with fuzzy matching).
 * - Learns vocabulary / word-to-meaning translations.
 * - Learns free-form text corpus using a bigram Markov generator for conversational replies.
 * - Persists training data in localStorage (with in-memory fallback for Node.js).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const { PHRASES } = require('./phrases-1000');
    module.exports = factory(PHRASES);
  } else {
    root.AILanguage = factory(root.AIPhrases1000 ? root.AIPhrases1000.PHRASES : []);
  }
})(typeof self !== 'undefined' ? self : this, function (SEED_PHRASES) {
  'use strict';

  const STORAGE_KEY = 'ai_brain_language_model_v2_en';

  const DEFAULT_PAIRS = Array.isArray(SEED_PHRASES) && SEED_PHRASES.length > 0
    ? SEED_PHRASES
    : [
        {
          pattern: 'how are you',
          responses: ["I'm doing great, {name}! Ready to chat, remember, or calculate."],
          builtIn: true,
        },
      ];

  function normalizeText(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokenize(text) {
    const norm = normalizeText(text);
    return norm ? norm.split(' ') : [];
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;

    const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    const curr = new Array(b.length + 1);

    for (let i = 1; i <= a.length; i++) {
      curr[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
    }
    return prev[b.length];
  }

  function similarityScore(input, pattern) {
    const normA = normalizeText(input);
    const normB = normalizeText(pattern);
    if (!normA || !normB) return 0;
    if (normA === normB) return 1;

    const tokensA = normA.split(' ');
    const tokensB = normB.split(' ');
    const setB = new Set(tokensB);

    let overlap = 0;
    for (const t of tokensA) {
      if (setB.has(t)) overlap++;
    }
    const jaccard = overlap / (tokensA.length + tokensB.length - overlap || 1);

    const maxLen = Math.max(normA.length, normB.length);
    const charSim = 1 - levenshtein(normA, normB) / maxLen;

    const containsBonus = normA.includes(normB) || normB.includes(normA) ? 0.15 : 0;

    return Math.min(1, jaccard * 0.55 + charSim * 0.45 + containsBonus);
  }

  class LanguageModel {
    constructor(options = {}) {
      this.storageKey = options.storageKey || STORAGE_KEY;
      this.data = this._load();
      this._exactIndex = new Map();
      this._tokenIndex = new Map();
      this._rebuildPairIndex();
    }

    _rebuildPairIndex() {
      this._exactIndex.clear();
      this._tokenIndex.clear();
      for (const pair of this.data.pairs) {
        this._indexPair(pair);
      }
    }

    _indexPair(pair) {
      const norm = normalizeText(pair.pattern);
      if (!norm) return;
      if (!this._exactIndex.has(norm)) {
        this._exactIndex.set(norm, pair);
      }
      const toks = norm.split(' ');
      for (const t of toks) {
        if (!t) continue;
        let set = this._tokenIndex.get(t);
        if (!set) {
          set = new Set();
          this._tokenIndex.set(t, set);
        }
        set.add(pair);
      }
    }

    _hasLocalStorage() {
      try {
        return typeof localStorage !== 'undefined' && localStorage !== null;
      } catch (_) {
        return false;
      }
    }

    _defaultState() {
      return {
        pairs: DEFAULT_PAIRS.map((p) => ({ ...p, responses: [...p.responses] })),
        vocabulary: [],
        corpus: [],
      };
    }

    _load() {
      if (!this._hasLocalStorage()) return this._defaultState();
      try {
        const raw = localStorage.getItem(this.storageKey);
        if (!raw) return this._defaultState();
        const parsed = JSON.parse(raw);
        const existingPairs = Array.isArray(parsed.pairs) ? parsed.pairs : [];
        const existingKeys = new Set(existingPairs.map((p) => normalizeText(p.pattern)));
        const mergedPairs = [...existingPairs];
        for (const seed of DEFAULT_PAIRS) {
          if (!existingKeys.has(normalizeText(seed.pattern))) {
            mergedPairs.push({ ...seed, responses: [...seed.responses] });
          }
        }
        return {
          pairs: mergedPairs,
          vocabulary: Array.isArray(parsed.vocabulary) ? parsed.vocabulary : [],
          corpus: Array.isArray(parsed.corpus) ? parsed.corpus : [],
        };
      } catch (_) {
        return this._defaultState();
      }
    }

    _save() {
      if (!this._hasLocalStorage()) return;
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.data));
      } catch (_) {
        // Ignore storage errors
      }
    }

    teachPair(pattern, response) {
      const cleanPattern = normalizeText(pattern);
      const cleanResponse = String(response || '').trim();
      if (!cleanPattern || !cleanResponse) return null;

      const existing = this.data.pairs.find((p) => normalizeText(p.pattern) === cleanPattern);
      if (existing) {
        if (existing.builtIn) {
          existing.responses = [cleanResponse];
          existing.builtIn = false;
        } else if (!existing.responses.includes(cleanResponse)) {
          existing.responses.push(cleanResponse);
        }
        this._save();
        return existing;
      }

      const entry = {
        pattern: String(pattern).trim(),
        responses: [cleanResponse],
        builtIn: false,
      };
      this.data.pairs.unshift(entry);
      this._exactIndex.set(cleanPattern, entry);
      this._indexPair(entry);
      this._save();
      return entry;
    }

    removePair(pattern) {
      const target = normalizeText(pattern);
      const idx = this.data.pairs.findIndex((p) => normalizeText(p.pattern) === target);
      if (idx === -1) return false;
      this.data.pairs.splice(idx, 1);
      this._save();
      return true;
    }

    teachWord(word, meaning, language = 'General') {
      const cleanWord = String(word || '').trim();
      const cleanMeaning = String(meaning || '').trim();
      if (!cleanWord || !cleanMeaning) return null;

      const norm = normalizeText(cleanWord);
      const existing = this.data.vocabulary.find((v) => normalizeText(v.word) === norm);
      if (existing) {
        existing.meaning = cleanMeaning;
        existing.language = String(language || 'General').trim() || 'General';
        this._save();
        return existing;
      }

      const entry = {
        word: cleanWord,
        meaning: cleanMeaning,
        language: String(language || 'General').trim() || 'General',
      };
      this.data.vocabulary.unshift(entry);
      this._save();
      return entry;
    }

    removeWord(word) {
      const norm = normalizeText(word);
      const idx = this.data.vocabulary.findIndex((v) => normalizeText(v.word) === norm);
      if (idx === -1) return false;
      this.data.vocabulary.splice(idx, 1);
      this._save();
      return true;
    }

    lookupWord(query) {
      const norm = normalizeText(query);
      if (!norm) return null;
      return (
        this.data.vocabulary.find(
          (v) => normalizeText(v.word) === norm || normalizeText(v.meaning) === norm
        ) || null
      );
    }

    trainCorpus(text) {
      const raw = String(text || '').trim();
      if (!raw) return { sentencesAdded: 0, tokensAdded: 0 };

      const sentences = raw
        .split(/[\n.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      let tokensAdded = 0;
      for (const s of sentences) {
        if (!this.data.corpus.includes(s)) {
          this.data.corpus.push(s);
          tokensAdded += tokenize(s).length;
        }
      }
      this._save();
      return { sentencesAdded: sentences.length, tokensAdded };
    }

    /**
     * Generates a conversational sentence from trained corpus using a bigram chain
     * seeded by words from the user's message when available.
     */
    generateFromCorpus(seedInput = '', maxWords = 14) {
      if (this.data.corpus.length === 0) return null;

      const transitions = new Map();
      const starts = [];

      for (const sentence of this.data.corpus) {
        const words = sentence.split(/\s+/).filter(Boolean);
        if (words.length === 0) continue;
        starts.push(words[0]);
        for (let i = 0; i < words.length - 1; i++) {
          const key = words[i].toLowerCase();
          if (!transitions.has(key)) transitions.set(key, []);
          transitions.get(key).push(words[i + 1]);
        }
      }

      if (starts.length === 0) return null;

      const inputTokens = tokenize(seedInput);
      let current = null;
      for (const t of inputTokens) {
        if (transitions.has(t)) {
          current = t;
          break;
        }
      }
      if (!current) {
        current = starts[Math.floor(Math.random() * starts.length)];
      }

      const output = [current];
      for (let i = 0; i < maxWords - 1; i++) {
        const nextList = transitions.get(current.toLowerCase());
        if (!nextList || nextList.length === 0) break;
        const next = nextList[Math.floor(Math.random() * nextList.length)];
        output.push(next);
        current = next;
      }

      return output.join(' ');
    }

    findBestResponse(input, threshold = 0.62) {
      const normInput = normalizeText(input);
      if (!normInput) return null;

      // O(1) exact match check first
      const exactPair = this._exactIndex.get(normInput);
      if (exactPair) {
        const chosen = exactPair.responses[Math.floor(Math.random() * exactPair.responses.length)];
        return { pattern: exactPair.pattern, response: chosen, confidence: 1 };
      }

      // O(1) inverted token index lookup + top-K candidate scoring
      const inputTokens = normInput.split(' ').filter(Boolean);
      const overlapCounts = new Map();
      for (const t of inputTokens) {
        const hits = this._tokenIndex.get(t);
        if (!hits) continue;
        for (const pair of hits) {
          overlapCounts.set(pair, (overlapCounts.get(pair) || 0) + 1);
        }
      }

      let candidates;
      if (overlapCounts.size > 0) {
        candidates = Array.from(overlapCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 25)
          .map((e) => e[0]);
      } else {
        candidates = [];
        for (const pair of this.data.pairs) {
          if (Math.abs(pair.pattern.length - normInput.length) <= 3) {
            candidates.push(pair);
            if (candidates.length >= 25) break;
          }
        }
      }

      let bestPair = null;
      let bestScore = 0;

      for (const pair of candidates) {
        const score = similarityScore(normInput, pair.pattern);
        if (score > bestScore) {
          bestScore = score;
          bestPair = pair;
        }
      }

      if (!bestPair || bestScore < threshold) return null;

      const responses = bestPair.responses;
      const chosen = responses[Math.floor(Math.random() * responses.length)];
      return {
        pattern: bestPair.pattern,
        response: chosen,
        confidence: Number(bestScore.toFixed(2)),
      };
    }

    renderTemplate(template, memory) {
      const nameMem = memory ? memory.recall('name') : null;
      const userName = nameMem ? nameMem.value : 'friend';
      return template.replace(/\{([a-zA-Z0-9_\s]+)\}/g, (_, key) => {
        const clean = key.trim().toLowerCase();
        if (clean === 'name') return userName;
        if (memory) {
          const hit = memory.recall(clean);
          if (hit) return hit.value;
        }
        return `{${key}}`;
      });
    }

    getStats() {
      const corpusTokens = this.data.corpus.reduce((sum, s) => sum + tokenize(s).length, 0);
      return {
        pairCount: this.data.pairs.length,
        wordCount: this.data.vocabulary.length,
        corpusSentences: this.data.corpus.length,
        corpusTokens,
      };
    }

    exportJSON() {
      return JSON.stringify(this.data, null, 2);
    }

    importJSON(jsonStr) {
      const parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid training JSON.');
      }
      if (Array.isArray(parsed.pairs)) {
        const byNorm = new Map();
        for (const existing of this.data.pairs) {
          byNorm.set(normalizeText(existing.pattern), existing);
        }
        for (const p of parsed.pairs) {
          if (p && p.pattern && Array.isArray(p.responses)) {
            const cleanPattern = String(p.pattern).trim();
            const norm = normalizeText(cleanPattern);
            if (!norm) continue;
            let entry = byNorm.get(norm);
            if (!entry) {
              entry = { pattern: cleanPattern, responses: [] };
              this.data.pairs.push(entry);
              byNorm.set(norm, entry);
            }
            for (const r of p.responses) {
              const cleanResp = String(r || '').trim();
              if (cleanResp && !entry.responses.includes(cleanResp)) {
                entry.responses.push(cleanResp);
              }
            }
          }
        }
        this._save();
      }
      if (Array.isArray(parsed.vocabulary)) {
        for (const v of parsed.vocabulary) {
          if (v && v.word && v.meaning) {
            this.teachWord(v.word, v.meaning, v.language || 'General');
          }
        }
      }
      if (Array.isArray(parsed.corpus)) {
        this.trainCorpus(parsed.corpus.join('\n'));
      }
      return this.getStats();
    }

    reset() {
      this.data = this._defaultState();
      this._save();
    }
  }

  return { LanguageModel, similarityScore };
});
