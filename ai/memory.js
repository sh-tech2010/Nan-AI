/**
 * Dual-layer AI Memory System:
 * - Short-Term Memory (Working Memory): recent conversation turns & last calculation result (`ans`).
 * - Long-Term Memory (Persistent Knowledge): key-value facts stored in localStorage (or in-memory fallback).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AIMemory = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_STORAGE_KEY = 'ai_brain_long_term_memory_v1';

  class MemorySystem {
    constructor(options = {}) {
      this.storageKey = options.storageKey || DEFAULT_STORAGE_KEY;
      this.maxShortTerm = options.maxShortTerm || 16;
      this.shortTerm = [];
      this.lastResult = null;
      this.longTerm = this._loadLongTerm();
    }

    _hasLocalStorage() {
      try {
        return typeof localStorage !== 'undefined' && localStorage !== null;
      } catch (_) {
        return false;
      }
    }

    _loadLongTerm() {
      if (!this._hasLocalStorage()) return {};
      try {
        const raw = localStorage.getItem(this.storageKey);
        return raw ? JSON.parse(raw) : {};
      } catch (_) {
        return {};
      }
    }

    _saveLongTerm() {
      if (!this._hasLocalStorage()) return;
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.longTerm));
      } catch (_) {
        // Ignore storage quota or serialization errors
      }
    }

    normalizeKey(key) {
      return String(key)
        .trim()
        .toLowerCase()
        .replace(/^(my|the|a|an)\s+/i, '')
        .replace(/[^a-z0-9_\s-]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    addTurn(role, text, meta = {}) {
      this.shortTerm.push({
        role,
        text,
        meta,
        timestamp: new Date().toISOString(),
      });
      if (this.shortTerm.length > this.maxShortTerm) {
        this.shortTerm.shift();
      }
    }

    getRecentTurns(limit = 6) {
      return this.shortTerm.slice(-limit);
    }

    setLastResult(value) {
      this.lastResult = value;
    }

    getLastResult() {
      return this.lastResult;
    }

    remember(key, value) {
      const cleanKey = this.normalizeKey(key);
      if (!cleanKey) return null;
      const entry = {
        key: cleanKey,
        rawKey: String(key).trim(),
        value: String(value).trim(),
        updatedAt: new Date().toISOString(),
      };
      this.longTerm[cleanKey] = entry;
      this._saveLongTerm();
      return entry;
    }

    recall(query) {
      const cleanQuery = this.normalizeKey(query);
      if (!cleanQuery) return null;

      if (Object.prototype.hasOwnProperty.call(this.longTerm, cleanQuery)) {
        return this.longTerm[cleanQuery];
      }

      // Fuzzy / keyword match across stored keys
      const queryWords = cleanQuery.split(' ').filter(Boolean);
      let bestMatch = null;
      let bestScore = 0;

      for (const entry of Object.values(this.longTerm)) {
        const keyWords = entry.key.split(' ');
        let score = 0;
        for (const word of queryWords) {
          if (entry.key.includes(word)) score += 2;
          else if (keyWords.some((kw) => kw.startsWith(word) || word.startsWith(kw))) score += 1;
        }
        if (score > bestScore) {
          bestScore = score;
          bestMatch = entry;
        }
      }

      return bestScore > 0 ? bestMatch : null;
    }

    forget(key) {
      const cleanKey = this.normalizeKey(key);
      if (Object.prototype.hasOwnProperty.call(this.longTerm, cleanKey)) {
        const removed = this.longTerm[cleanKey];
        delete this.longTerm[cleanKey];
        this._saveLongTerm();
        return removed;
      }
      const matched = this.recall(key);
      if (matched) {
        delete this.longTerm[matched.key];
        this._saveLongTerm();
        return matched;
      }
      return null;
    }

    listAll() {
      return Object.values(this.longTerm).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
    }

    clearLongTerm() {
      this.longTerm = {};
      this._saveLongTerm();
    }

    clearShortTerm() {
      this.shortTerm = [];
      this.lastResult = null;
    }

    /**
     * Returns numeric variables from long-term memory + `ans` for the calculator.
     */
    getNumericVariables() {
      const vars = {};
      for (const entry of Object.values(this.longTerm)) {
        const num = Number(entry.value);
        if (entry.value !== '' && !Number.isNaN(num) && Number.isFinite(num)) {
          const varName = entry.key.replace(/\s+/g, '_');
          vars[varName] = num;
        }
      }
      if (this.lastResult !== null && Number.isFinite(this.lastResult)) {
        vars.ans = this.lastResult;
        vars.last = this.lastResult;
      }
      return vars;
    }
  }

  return { MemorySystem };
});
