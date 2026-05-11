/**
 * mtender-client.js — Low-level HTTP client for Moldova's MTender Public API.
 *
 * Endpoints:
 *   GET /tenders               → paginated list of tender OCIDs
 *   GET /tenders/{ocid}        → full OCDS compiled release package
 *   GET /tenders?offset={date} → next page of results
 *
 * Base URL: https://public.mtender.gov.md
 *
 * Features:
 *   - Automatic pagination via `offset` field
 *   - Configurable max pages to prevent runaway fetching
 *   - Timeout and retry with exponential backoff
 *   - Graceful error handling with structured error objects
 */

const MTENDER_BASE_URL =
  process.env.MTENDER_API_URL || "https://public.mtender.gov.md";

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1_000;
const DEFAULT_MAX_PAGES = parseInt(process.env.MTENDER_MAX_PAGES || "5", 10);

// ─── Simple in-memory cache ──────────────────────────────────────────────────

const cache = new Map();
const CACHE_TTL_LIST = parseInt(
  process.env.MTENDER_CACHE_TTL_LIST || "300",
  10
) * 1000; // 5 min
const CACHE_TTL_DETAIL = parseInt(
  process.env.MTENDER_CACHE_TTL_DETAIL || "900",
  10
) * 1000; // 15 min

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > entry.ttl) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data, ttl) {
  // Cap cache size to prevent memory leaks
  if (cache.size > 500) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
  cache.set(key, { data, timestamp: Date.now(), ttl });
}

/** Clear all cached entries (useful for testing / forced refresh). */
export function clearCache() {
  cache.clear();
}

// ─── Error class ─────────────────────────────────────────────────────────────

export class MTenderError extends Error {
  constructor(message, status = null, cause = null) {
    super(message);
    this.name = "MTenderError";
    this.status = status;
    this.cause = cause;
  }
}

// ─── Core fetch with timeout + retry ─────────────────────────────────────────

async function fetchWithRetry(url, options = {}) {
  const { timeout = DEFAULT_TIMEOUT_MS, retries = MAX_RETRIES } = options;

  let lastError;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "User-Agent": "ProcureNet/1.0 (OCDS Integration)",
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new MTenderError(
          `MTender API returned ${response.status}: ${response.statusText}`,
          response.status
        );
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new MTenderError(
          `Unexpected content type: ${contentType}`,
          response.status
        );
      }

      return await response.json();
    } catch (err) {
      clearTimeout(timeoutId);

      if (err.name === "AbortError") {
        lastError = new MTenderError("MTender API request timed out", 408);
      } else if (err instanceof MTenderError) {
        // Don't retry client errors (4xx)
        if (err.status && err.status >= 400 && err.status < 500) {
          throw err;
        }
        lastError = err;
      } else {
        lastError = new MTenderError(
          `Network error: ${err.message}`,
          null,
          err
        );
      }

      if (attempt < retries) {
        const delay = RETRY_DELAY_MS * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
    }
  }

  throw lastError;
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Fetch a single page of tender OCIDs from the MTender listing endpoint.
 *
 * @param {string|null} offset — ISO date string for pagination (from previous response)
 * @returns {Promise<{ data: Array<{ocid: string, date: string}>, offset: string|null }>}
 */
export async function fetchTenderList(offset = null) {
  const cacheKey = `list:${offset || "first"}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  let url = `${MTENDER_BASE_URL}/tenders`;
  if (offset) {
    url += `?offset=${encodeURIComponent(offset)}`;
  }

  const result = await fetchWithRetry(url);

  // Normalize the response
  const normalized = {
    data: Array.isArray(result.data) ? result.data : [],
    offset: result.offset || null,
  };

  setCache(cacheKey, normalized, CACHE_TTL_LIST);
  return normalized;
}

/**
 * Fetch the full OCDS release package for a specific tender.
 *
 * @param {string} ocid — The tender OCID (e.g., "ocds-b3wdp1-MD-1767253869969")
 * @returns {Promise<Object>} — Full OCDS release package with compiledRelease(s)
 */
export async function fetchTenderDetail(ocid) {
  if (!ocid) throw new MTenderError("OCID is required");

  const cacheKey = `detail:${ocid}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url = `${MTENDER_BASE_URL}/tenders/${encodeURIComponent(ocid)}`;
  const result = await fetchWithRetry(url);

  setCache(cacheKey, result, CACHE_TTL_DETAIL);
  return result;
}

/**
 * Fetch multiple pages of tender OCIDs, auto-following pagination.
 *
 * @param {Object} options
 * @param {number} options.maxPages — Maximum number of pages to fetch (default: 5)
 * @param {string|null} options.startOffset — Starting offset for pagination
 * @returns {Promise<{ tenders: Array<{ocid: string, date: string}>, nextOffset: string|null, pagesFetched: number }>}
 */
export async function fetchAllPages({
  maxPages = DEFAULT_MAX_PAGES,
  startOffset = null,
} = {}) {
  const allTenders = [];
  let currentOffset = startOffset;
  let pagesFetched = 0;

  for (let page = 0; page < maxPages; page++) {
    try {
      const result = await fetchTenderList(currentOffset);
      pagesFetched++;

      if (!result.data.length) break;

      allTenders.push(...result.data);

      // If no more pages or same offset returned, stop
      if (!result.offset || result.offset === currentOffset) break;

      currentOffset = result.offset;
    } catch (err) {
      console.error(
        `[MTender] Page ${page + 1} fetch failed:`,
        err.message
      );
      break; // Return what we have so far
    }
  }

  return {
    tenders: allTenders,
    nextOffset: currentOffset,
    pagesFetched,
  };
}

/**
 * Fetch recent tenders by starting from a recent date offset.
 * Useful for getting the latest procurement data.
 *
 * @param {number} daysBack — How many days back to start from (default: 30)
 * @param {number} maxPages — Max pages to fetch
 * @returns {Promise<{ tenders: Array, nextOffset: string|null, pagesFetched: number }>}
 */
export async function fetchRecentTenders(daysBack = 30, maxPages = 3) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - daysBack);
  const startOffset = startDate.toISOString();

  return fetchAllPages({ maxPages, startOffset });
}

/**
 * Health check — verifies the MTender API is reachable.
 *
 * @returns {Promise<{ ok: boolean, latencyMs: number, error?: string }>}
 */
export async function healthCheck() {
  const start = Date.now();
  try {
    await fetchWithRetry(`${MTENDER_BASE_URL}/tenders`, {
      timeout: 5000,
      retries: 0,
    });
    return { ok: true, latencyMs: Date.now() - start };
  } catch (err) {
    return { ok: false, latencyMs: Date.now() - start, error: err.message };
  }
}
