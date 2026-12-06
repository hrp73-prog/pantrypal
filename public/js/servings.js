'use strict';

const FRACTION_TABLE = [
  [0.125, '1/8'],
  [0.25, '1/4'],
  [0.333, '1/3'],
  [0.375, '3/8'],
  [0.5, '1/2'],
  [0.625, '5/8'],
  [0.667, '2/3'],
  [0.75, '3/4'],
  [0.875, '7/8'],
];

/**
 * Parse a single positive numeric/fraction token such as "200", "1.5", "1/2", or "1 1/2".
 * Returns null if the token is non-numeric.
 * @param {string} raw
 * @returns {number|null}
 */
export function parseQuantityNumber(raw) {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return null;

  const mixedMatch = cleaned.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    return den > 0 ? whole + num / den : null;
  }

  const fracMatch = cleaned.match(/^(\d+)\/(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    return den > 0 ? num / den : null;
  }

  if (/^\d+(?:\.\d+)?$/.test(cleaned)) {
    const val = Number(cleaned);
    return Number.isFinite(val) && val > 0 ? val : null;
  }

  return null;
}

/**
 * Format a scaled positive numeric value into a readable cooking quantity.
 * Large metric measurements (>= 25) round cleanly to whole integers.
 * Smaller quantities snap cleanly to familiar kitchen fractions when close.
 * @param {number} value
 * @returns {string}
 */
export function formatScaledNumber(value) {
  if (!Number.isFinite(value) || value <= 0) return '';

  if (value >= 25) {
    return String(Math.round(value));
  }

  const whole = Math.floor(value);
  const frac = value - whole;

  if (frac < 0.05) {
    return String(Math.max(1, whole));
  }
  if (frac > 0.94) {
    return String(whole + 1);
  }

  for (const [target, label] of FRACTION_TABLE) {
    if (Math.abs(frac - target) <= 0.045) {
      return whole > 0 ? `${whole} ${label}` : label;
    }
  }

  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(/\.0$/, '');
}

/**
 * Scale an ingredient quantity string from baseServings to targetServings.
 * Supports ranges like "2-3" and falls back cleanly for descriptive quantities.
 * @param {string} rawQuantity
 * @param {number} baseServings
 * @param {number} targetServings
 * @returns {string}
 */
export function scaleQuantityText(rawQuantity, baseServings, targetServings) {
  const text = String(rawQuantity || '').trim();
  if (!text) return '';

  const base = Number(baseServings);
  const target = Number(targetServings);
  if (!Number.isFinite(base) || base <= 0 || !Number.isFinite(target) || target <= 0 || base === target) {
    return text;
  }

  const factor = target / base;
  const rangeMatch = text.match(/^(.+?)\s*([-–]|to)\s*(.+)$/i);
  if (rangeMatch) {
    const startNum = parseQuantityNumber(rangeMatch[1]);
    const endNum = parseQuantityNumber(rangeMatch[3]);
    if (startNum !== null && endNum !== null) {
      const sep = rangeMatch[2] === 'to' ? ' to ' : '-';
      return `${formatScaledNumber(startNum * factor)}${sep}${formatScaledNumber(endNum * factor)}`;
    }
  }

  const parsed = parseQuantityNumber(text);
  if (parsed === null) {
    return text;
  }
  return formatScaledNumber(parsed * factor);
}
