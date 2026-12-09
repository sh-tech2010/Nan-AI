/**
 * 100% Offline Shape, Letter (A-Z, a-z), and Number (0-9) Vision Recognizer.
 * Uses normalized 16x16 bitmap grids with bounding-box centering and cosine/L2 prototype + k-NN matching.
 * Works in both Browser (window.AIVision) and Node.js (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AIVision = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const GRID_SIZE = 16;
  const STORAGE_KEY = 'ai_vision_samples_v1';

  // Compact 5x7 bitmap font for 0-9, A-Z, a-z (each string is 7 rows of 5 bits)
  const FONT_5X7 = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    'A': ['00100', '01010', '10001', '10001', '11111', '10001', '10001'],
    'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
    'D': ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'G': ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
    'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    'I': ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
    'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    'a': ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
    'b': ['10000', '10000', '11110', '10001', '10001', '10001', '11110'],
    'c': ['00000', '00000', '01110', '10000', '10000', '10001', '01110'],
    'd': ['00001', '00001', '01111', '10001', '10001', '10001', '01111'],
    'e': ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
    'f': ['00110', '01001', '01000', '11100', '01000', '01000', '01000'],
    'g': ['00000', '01111', '10001', '01111', '00001', '10001', '01110'],
    'h': ['10000', '10000', '11110', '10001', '10001', '10001', '10001'],
    'i': ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
    'j': ['00010', '00000', '00110', '00010', '00010', '10010', '01100'],
    'k': ['10000', '10000', '10010', '10100', '11000', '10100', '10010'],
    'l': ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
    'm': ['00000', '00000', '11010', '10101', '10101', '10001', '10001'],
    'n': ['00000', '00000', '11110', '10001', '10001', '10001', '10001'],
    'o': ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
    'p': ['00000', '11110', '10001', '11110', '10000', '10000', '10000'],
    'q': ['00000', '01111', '10001', '01111', '00001', '00001', '00001'],
    'r': ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
    's': ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
    't': ['01000', '01000', '11100', '01000', '01000', '01001', '00110'],
    'u': ['00000', '00000', '10001', '10001', '10001', '10011', '01101'],
    'v': ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
    'w': ['00000', '00000', '10001', '10001', '10101', '10101', '01010'],
    'x': ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
    'y': ['00000', '10001', '10001', '01111', '00001', '10001', '01110'],
    'z': ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
  };

  function createEmptyGrid() {
    return new Float32Array(GRID_SIZE * GRID_SIZE);
  }

  function setPixel(grid, x, y, val = 1) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < GRID_SIZE && iy >= 0 && iy < GRID_SIZE) {
      grid[iy * GRID_SIZE + ix] = Math.max(grid[iy * GRID_SIZE + ix], val);
    }
  }

  function drawLine(grid, x0, y0, x1, y1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      setPixel(grid, x, y, 1);
      setPixel(grid, x + 0.5, y, 0.6);
      setPixel(grid, x, y + 0.5, 0.6);
    }
  }

  function rasterizeBitmap5x7(rows) {
    const grid = createEmptyGrid();
    const h = rows.length;
    const w = rows[0].length;
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      const sy = Math.min(h - 1, Math.floor((gy / GRID_SIZE) * h));
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const sx = Math.min(w - 1, Math.floor((gx / GRID_SIZE) * w));
        if (rows[sy][sx] === '1') {
          grid[gy * GRID_SIZE + gx] = 1;
        }
      }
    }
    return blurLight(grid);
  }

  function blurLight(grid) {
    const out = new Float32Array(grid.length);
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        let sum = grid[y * GRID_SIZE + x] * 0.7;
        let w = 0.7;
        const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE) {
            sum += grid[ny * GRID_SIZE + nx] * 0.075;
            w += 0.075;
          }
        }
        out[y * GRID_SIZE + x] = Math.min(1, sum / w);
      }
    }
    return out;
  }

  function buildShapeTemplates() {
    const templates = [];

    // Circle
    const circle = createEmptyGrid();
    for (let a = 0; a < 72; a++) {
      const rad = (a / 72) * Math.PI * 2;
      setPixel(circle, 7.5 + Math.cos(rad) * 6.2, 7.5 + Math.sin(rad) * 6.2, 1);
    }
    templates.push({ label: 'Circle', category: 'Shape', grid: blurLight(circle), builtIn: true });

    // Square
    const square = createEmptyGrid();
    drawLine(square, 1, 1, 14, 1);
    drawLine(square, 14, 1, 14, 14);
    drawLine(square, 14, 14, 1, 14);
    drawLine(square, 1, 14, 1, 1);
    templates.push({ label: 'Square', category: 'Shape', grid: blurLight(square), builtIn: true });

    // Triangle
    const tri = createEmptyGrid();
    drawLine(tri, 7.5, 1, 14, 14);
    drawLine(tri, 14, 14, 1, 14);
    drawLine(tri, 1, 14, 7.5, 1);
    templates.push({ label: 'Triangle', category: 'Shape', grid: blurLight(tri), builtIn: true });

    // Cross / Plus
    const cross = createEmptyGrid();
    drawLine(cross, 7.5, 1, 7.5, 14);
    drawLine(cross, 1, 7.5, 14, 7.5);
    templates.push({ label: 'Plus / Cross', category: 'Shape', grid: blurLight(cross), builtIn: true });

    // Star (5-point)
    const star = createEmptyGrid();
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 6.8 : 2.8;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push([7.5 + Math.cos(ang) * r, 7.5 + Math.sin(ang) * r]);
    }
    for (let i = 0; i < 10; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % 10];
      drawLine(star, p1[0], p1[1], p2[0], p2[1]);
    }
    templates.push({ label: 'Star', category: 'Shape', grid: blurLight(star), builtIn: true });

    // Diamond
    const diamond = createEmptyGrid();
    drawLine(diamond, 7.5, 1, 14, 7.5);
    drawLine(diamond, 14, 7.5, 7.5, 14);
    drawLine(diamond, 7.5, 14, 1, 7.5);
    drawLine(diamond, 1, 7.5, 7.5, 1);
    templates.push({ label: 'Diamond', category: 'Shape', grid: blurLight(diamond), builtIn: true });

    // Line (horizontal & diagonal)
    const hLine = createEmptyGrid();
    drawLine(hLine, 1, 7.5, 14, 7.5);
    templates.push({ label: 'Line', category: 'Shape', grid: blurLight(hLine), builtIn: true });

    return templates;
  }

  function buildSeedSamples() {
    const samples = [...buildShapeTemplates()];
    for (const [ch, rows] of Object.entries(FONT_5X7)) {
      const isDigit = /^[0-9]$/.test(ch);
      samples.push({
        label: ch,
        category: isDigit ? 'Number' : 'Letter',
        grid: rasterizeBitmap5x7(rows),
        builtIn: true,
      });
    }
    return samples;
  }

  function cosineSimilarity(a, b) {
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    return denom > 0 ? dot / denom : 0;
  }

  /**
   * Crops an arbitrary grayscale/alpha pixel buffer to its bounding box
   * and resamples it to a centered 16x16 Float32Array.
   */
  function normalizeImageData(rgbaData, width, height) {
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    const lum = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        // Support white-on-transparent or bright stroke on dark bg
        const alpha = rgbaData[idx + 3] / 255;
        const bright = (rgbaData[idx] + rgbaData[idx + 1] + rgbaData[idx + 2]) / (3 * 255);
        const val = alpha > 0.1 && bright > 0.2 ? Math.min(1, bright * alpha) : 0;
        lum[y * width + x] = val;
        if (val > 0.15) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) return createEmptyGrid();

    const bw = Math.max(1, maxX - minX + 1);
    const bh = Math.max(1, maxY - minY + 1);
    const grid = createEmptyGrid();

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      const sy = Math.min(height - 1, minY + Math.floor((gy / GRID_SIZE) * bh));
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const sx = Math.min(width - 1, minX + Math.floor((gx / GRID_SIZE) * bw));
        grid[gy * GRID_SIZE + gx] = lum[sy * width + sx];
      }
    }

    return blurLight(grid);
  }

  class ShapeClassifier {
    constructor(options = {}) {
      this.storageKey = options.storageKey || STORAGE_KEY;
      this.builtInSamples = buildSeedSamples();
      this.customSamples = this._loadCustom();
    }

    _hasLocalStorage() {
      try {
        return typeof localStorage !== 'undefined' && localStorage !== null;
      } catch (_) {
        return false;
      }
    }

    _loadCustom() {
      if (!this._hasLocalStorage()) return [];
      try {
        const raw = localStorage.getItem(this.storageKey);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.map((s) => ({
          label: String(s.label),
          category: s.category || 'Custom',
          grid: new Float32Array(s.grid),
          builtIn: false,
        }));
      } catch (_) {
        return [];
      }
    }

    _saveCustom() {
      if (!this._hasLocalStorage()) return;
      try {
        const serializable = this.customSamples.map((s) => ({
          label: s.label,
          category: s.category,
          grid: Array.from(s.grid),
        }));
        localStorage.setItem(this.storageKey, JSON.stringify(serializable));
      } catch (_) {
        // Ignore storage errors
      }
    }

    trainSample(label, grid, category = 'Custom') {
      const cleanLabel = String(label || '').trim();
      if (!cleanLabel) throw new Error('Label is required.');
      const entry = {
        label: cleanLabel,
        category,
        grid: grid instanceof Float32Array ? grid : new Float32Array(grid),
        builtIn: false,
      };
      this.customSamples.unshift(entry);
      this._saveCustom();
      return entry;
    }

    predict(grid, topN = 3) {
      const all = [...this.customSamples, ...this.builtInSamples];
      const bestByLabel = new Map();

      for (const sample of all) {
        const sim = cosineSimilarity(grid, sample.grid);
        // Slight boost for user-trained custom samples
        const score = sample.builtIn ? sim : Math.min(1, sim * 1.06);
        const existing = bestByLabel.get(sample.label);
        if (!existing || score > existing.score) {
          bestByLabel.set(sample.label, {
            label: sample.label,
            category: sample.category,
            score,
            confidence: Math.round(score * 100),
          });
        }
      }

      return Array.from(bestByLabel.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, topN);
    }

    getStats() {
      const labels = new Set();
      for (const s of this.builtInSamples) labels.add(s.label);
      for (const s of this.customSamples) labels.add(s.label);
      return {
        builtInCount: this.builtInSamples.length,
        customCount: this.customSamples.length,
        totalClasses: labels.size,
      };
    }

    clearCustom() {
      this.customSamples = [];
      this._saveCustom();
    }
  }

  return {
    GRID_SIZE,
    FONT_5X7,
    ShapeClassifier,
    rasterizeBitmap5x7,
    normalizeImageData,
  };
});
