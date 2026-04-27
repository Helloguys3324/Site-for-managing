/**
 * lib/security.js — Enterprise security utilities.
 *
 * Provides XSS sanitization, CSRF token management,
 * input validation guards, and rate limiting primitives.
 */

// ─── XSS Sanitization ──────────────────────────────────────────────────────────

const DANGEROUS_PATTERNS = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /on\w+\s*=\s*["'][^"']*["']/gi,
  /javascript\s*:/gi,
  /data\s*:\s*text\/html/gi,
  /expression\s*\(/gi,
  /eval\s*\(/gi,
  /vbscript\s*:/gi,
];

/**
 * Sanitize a string by stripping dangerous HTML/JS patterns.
 * For display only — NOT a replacement for server-side sanitization.
 * @param {string} input
 * @returns {string}
 */
export function sanitizeInput(input) {
  if (typeof input !== "string") return input;
  let clean = input;
  for (const pattern of DANGEROUS_PATTERNS) {
    clean = clean.replace(pattern, "");
  }
  return clean
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

/**
 * Deep-sanitize an object's string values.
 * @param {Record<string, any>} obj
 * @returns {Record<string, any>}
 */
export function sanitizeObject(obj) {
  if (!obj || typeof obj !== "object") return obj;
  const result = Array.isArray(obj) ? [] : {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === "string") {
      result[key] = sanitizeInput(value);
    } else if (typeof value === "object" && value !== null) {
      result[key] = sanitizeObject(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

// ─── CSRF Token Management ──────────────────────────────────────────────────────

let _csrfToken = null;

/**
 * Get or fetch a CSRF token for state-mutating requests.
 * @returns {Promise<string>}
 */
export async function getCsrfToken() {
  if (_csrfToken) return _csrfToken;
  try {
    const res = await fetch("/api/auth/csrf");
    const data = await res.json();
    _csrfToken = data.csrfToken;
    return _csrfToken;
  } catch {
    return "";
  }
}

/**
 * Clear the cached CSRF token (e.g. on logout).
 */
export function clearCsrfToken() {
  _csrfToken = null;
}

// ─── Rate Limiting (Client-Side) ────────────────────────────────────────────────

const _rateLimitMap = new Map();

/**
 * Simple client-side rate limiter.
 * Returns true if the action should be allowed, false if rate-limited.
 *
 * @param {string} key — unique action identifier
 * @param {number} maxRequests — max requests per window
 * @param {number} windowMs — time window in milliseconds
 * @returns {boolean}
 */
export function rateLimit(key, maxRequests = 10, windowMs = 60000) {
  const now = Date.now();
  if (!_rateLimitMap.has(key)) {
    _rateLimitMap.set(key, []);
  }
  const timestamps = _rateLimitMap.get(key).filter(t => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    _rateLimitMap.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  _rateLimitMap.set(key, timestamps);
  return true;
}

// ─── Content Security Policy ────────────────────────────────────────────────────

/**
 * Generate a nonce for inline scripts (CSP compliance).
 * @returns {string}
 */
export function generateNonce() {
  const array = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < 16; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  return btoa(String.fromCharCode(...array));
}

// ─── Session Security ───────────────────────────────────────────────────────────

/**
 * Check if the current session has expired based on the session expiry time.
 * @param {string} expiresAt — ISO date string
 * @returns {boolean}
 */
export function isSessionExpired(expiresAt) {
  if (!expiresAt) return true;
  return new Date(expiresAt) < new Date();
}

/**
 * Get time remaining in session (in minutes).
 * @param {string} expiresAt
 * @returns {number}
 */
export function sessionTimeRemaining(expiresAt) {
  if (!expiresAt) return 0;
  const remaining = new Date(expiresAt) - new Date();
  return Math.max(0, Math.floor(remaining / 60000));
}

// ─── Permission Guards ──────────────────────────────────────────────────────────

/**
 * Assert a permission check. Throws if not authorized.
 * Use in event handlers before executing sensitive operations.
 *
 * @param {boolean} condition
 * @param {string} message
 */
export function assertAuthorized(condition, message = "Unauthorized") {
  if (!condition) {
    throw new Error(`[AUTH] ${message}`);
  }
}

/**
 * Check if a user has ownership of an entity.
 * @param {object} entity — must have org_id or user_id field
 * @param {object} user — current user
 * @returns {boolean}
 */
export function isOwner(entity, user) {
  if (!entity || !user) return false;
  if (user.role === "admin") return true;
  if (entity.org_id && entity.org_id === user.org_id) return true;
  if (entity.user_id && entity.user_id === user.id) return true;
  return false;
}
