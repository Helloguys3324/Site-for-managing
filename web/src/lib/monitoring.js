/**
 * lib/monitoring.js — Client-side performance monitoring and error tracking.
 *
 * Captures Web Vitals, JS errors, unhandled rejections, and API latency.
 * In production, these metrics would be sent to an observability platform
 * (e.g., Datadog, Sentry, or a custom telemetry endpoint).
 */

// ─── Error Tracking ─────────────────────────────────────────────────────────────

const _errorBuffer = [];
const MAX_ERROR_BUFFER = 50;

/**
 * Initialize global error listeners.
 * Call once on app mount (e.g., in root.tsx).
 */
export function initErrorTracking() {
  if (typeof window === "undefined") return;

  // Uncaught JS errors
  window.addEventListener("error", (event) => {
    captureError({
      type: "uncaught_error",
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      stack: event.error?.stack,
    });
  });

  // Unhandled promise rejections
  window.addEventListener("unhandledrejection", (event) => {
    captureError({
      type: "unhandled_rejection",
      message: event.reason?.message || String(event.reason),
      stack: event.reason?.stack,
    });
  });

  console.log("[Monitoring] Error tracking initialized");
}

/**
 * Manually capture an error.
 * @param {object} error
 */
export function captureError(error) {
  const entry = {
    ...error,
    timestamp: new Date().toISOString(),
    url: typeof window !== "undefined" ? window.location.href : "",
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
  };

  _errorBuffer.push(entry);
  if (_errorBuffer.length > MAX_ERROR_BUFFER) {
    _errorBuffer.shift();
  }

  // In production, flush to telemetry endpoint:
  // flushErrors([entry]);

  if (process.env.NODE_ENV === "development") {
    console.error("[Monitoring]", entry);
  }
}

/**
 * Get all captured errors (useful for admin debug panels).
 * @returns {object[]}
 */
export function getErrorLog() {
  return [..._errorBuffer];
}

// ─── Performance Metrics ────────────────────────────────────────────────────────

const _metrics = {};

/**
 * Initialize Web Vitals collection.
 * Uses the Performance Observer API to track key metrics.
 */
export function initPerformanceMonitoring() {
  if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") return;

  // First Contentful Paint (FCP)
  try {
    const fcpObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === "first-contentful-paint") {
          _metrics.fcp = Math.round(entry.startTime);
        }
      }
    });
    fcpObserver.observe({ type: "paint", buffered: true });
  } catch { /* unsupported */ }

  // Largest Contentful Paint (LCP)
  try {
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      _metrics.lcp = Math.round(lastEntry.startTime);
    });
    lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });
  } catch { /* unsupported */ }

  // Cumulative Layout Shift (CLS)
  try {
    let clsValue = 0;
    const clsObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      }
      _metrics.cls = Math.round(clsValue * 1000) / 1000;
    });
    clsObserver.observe({ type: "layout-shift", buffered: true });
  } catch { /* unsupported */ }

  // First Input Delay (FID) — via event timing
  try {
    const fidObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === "first-input") {
          _metrics.fid = Math.round(entry.processingStart - entry.startTime);
        }
      }
    });
    fidObserver.observe({ type: "first-input", buffered: true });
  } catch { /* unsupported */ }

  // Time to First Byte (TTFB)
  try {
    const navEntries = performance.getEntriesByType("navigation");
    if (navEntries.length > 0) {
      _metrics.ttfb = Math.round(navEntries[0].responseStart);
    }
  } catch { /* unsupported */ }

  console.log("[Monitoring] Performance tracking initialized");
}

/**
 * Get current performance metrics.
 * @returns {object}
 */
export function getPerformanceMetrics() {
  return { ..._metrics };
}

// ─── API Latency Tracking ───────────────────────────────────────────────────────

const _apiLatencies = [];
const MAX_LATENCY_ENTRIES = 200;

/**
 * Record an API call's latency.
 * @param {string} endpoint
 * @param {number} durationMs
 * @param {number} statusCode
 */
export function recordApiLatency(endpoint, durationMs, statusCode) {
  _apiLatencies.push({
    endpoint,
    duration: Math.round(durationMs),
    status: statusCode,
    timestamp: Date.now(),
  });
  if (_apiLatencies.length > MAX_LATENCY_ENTRIES) {
    _apiLatencies.shift();
  }
}

/**
 * Get API latency statistics.
 * @returns {{ avg: number, p95: number, p99: number, count: number }}
 */
export function getApiLatencyStats() {
  if (_apiLatencies.length === 0) return { avg: 0, p95: 0, p99: 0, count: 0 };

  const durations = _apiLatencies.map(l => l.duration).sort((a, b) => a - b);
  const n = durations.length;
  return {
    avg: Math.round(durations.reduce((s, d) => s + d, 0) / n),
    p95: durations[Math.floor(n * 0.95)] || 0,
    p99: durations[Math.floor(n * 0.99)] || 0,
    count: n,
    errorRate: Math.round((_apiLatencies.filter(l => l.status >= 400).length / n) * 100),
  };
}

// ─── Bundle Info ────────────────────────────────────────────────────────────────

/**
 * Get runtime environment info for debugging.
 * @returns {object}
 */
export function getRuntimeInfo() {
  return {
    env: process.env.NODE_ENV || "development",
    buildTime: process.env.BUILD_TIME || "unknown",
    version: process.env.APP_VERSION || "0.0.0",
    platform: typeof navigator !== "undefined" ? navigator.platform : "server",
    language: typeof navigator !== "undefined" ? navigator.language : "en",
    timezone: typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC",
    memory: typeof performance !== "undefined" && performance.memory
      ? {
          used: Math.round(performance.memory.usedJSHeapSize / 1048576),
          total: Math.round(performance.memory.totalJSHeapSize / 1048576),
          limit: Math.round(performance.memory.jsHeapSizeLimit / 1048576),
        }
      : null,
  };
}
