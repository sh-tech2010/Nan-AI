/**
 * Safe recursive-descent mathematical expression parser and natural-language calculator.
 * Works in both browser (window.AICalculator) and Node.js (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.AICalculator = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CONSTANTS = {
    pi: Math.PI,
    e: Math.E,
    tau: Math.PI * 2,
    phi: (1 + Math.sqrt(5)) / 2,
  };

  const FUNCTIONS = {
    sqrt: (x) => {
      if (x < 0) throw new Error('Cannot take square root of a negative number.');
      return Math.sqrt(x);
    },
    abs: (x) => Math.abs(x),
    sin: (x) => Math.sin(x),
    cos: (x) => Math.cos(x),
    tan: (x) => Math.tan(x),
    log: (x) => {
      if (x <= 0) throw new Error('Logarithm input must be positive.');
      return Math.log10(x);
    },
    ln: (x) => {
      if (x <= 0) throw new Error('Natural log input must be positive.');
      return Math.log(x);
    },
    exp: (x) => Math.exp(x),
    round: (x) => Math.round(x),
    floor: (x) => Math.floor(x),
    ceil: (x) => Math.ceil(x),
    pow: (a, b) => Math.pow(a, b),
    min: (...args) => Math.min(...args),
    max: (...args) => Math.max(...args),
  };

  function tokenize(expr) {
    const tokens = [];
    let i = 0;

    while (i < expr.length) {
      const ch = expr[i];

      if (/\s/.test(ch)) {
        i++;
        continue;
      }

      if (/[0-9.]/.test(ch)) {
        let numStr = '';
        let dotCount = 0;
        while (i < expr.length && /[0-9.]/.test(expr[i])) {
          if (expr[i] === '.') dotCount++;
          if (dotCount > 1) throw new Error('Invalid number format.');
          numStr += expr[i++];
        }
        if (numStr === '.') throw new Error('Invalid standalone decimal point.');
        tokens.push({ type: 'number', value: parseFloat(numStr) });
        continue;
      }

      if (/[a-zA-Z_]/.test(ch)) {
        let id = '';
        while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) {
          id += expr[i++];
        }
        tokens.push({ type: 'ident', value: id.toLowerCase() });
        continue;
      }

      if (ch === '*' && expr[i + 1] === '*') {
        tokens.push({ type: 'op', value: '^' });
        i += 2;
        continue;
      }

      if ('+-*/%^(),'.includes(ch)) {
        const type = ch === '(' ? 'lparen' : ch === ')' ? 'rparen' : ch === ',' ? 'comma' : 'op';
        tokens.push({ type, value: ch });
        i++;
        continue;
      }

      throw new Error(`Unexpected character "${ch}" in expression.`);
    }

    return tokens;
  }

  function evaluateTokens(tokens, variables) {
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpression() {
      let left = parseTerm();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
        const op = consume().value;
        const right = parsePower();
        if (op === '*') left = left * right;
        else if (op === '/') {
          if (right === 0) throw new Error('Division by zero is not allowed.');
          left = left / right;
        } else {
          if (right === 0) throw new Error('Modulo by zero is not allowed.');
          left = left % right;
        }
      }
      return left;
    }

    function parsePower() {
      let base = parseUnary();
      if (peek() && peek().type === 'op' && peek().value === '^') {
        consume();
        const exponent = parsePower();
        return Math.pow(base, exponent);
      }
      return base;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end of expression.');

      if (tok.type === 'number') {
        consume();
        return tok.value;
      }

      if (tok.type === 'ident') {
        consume();
        if (peek() && peek().type === 'lparen') {
          const fn = FUNCTIONS[tok.value];
          if (!fn) throw new Error(`Unknown function "${tok.value}".`);
          consume(); // '('
          const args = [];
          if (peek() && peek().type !== 'rparen') {
            args.push(parseExpression());
            while (peek() && peek().type === 'comma') {
              consume();
              args.push(parseExpression());
            }
          }
          if (!peek() || peek().type !== 'rparen') {
            throw new Error(`Missing closing parenthesis for "${tok.value}()".`);
          }
          consume(); // ')'
          return fn(...args);
        }

        if (Object.prototype.hasOwnProperty.call(CONSTANTS, tok.value)) {
          return CONSTANTS[tok.value];
        }
        if (variables && Object.prototype.hasOwnProperty.call(variables, tok.value)) {
          const val = Number(variables[tok.value]);
          if (!Number.isNaN(val)) return val;
        }
        throw new Error(`Unknown variable or constant "${tok.value}".`);
      }

      if (tok.type === 'lparen') {
        consume();
        const val = parseExpression();
        if (!peek() || peek().type !== 'rparen') {
          throw new Error('Missing closing parenthesis ")".');
        }
        consume();
        return val;
      }

      throw new Error(`Unexpected token "${tok.value}".`);
    }

    const result = parseExpression();
    if (pos < tokens.length) {
      throw new Error(`Unexpected token "${tokens[pos].value}".`);
    }
    return result;
  }

  /**
   * Normalizes natural-language math phrases into a clean mathematical expression.
   */
  function normalizeNaturalMath(input) {
    let text = input.trim().toLowerCase();

    // Strip common conversational prefixes
    text = text.replace(/^(what is|what's|calculate|compute|solve|eval|evaluate|find|how much is)\s+/i, '');
    text = text.replace(/[?=]+$/g, '').trim();

    // Handle "X% of Y" -> "(X / 100) * Y"
    text = text.replace(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?|[a-z_][a-z0-9_]*)/gi, '(($1 / 100) * $2)');

    // Handle "square root of X"
    text = text.replace(/square\s+root\s+of\s+([^\s,]+(?:\s*\([^)]*\))?)/gi, 'sqrt($1)');

    // Handle "X to the power of Y" / "X raised to Y"
    text = text.replace(/\s+(?:to the power of|raised to)\s+/gi, ' ^ ');

    // Word operators
    text = text.replace(/\bplus\b/gi, '+');
    text = text.replace(/\bminus\b/gi, '-');
    text = text.replace(/\b(?:times|multiplied by)\b/gi, '*');
    text = text.replace(/\b(?:divided by|over)\b/gi, '/');
    text = text.replace(/\bmodulo\b|\bmod\b/gi, '%');

    // Relative operations like "add 10 to ans" or "multiply ans by 2"
    text = text.replace(/^add\s+(.+?)\s+to\s+(.+)$/i, '($2) + ($1)');
    text = text.replace(/^subtract\s+(.+?)\s+from\s+(.+)$/i, '($2) - ($1)');
    text = text.replace(/^multiply\s+(.+?)\s+by\s+(.+)$/i, '($1) * ($2)');
    text = text.replace(/^divide\s+(.+?)\s+by\s+(.+)$/i, '($1) / ($2)');

    return text.trim();
  }

  function formatNumber(num) {
    if (!Number.isFinite(num)) return String(num);
    const rounded = Math.round(num * 1e12) / 1e12;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded);
  }

  function evaluate(input, variables = {}) {
    const normalized = normalizeNaturalMath(input);
    if (!normalized) {
      throw new Error('Empty mathematical expression.');
    }
    const tokens = tokenize(normalized);
    if (tokens.length === 0) {
      throw new Error('No mathematical tokens found.');
    }
    const value = evaluateTokens(tokens, variables);
    if (!Number.isFinite(value)) {
      throw new Error('Result is not a finite number.');
    }
    return {
      expression: normalized,
      value,
      formatted: formatNumber(value),
    };
  }

  function looksLikeCalculation(input) {
    const trimmed = input.trim().toLowerCase();
    if (!trimmed) return false;

    if (/^(calculate|compute|solve|eval|evaluate)\b/.test(trimmed)) return true;
    if (/\d\s*%\s*of\s*\d/.test(trimmed)) return true;
    if (/square\s+root\s+of/.test(trimmed)) return true;
    if (/^(add|subtract|multiply|divide)\s+.+\s+(to|from|by)\s+/.test(trimmed)) return true;
    if (/\b(sqrt|sin|cos|tan|log|ln|abs|pow|round|floor|ceil|min|max)\s*\(/.test(trimmed)) return true;

    // Contains digits and math operators
    if (/\d/.test(trimmed) && /[+\-*/%^]/.test(trimmed)) return true;
    if (/\b(plus|minus|times|multiplied by|divided by)\b/.test(trimmed)) return true;

    return false;
  }

  return {
    evaluate,
    normalizeNaturalMath,
    looksLikeCalculation,
    formatNumber,
  };
});
