/**
 * lib/utils.js — shared pure utility functions
 * Zero dependencies, tree-shakeable.
 */

// ─── Currency ─────────────────────────────────────────────────────────────────

/**
 * Format a number as EUR currency string.
 * @param {number|string|null} value
 * @param {boolean} compact — use compact notation (1.2M instead of 1,200,000)
 */
export function formatCurrency(value, compact = false, currency = "EUR") {
  if (value === null || value === undefined || value === "") return "—";
  return new Intl.NumberFormat("en-EU", {
    style: "currency",
    currency: currency || "EUR",
    ...(compact
      ? { notation: "compact", maximumFractionDigits: 1 }
      : { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  }).format(Number(value));
}

// ─── Dates ────────────────────────────────────────────────────────────────────

/**
 * Format a date/ISO string to "15 Jan 2026" style.
 */
export function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Format a date/ISO string to "15 Jan 2026, 14:30" style.
 */
export function formatDateTime(d) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Return a relative time string: "3 hours ago", "in 2 days", etc.
 */
export function formatRelativeTime(d) {
  if (!d) return "—";
  const date = new Date(d);
  const now = new Date();
  const diffMs = date - now;
  const diffSecs = Math.round(diffMs / 1000);
  const diffMins = Math.round(diffSecs / 60);
  const diffHours = Math.round(diffMins / 60);
  const diffDays = Math.round(diffHours / 24);

  if (Math.abs(diffSecs) < 60) return "just now";
  if (Math.abs(diffMins) < 60)
    return diffMins > 0 ? `in ${diffMins}m` : `${-diffMins}m ago`;
  if (Math.abs(diffHours) < 24)
    return diffHours > 0 ? `in ${diffHours}h` : `${-diffHours}h ago`;
  if (Math.abs(diffDays) < 30)
    return diffDays > 0 ? `in ${diffDays}d` : `${-diffDays}d ago`;
  return formatDate(d);
}

/**
 * Check whether a deadline has passed.
 */
export function isDeadlinePassed(deadline) {
  if (!deadline) return false;
  return new Date(deadline) < new Date();
}

/**
 * Days remaining until a date (negative if past).
 */
export function daysUntil(date) {
  if (!date) return null;
  const ms = new Date(date) - new Date();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

/**
 * Calculate duration in days between two dates.
 * Returns a human-readable string like "14 days" or "3 months".
 */
export function calculateDuration(startDate, endDate) {
  if (!startDate || !endDate) return "—";
  const days = Math.abs(Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)));
  if (days < 1) return "< 1 day";
  if (days === 1) return "1 day";
  if (days < 30) return `${days} days`;
  if (days < 365) return `${Math.round(days / 30)} months`;
  return `${(days / 365).toFixed(1)} years`;
}

// ─── Strings ──────────────────────────────────────────────────────────────────

/**
 * Convert snake_case / kebab-case to Title Case.
 */
export function humanize(str) {
  if (!str) return "";
  return str.replace(/[_-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Truncate a string to maxLen with an ellipsis.
 */
export function truncate(str, maxLen = 80) {
  if (!str) return "";
  return str.length > maxLen ? str.slice(0, maxLen) + "…" : str;
}

/**
 * Get initials from a name or email.
 */
export function initials(nameOrEmail) {
  if (!nameOrEmail) return "?";
  const parts = nameOrEmail.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

// ─── Numbers ──────────────────────────────────────────────────────────────────

/**
 * Clamp a value between min and max.
 */
export function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

/**
 * Round to n decimal places.
 */
export function round(val, decimals = 2) {
  const factor = Math.pow(10, decimals);
  return Math.round(Number(val) * factor) / factor;
}

/**
 * Format a percentage: 0.85 → "85.0%"
 */
export function formatPercent(val, decimals = 1) {
  if (val === null || val === undefined) return "—";
  return `${(Number(val) * 100).toFixed(decimals)}%`;
}

// ─── Arrays ───────────────────────────────────────────────────────────────────

/**
 * Group an array of objects by a key.
 * @template T
 * @param {T[]} arr
 * @param {(item: T) => string} keyFn
 * @returns {Record<string, T[]>}
 */
export function groupBy(arr, keyFn) {
  return arr.reduce((acc, item) => {
    const key = keyFn(item);
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
}

/**
 * Sort array by one or more keys, with direction support.
 * @param {any[]} arr
 * @param {string} key
 * @param {"asc"|"desc"} dir
 */
export function sortBy(arr, key, dir = "asc") {
  return [...arr].sort((a, b) => {
    const av = a[key] ?? "";
    const bv = b[key] ?? "";
    const cmp = av < bv ? -1 : av > bv ? 1 : 0;
    return dir === "asc" ? cmp : -cmp;
  });
}

// ─── URLs ─────────────────────────────────────────────────────────────────────

/**
 * Build a query string from a params object, skipping null/empty values.
 */
export function buildQueryString(params) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && v !== undefined && v !== "") {
      sp.set(k, String(v));
    }
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

// ─── Classnames ───────────────────────────────────────────────────────────────

/**
 * Merge class names, filtering falsy values.
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

// ─── Algorithms (re-exported for UI use) ─────────────────────────────────────

/**
 * WSM — Weighted Sum Model score calculation.
 * @param {Array<{score: number, max_score: number, weight: number}>} scores
 * @returns {number}
 */
export function calculateWsmScore(scores) {
  if (!scores?.length) return 0;
  const total = scores.reduce((sum, s) => {
    const normalized =
      (Number(s.score) / Number(s.max_score)) * Number(s.weight);
    return sum + normalized;
  }, 0);
  return round(total, 2);
}

/**
 * MEAT — Most Economically Advantageous Tender score.
 * @param {number} price
 * @param {number} qualityScore  (0-100)
 * @param {number} priceWeight   (e.g. 40)
 * @param {number} qualityWeight (e.g. 60)
 * @param {number} lowestPrice
 * @returns {number}
 */
export function calculateMeatScore(
  price,
  qualityScore,
  priceWeight,
  qualityWeight,
  lowestPrice,
) {
  if (!price || price === 0) return 0;
  const priceScore = (lowestPrice / price) * 100;
  const total =
    (priceWeight / 100) * priceScore + (qualityWeight / 100) * qualityScore;
  return round(total, 2);
}

/**
 * IQR-based abnormally low detection.
 * Returns indices of abnormally low prices.
 * @param {number[]} prices
 * @param {number} thresholdFactor
 * @returns {number[]}
 */
export function detectAbnormallyLow(prices, thresholdFactor = 1.5) {
  if (prices.length < 4) return [];
  const sorted = [...prices].map(Number).sort((a, b) => a - b);
  const n = sorted.length;
  const q1 = sorted[Math.floor(n / 4)];
  const q3 = sorted[Math.floor((3 * n) / 4)];
  const iqr = q3 - q1;
  const lowerBound = q1 - thresholdFactor * iqr;
  return prices
    .map(Number)
    .map((p, i) => (p < lowerBound ? i : -1))
    .filter((i) => i !== -1);
}
