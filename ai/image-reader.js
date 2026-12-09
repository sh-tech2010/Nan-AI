/**
 * Nan AI 100% Local Multimodal Picture Reader, Learner & Solver (UMD: Node + Browser)
 * - Visual Analysis: resolution, aspect ratio, dominant colors, edge density, 16x16 Vision patch
 * - Local OCR: adaptive thresholding + line/character segmentation + template matching
 * - Learning: teaches Vision.ShapeClassifier & MemorySystem
 * - Solving: routes extracted text/equations through Brain (Calculator, Formulas, Chapters, WorldKnowledge)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Vision = require('./vision');
    module.exports = factory(Vision);
  } else {
    root.AIImageReader = factory(root.AIVision || null);
  }
})(typeof self !== 'undefined' ? self : this, function (Vision) {
  'use strict';

  const EXTRA_GLYPHS_5X7 = {
    '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
    '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
    '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
    '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
    '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
    '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
    ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
    '^': ['00100', '01010', '10001', '00000', '00000', '00000', '00000'],
    '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
    '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  };

  let _cached16Templates = null;
  let _cached28Templates = null;

  function rasterizeBitmap(bitmap, targetSize) {
    const out = new Float32Array(targetSize * targetSize);
    const rows = bitmap.length;
    const cols = bitmap[0].length;
    const pad = targetSize >= 24 ? 3 : 2;
    const inner = targetSize - pad * 2;
    for (let y = 0; y < inner; y++) {
      const sy = Math.min(rows - 1, Math.floor((y * rows) / inner));
      for (let x = 0; x < inner; x++) {
        const sx = Math.min(cols - 1, Math.floor((x * cols) / inner));
        out[(y + pad) * targetSize + (x + pad)] = bitmap[sy][sx] === '1' ? 1 : 0;
      }
    }
    return out;
  }

  function getTemplates16() {
    if (_cached16Templates) return _cached16Templates;
    const list = [];
    const font = Vision && Vision.FONT_5X7 ? Vision.FONT_5X7 : {};
    for (const [ch, bmp] of Object.entries(font)) {
      list.push({ ch, vec: rasterizeBitmap(bmp, 16) });
    }
    for (const [ch, bmp] of Object.entries(EXTRA_GLYPHS_5X7)) {
      list.push({ ch, vec: rasterizeBitmap(bmp, 16) });
    }
    _cached16Templates = list;
    return list;
  }

  function getCanvasTemplates28() {
    if (_cached28Templates) return _cached28Templates;
    if (typeof document === 'undefined') return null;

    const chars = '0123456789+-*/=()^.%:,?\'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    const cw = 48;
    const chH = 48;
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = chH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const fonts = [
      { spec: '600 28px "Segoe UI", Arial, sans-serif', size: 28 },
      { spec: '28px Arial, sans-serif', size: 28 },
      { spec: '15px "Segoe UI", Arial, sans-serif', size: 15 },
      { spec: '28px Georgia, serif', size: 28 },
      { spec: '26px Consolas, monospace', size: 26 },
    ];
    const list = [];
    for (const f of fonts) {
      for (const ch of chars) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, cw, chH);
        ctx.fillStyle = '#fff';
        ctx.font = f.spec;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, cw / 2, chH / 2);
        const img = ctx.getImageData(0, 0, cw, chH).data;
        const soft = new Float32Array(cw * chH);
        let x0 = cw;
        let y0 = chH;
        let x1 = -1;
        let y1 = -1;
        for (let y = 0; y < chH; y++) {
          for (let x = 0; x < cw; x++) {
            const val = img[(y * cw + x) * 4] / 255;
            soft[y * cw + x] = val;
            if (val > 0.22) {
              if (x < x0) x0 = x;
              if (x > x1) x1 = x;
              if (y < y0) y0 = y;
              if (y > y1) y1 = y;
            }
          }
        }
        if (x1 < x0 || y1 < y0) continue;
        const bw = x1 - x0 + 1;
        const bh = y1 - y0 + 1;
        const vec = extractBoxVector(soft, cw, x0, y0, x1, y1, 28);
        const vCenter = ((y0 + y1) / 2 - (chH / 2 - f.size * 0.5)) / f.size;
        list.push({
          ch,
          vec,
          aspect: bw / bh,
          hRatio: bh / f.size,
          vCenter,
        });
      }
    }
    _cached28Templates = list;
    return list;
  }

  function otsuThreshold(gray) {
    const hist = new Int32Array(256);
    for (let i = 0; i < gray.length; i++) {
      hist[Math.max(0, Math.min(255, Math.round(gray[i])))]++;
    }
    const total = gray.length;
    let sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];

    let sumB = 0;
    let wB = 0;
    let maxVar = -1;
    let threshold = 128;

    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (wB === 0) continue;
      const wF = total - wB;
      if (wF === 0) break;
      sumB += t * hist[t];
      const mB = sumB / wB;
      const mF = (sum - sumB) / wF;
      const between = wB * wF * (mB - mF) * (mB - mF);
      if (between > maxVar) {
        maxVar = between;
        threshold = t;
      }
    }
    return threshold;
  }

  function cosineSim(a, b) {
    let dot = 0;
    let na = 0;
    let nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    if (na === 0 || nb === 0) return 0;
    return dot / (Math.sqrt(na) * Math.sqrt(nb));
  }

  function extractBoxVector(mask, imgW, x0, y0, x1, y1, size) {
    const bw = Math.max(1, x1 - x0 + 1);
    const bh = Math.max(1, y1 - y0 + 1);
    const out = new Float32Array(size * size);
    const pad = size >= 24 ? 3 : 2;
    const inner = size - pad * 2;

    const scale = Math.min(inner / bw, inner / bh);
    const drawW = Math.max(1, Math.round(bw * scale));
    const drawH = Math.max(1, Math.round(bh * scale));
    const offX = pad + Math.floor((inner - drawW) / 2);
    const offY = pad + Math.floor((inner - drawH) / 2);

    for (let dy = 0; dy < drawH; dy++) {
      const sy = y0 + Math.min(bh - 1, Math.floor((dy * bh) / drawH));
      for (let dx = 0; dx < drawW; dx++) {
        const sx = x0 + Math.min(bw - 1, Math.floor((dx * bw) / drawW));
        out[(offY + dy) * size + (offX + dx)] = mask[sy * imgW + sx] || 0;
      }
    }
    return out;
  }

  function isReadableOCR(text) {
    const cleaned = String(text || '').trim();
    if (!cleaned || cleaned.length < 2) return false;

    // Valid math/equation structure (e.g. "25 + 15", "Qd = 120 - 2P", "15 * 4 + 10")
    if (/\d+\s*[+\-*/^=]\s*\d+/.test(cleaned) || /\b(?:qd|qs|p|x|y)\s*=\s*[\d.+\-*\s]/i.test(cleaned)) {
      return true;
    }

    const tokens = cleaned.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return false;

    let readableCount = 0;
    for (const tok of tokens) {
      if (/^-?\d+(?:\.\d+)?%?$/.test(tok)) {
        readableCount++;
      } else if (/^[a-z]{2,}$/i.test(tok) && /[aeiouy]/i.test(tok)) {
        // Reject wild mixed-case gibberish like "mmjT" or "MjTM"
        const isNormalCase = /^[a-z]+$/.test(tok) || /^[A-Z][a-z]+$/.test(tok) || /^[A-Z]{2,5}$/.test(tok);
        if (isNormalCase) readableCount++;
      }
    }

    return readableCount / tokens.length >= 0.55;
  }

  function runLocalOCR(gray, width, height, fgIsDark) {
    if (width < 4 || height < 4) return '';

    let minG = 255;
    let maxG = 0;
    for (let i = 0; i < gray.length; i++) {
      if (gray[i] < minG) minG = gray[i];
      if (gray[i] > maxG) maxG = gray[i];
    }
    if (maxG - minG < 25) return '';

    const thresh = otsuThreshold(gray);
    const mask = new Uint8Array(width * height);
    const softMask = new Float32Array(width * height);
    let fgSum = 0;
    let bgSum = 0;
    let fgCount = 0;
    let bgCount = 0;
    for (let i = 0; i < gray.length; i++) {
      const isFg = fgIsDark ? gray[i] < thresh : gray[i] > thresh;
      if (isFg) {
        mask[i] = 1;
        fgSum += gray[i];
        fgCount++;
      } else {
        bgSum += gray[i];
        bgCount++;
      }
    }

    // Skip OCR if image is mostly blank or solid
    const fgRatio = fgCount / (width * height);
    if (fgRatio < 0.002 || fgRatio > 0.65) return '';

    const bgMean = bgCount > 0 ? bgSum / bgCount : (fgIsDark ? 255 : 0);
    const fgMean = fgCount > 0 ? fgSum / fgCount : (fgIsDark ? 0 : 255);
    const contrast = Math.max(20, Math.abs(bgMean - fgMean));
    for (let i = 0; i < gray.length; i++) {
      const diff = fgIsDark ? bgMean - gray[i] : gray[i] - bgMean;
      softMask[i] = Math.max(0, Math.min(1, diff / contrast));
    }

    // Row projection -> horizontal lines
    const rowCounts = new Int32Array(height);
    for (let y = 0; y < height; y++) {
      let c = 0;
      const off = y * width;
      for (let x = 0; x < width; x++) c += mask[off + x];
      rowCounts[y] = c;
    }

    const lines = [];
    let inLine = false;
    let lineStart = 0;
    for (let y = 0; y < height; y++) {
      if (rowCounts[y] > 0 && !inLine) {
        inLine = true;
        lineStart = y;
      } else if (rowCounts[y] === 0 && inLine) {
        inLine = false;
        if (y - 1 - lineStart >= 4) lines.push([lineStart, y - 1]);
      }
    }
    if (inLine && height - 1 - lineStart >= 4) lines.push([lineStart, height - 1]);
    if (lines.length === 0 || lines.length > 24) return '';

    const templates28 = getCanvasTemplates28();
    const templates16 = getTemplates16();
    const use28 = Boolean(templates28);
    const tSize = use28 ? 28 : 16;
    const templates = use28 ? templates28 : templates16;

    const lineTexts = [];
    for (const [ly0, ly1] of lines) {
      const lineH = ly1 - ly0 + 1;
      const colCounts = new Int32Array(width);
      for (let x = 0; x < width; x++) {
        let c = 0;
        for (let y = ly0; y <= ly1; y++) c += mask[y * width + x];
        colCounts[x] = c;
      }

      const boxes = [];
      let inBox = false;
      let bx0 = 0;
      for (let x = 0; x < width; x++) {
        if (colCounts[x] > 0 && !inBox) {
          inBox = true;
          bx0 = x;
        } else if (colCounts[x] === 0 && inBox) {
          inBox = false;
          boxes.push([bx0, x - 1]);
        }
      }
      if (inBox) boxes.push([bx0, width - 1]);
      if (boxes.length === 0 || boxes.length > 220) continue;

      const boxWidths = boxes.map(([a, b]) => b - a + 1).sort((a, b) => a - b);
      const medianW = boxWidths[Math.floor(boxWidths.length / 2)] || Math.max(4, lineH * 0.45);
      const spaceGap = Math.max(3, Math.min(lineH * 0.42, medianW * 0.55));

      let lineStr = '';
      let prevX1 = null;
      let validChars = 0;
      let totalSim = 0;

      for (const [x0, x1] of boxes) {
        // Tighten vertical bounds for this glyph
        let gy0 = ly1;
        let gy1 = ly0;
        for (let y = ly0; y <= ly1; y++) {
          for (let x = x0; x <= x1; x++) {
            if (mask[y * width + x]) {
              if (y < gy0) gy0 = y;
              if (y > gy1) gy1 = y;
            }
          }
        }
        if (gy1 < gy0) continue;

        if (prevX1 !== null && x0 - prevX1 > spaceGap) {
          lineStr += ' ';
        }
        prevX1 = x1;

        const bw = x1 - x0 + 1;
        const bh = gy1 - gy0 + 1;
        const aspect = bw / bh;
        const hRatio = bh / lineH;
        const vCenter = ((gy0 + gy1) / 2 - ly0) / lineH;

        // Detect '=' explicitly when two horizontal bars are separated by an empty middle row
        let forcedCh = '';
        if (bh >= 4 && bw >= 4 && aspect >= 0.85 && hRatio <= 0.62) {
          let rowTransitions = 0;
          let prevRowHasFg = false;
          for (let ry = gy0; ry <= gy1; ry++) {
            let hasFg = false;
            for (let rx = x0; rx <= x1; rx++) {
              if (mask[ry * width + rx]) {
                hasFg = true;
                break;
              }
            }
            if (hasFg && !prevRowHasFg) rowTransitions++;
            prevRowHasFg = hasFg;
          }
          if (rowTransitions === 2) forcedCh = '=';
        }

        const vec = extractBoxVector(use28 ? softMask : mask, width, x0, gy0, x1, gy1, tSize);
        let bestCh = forcedCh;
        let bestScore = forcedCh ? 0.9 : -1;
        let bestSim = forcedCh ? 0.9 : 0;
        if (!forcedCh) {
          for (const t of templates) {
            const sim = cosineSim(vec, t.vec);
            let score = sim;
            if (use28 && t.aspect) {
              score -= 0.22 * Math.abs(Math.log((aspect + 0.08) / (t.aspect + 0.08)));
              if (hRatio < 0.45 || t.hRatio < 0.45) {
                score -= 0.25 * Math.abs(vCenter - t.vCenter);
              }
            }
            if (score > bestScore) {
              bestScore = score;
              bestSim = sim;
              bestCh = t.ch;
            }
          }
        }
        if (bestSim >= 0.45 && bestCh) {
          lineStr += bestCh;
          validChars++;
          totalSim += bestSim;
        }
      }

      const avgSim = validChars > 0 ? totalSim / validChars : 0;
      if (validChars >= 2 && avgSim >= 0.5) {
        lineTexts.push(lineStr.trim());
      }
    }

    return cleanOCRText(lineTexts.join(' ').replace(/\s+/g, ' ').trim());
  }

  function cleanOCRText(raw) {
    if (!raw) return '';
    let s = String(raw);
    // Fix common OCR digit/letter substitutions inside numeric tokens (e.g. I20 -> 120, 'B0 -> 80, '40 -> 40)
    s = s.replace(/['`‘’]?([BI])(\d+)\b/g, (_, ch, rest) => (ch === 'B' ? '8' : '1') + rest);
    s = s.replace(/\b(\d*)[Il](\d+)\b/g, '$11$2');
    s = s.replace(/['`‘’](\d+(?:\.\d+)?)\b/g, '$1');
    // Fix common Economics / Math OCR words
    s = s
      .replace(/\bpmblem\b/gi, 'problem')
      .replace(/\bequatI0ns?\b/gi, 'equations')
      .replace(/\bequIllbrIum\b|\bequIlibrIum\b/gi, 'equilibrium')
      .replace(/\bquantIty\b/gi, 'quantity')
      .replace(/\bprIce\b/gi, 'price')
      .replace(/\bfI0or\b|\bfl0or\b/gi, 'floor')
      .replace(/\bceIlInq\b|\bceIlIng\b/gi, 'ceiling')
      .replace(/\bsurpIus\b/gi, 'surplus')
      .replace(/\bshonBge\b|\bshortBge\b/gi, 'shortage')
      .replace(/\bresuItIng\b/gi, 'resulting')
      .replace(/\bwhBt\b/gi, 'what')
      .replace(/\bsuppIy\b/gi, 'supply');
    // Recover Demand/Supply equations if '=' was misread as '-' or subscript 's' as '.'/','
    s = s.replace(/\b(Demand\s*:\s*Q[_]?d)\s*[-–]\s*(\d+)/gi, '$1 = $2');
    s = s.replace(/\b(Supply\s*:\s*Q)[_.,s]?\s*(?:=|[-–])\s*(\d+)/gi, '$1s = $2');
    s = s.replace(/\b(floor|ceiling)\s+M\s+(\d+)/gi, '$1 of $2');
    return s.replace(/\s+/g, ' ').trim();
  }

  function classifyColor(avgR, avgG, avgB) {
    const brightness = (avgR + avgG + avgB) / 3;
    const maxC = Math.max(avgR, avgG, avgB);
    const minC = Math.min(avgR, avgG, avgB);
    const sat = maxC - minC;

    if (sat < 22) {
      if (brightness < 70) return 'Dark / Monochrome';
      if (brightness > 195) return 'Light / White';
      return 'Grayscale / Neutral';
    }
    if (avgB > avgR + 25 && avgB > avgG + 15) return 'Blue';
    if (avgB > 130 && avgG > 130 && avgR < 110) return 'Cyan';
    if (avgR > avgG + 30 && avgR > avgB + 30) return 'Red';
    if (avgG > avgR + 25 && avgG > avgB + 25) return 'Green';
    if (avgR > 150 && avgG > 140 && avgB < 100) return 'Yellow / Warm';
    return 'Multicolor';
  }

  function analyzePixels(width, height, rgbaData, options = {}) {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    const data = rgbaData;
    const totalPixels = w * h;
    const gray = new Float32Array(totalPixels);

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let cornerSum = 0;
    let cornerCount = 0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const p = idx * 4;
        const r = data[p] || 0;
        const g = data[p + 1] || 0;
        const b = data[p + 2] || 0;
        const a = data[p + 3] !== undefined ? data[p + 3] / 255 : 1;
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) * a + 255 * (1 - a);
        gray[idx] = lum;
        sumR += r;
        sumG += g;
        sumB += b;
        if ((x < 2 || x >= w - 2) && (y < 2 || y >= h - 2)) {
          cornerSum += lum;
          cornerCount++;
        }
      }
    }

    const avgR = sumR / totalPixels;
    const avgG = sumG / totalPixels;
    const avgB = sumB / totalPixels;
    const brightness = Math.round((avgR + avgG + avgB) / 3);
    const cornerAvg = cornerCount > 0 ? cornerSum / cornerCount : brightness;
    const fgIsDark = cornerAvg > 127;

    // Edge / stroke density
    let edges = 0;
    for (let y = 0; y < h - 1; y++) {
      for (let x = 0; x < w - 1; x++) {
        const cur = gray[y * w + x];
        if (Math.abs(cur - gray[y * w + x + 1]) > 28 || Math.abs(cur - gray[(y + 1) * w + x]) > 28) {
          edges++;
        }
      }
    }
    const edgeDensity = Number((edges / totalPixels).toFixed(3));

    // Normalized 16x16 patch for Vision.ShapeClassifier
    const gridSize = (options.vision && options.vision.gridSize) || (Vision ? Vision.GRID_SIZE : 16);
    const patch16 = new Float32Array(gridSize * gridSize);
    for (let gy = 0; gy < gridSize; gy++) {
      const sy = Math.min(h - 1, Math.floor((gy * h) / gridSize));
      for (let gx = 0; gx < gridSize; gx++) {
        const sx = Math.min(w - 1, Math.floor((gx * w) / gridSize));
        const val = gray[sy * w + sx] / 255;
        patch16[gy * gridSize + gx] = fgIsDark ? 1 - val : val;
      }
    }

    const visionTop =
      options.vision && typeof options.vision.predict === 'function'
        ? options.vision.predict(patch16, 3)
        : [];

    const rawOcr =
      typeof options.ocrText === 'string'
        ? options.ocrText.trim()
        : runLocalOCR(gray, w, h, fgIsDark);
    const ocrReadable = !rawOcr || isReadableOCR(rawOcr);
    const ocrText = ocrReadable ? rawOcr : '';
    const ocrLowConfidence = Boolean(rawOcr && !ocrReadable);

    const dominantColor = classifyColor(avgR, avgG, avgB);
    const aspectRatio = Number((w / h).toFixed(2));

    return {
      filename: options.filename || 'uploaded-image',
      width: w,
      height: h,
      aspectRatio,
      brightness,
      dominantColor,
      edgeDensity,
      patch16,
      visionTop,
      ocrText,
      ocrLowConfidence,
    };
  }

  function learnPicture(label, analysis, vision, memory) {
    const cleanLabel = String(label || '').trim();
    if (!cleanLabel || !analysis || !analysis.patch16) return null;

    let totalClasses = null;
    if (vision && typeof vision.trainSample === 'function') {
      vision.trainSample(cleanLabel, analysis.patch16, 'Picture');
      if (typeof vision.getStats === 'function') {
        totalClasses = vision.getStats().totalClasses;
      }
    }

    const memKey = `picture ${cleanLabel.toLowerCase()}`;
    if (memory && typeof memory.remember === 'function') {
      memory.remember(
        memKey,
        `${analysis.width}x${analysis.height}, ${analysis.dominantColor}${analysis.ocrText ? `, text: "${analysis.ocrText}"` : ''}`
      );
    }

    return {
      label: cleanLabel,
      totalClasses,
      memoryKey: memKey,
    };
  }

  function solveFromPicture(analysis, userPrompt, brain) {
    const prompt = String(userPrompt || '').trim();
    const topMatch = analysis && analysis.visionTop && analysis.visionTop[0];
    const seenParts = [];

    seenParts.push(
      `• **Image**: ${analysis.filename} (${analysis.width}×${analysis.height}px, ${analysis.dominantColor})`
    );
    if (analysis.ocrText) {
      seenParts.push(`• **Detected Text / Expression**: \`${analysis.ocrText}\``);
    }
    if (topMatch) {
      const pct = Math.round(topMatch.confidence <= 1 ? topMatch.confidence * 100 : topMatch.confidence);
      seenParts.push(
        `• **Visual Recognition**: **${topMatch.label}** (${pct}% match, ${topMatch.category})`
      );
    }

    const isGenericPrompt =
      !prompt ||
      /^(solve|solve this|calculate this|answer this|read this|what is this|what is in this picture\??|analyze this|explain this)$/i.test(
        prompt
      );

    let problemText = '';
    if (analysis.ocrText && isGenericPrompt) {
      problemText = analysis.ocrText;
    } else if (analysis.ocrText && !isGenericPrompt) {
      problemText = `${prompt} ${analysis.ocrText}`.trim();
    } else if (!isGenericPrompt) {
      problemText = prompt;
    }

    let solutionBlock = '';
    let solvedIntent = 'image_read';
    let subTrace = [];

    if (problemText && brain && typeof brain.process === 'function') {
      const subRes = brain.process(problemText);
      subTrace = Array.isArray(subRes.trace) ? subRes.trace : [];
      if (subRes.intent !== 'fallback' && subRes.intent !== 'empty') {
        solvedIntent = subRes.intent === 'calculation' || subRes.intent === 'formula_calculation'
          ? 'image_solve'
          : 'image_read';
        solutionBlock = `\n\n**Solution / Answer:**\n${subRes.reply}`;
      }
    }

    if (!solutionBlock) {
      if (analysis.ocrText) {
        solutionBlock = `\n\nI read \`${analysis.ocrText}\` from the picture. Ask me a specific question about it, or say \`learn this as <name>\` to teach me what this image shows!`;
      } else if (analysis.ocrLowConfidence) {
        solutionBlock = `\n\nThe screenshot text was too small or low-contrast for 100% local OCR — try uploading a larger/cropped image or paste the problem text with your message (e.g., \`Qd = 120 - 2P, Qs = 3P - 30\`).`;
      } else {
        solutionBlock = `\n\nI didn't detect clear printed text or an equation in this picture. You can:\n• Teach me what it is: say \`learn this as <name>\`\n• Or type the formula/question alongside the picture (e.g., \`calculate force mass 10 acceleration 5\`).`;
      }
    }

    return {
      intent: solvedIntent,
      problemText,
      reply: `**What I see in the picture:**\n${seenParts.join('\n')}${solutionBlock}`,
      trace: subTrace,
    };
  }

  return {
    analyzePixels,
    learnPicture,
    solveFromPicture,
    runLocalOCR,
    isReadableOCR,
  };
});
