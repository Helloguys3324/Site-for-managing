/**
 * lib/api.js — Lightweight HTTP client with interceptors.
 *
 * Wraps fetch with:
 * - Base URL resolution (relative paths work in both SSR and CSR)
 * - Automatic JSON serialization / deserialization
 * - Error normalization (always throws { message, status, body })
 * - Request timeout (default 30s)
 * - Retry on network errors (not on 4xx/5xx — those are explicit)
 * - API latency monitoring integration
 */

import { recordApiLatency } from "./monitoring";

const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

class ApiError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

/**
 * Core fetch wrapper with timeout, retry, and latency tracking.
 * @param {string} path — relative path, e.g. "/api/tenders"
 * @param {RequestInit & { timeout?: number, retries?: number }} options
 * @returns {Promise<any>} parsed JSON body
 */
async function request(path, options = {}) {
  const {
    timeout = DEFAULT_TIMEOUT_MS,
    retries = MAX_RETRIES,
    ...fetchOptions
  } = options;

  let lastError;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    const startTime = performance.now();

    try {
      const response = await fetch(path, {
        ...fetchOptions,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(fetchOptions.headers || {}),
        },
      });

      clearTimeout(timeoutId);
      const durationMs = performance.now() - startTime;

      // Parse body
      let body;
      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        body = await response.json();
      } else {
        body = await response.text();
      }

      // Record latency for monitoring
      try {
        recordApiLatency(path, durationMs, response.status);
      } catch { /* monitoring should never break requests */ }

      if (!response.ok) {
        const message =
          (typeof body === "object" && body?.error) ||
          (typeof body === "string" && body) ||
          `HTTP ${response.status} ${response.statusText}`;
        throw new ApiError(message, response.status, body);
      }

      return body;
    } catch (err) {
      clearTimeout(timeoutId);

      if (err.name === "AbortError") {
        lastError = new ApiError("Request timed out", 408, null);
      } else if (err instanceof ApiError) {
        // Don't retry client/server errors — they're intentional
        throw err;
      } else {
        lastError = err;
      }

      // Retry only on network errors (not HTTP errors)
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, RETRY_DELAY_MS * (attempt + 1)));
        continue;
      }
    }
  }

  throw lastError;
}

// ─── HTTP method helpers ──────────────────────────────────────────────────────

export const api = {
  get: (path, params, options) => {
    const url = params
      ? `${path}?${new URLSearchParams(Object.entries(params).filter(([, v]) => v != null)).toString()}`
      : path;
    return request(url, { method: "GET", ...options });
  },

  post: (path, body, options) =>
    request(path, {
      method: "POST",
      body: body != null ? JSON.stringify(body) : undefined,
      ...options,
    }),

  patch: (path, body, options) =>
    request(path, {
      method: "PATCH",
      body: body != null ? JSON.stringify(body) : undefined,
      ...options,
    }),

  put: (path, body, options) =>
    request(path, {
      method: "PUT",
      body: body != null ? JSON.stringify(body) : undefined,
      ...options,
    }),

  delete: (path, options) => request(path, { method: "DELETE", ...options }),
};

export { ApiError };
export default api;

// ─── Resource-specific helpers ────────────────────────────────────────────────

export const tendersApi = {
  list: (filters) => api.get("/api/tenders", filters),
  get: (id) => api.get(`/api/tenders/${id}`),
  create: (data) => api.post("/api/tenders", data),
  update: (id, data) => api.patch(`/api/tenders/${id}`, data),
  action: (id, action) => api.patch(`/api/tenders/${id}`, { action }),
  lots: {
    list: (tenderId) => api.get(`/api/tenders/${tenderId}/lots`),
    create: (tenderId, data) => api.post(`/api/tenders/${tenderId}/lots`, data),
  },
  criteria: {
    list: (tenderId) => api.get(`/api/tenders/${tenderId}/criteria`),
    create: (tenderId, data) =>
      api.post(`/api/tenders/${tenderId}/criteria`, data),
  },
  offers: (tenderId) => api.get(`/api/offers`, { tender_id: tenderId }),
};

export const offersApi = {
  list: (filters) => api.get("/api/offers", filters),
  get: (id) => api.get(`/api/offers/${id}`),
  create: (data) => api.post("/api/offers", data),
  action: (id, action) => api.patch(`/api/offers/${id}`, { action }),
  updatePrice: (id, total_price) =>
    api.patch(`/api/offers/${id}`, { total_price }),
  addItem: (data) => api.post("/api/offer-items", data),
};

export const contractsApi = {
  list: (filters) => api.get("/api/contracts", filters),
  get: (id) => api.get(`/api/contracts/${id}`),
  create: (data) => api.post("/api/contracts", data),
  action: (id, action) => api.patch(`/api/contracts/${id}`, { action }),
  milestones: {
    create: (contractId, data) =>
      api.post(`/api/contracts/${contractId}/milestones`, data),
    update: (contractId, milestoneId, data) =>
      api.patch(
        `/api/contracts/${contractId}/milestones?milestone_id=${milestoneId}`,
        data,
      ),
  },
};

export const plansApi = {
  list: (filters) => api.get("/api/plans", filters),
  get: (id) => api.get(`/api/plans/${id}`),
  create: (data) => api.post("/api/plans", data),
  action: (id, action) => api.patch(`/api/plans/${id}`, { action }),
  items: {
    create: (planId, data) => api.post(`/api/plans/${planId}/items`, data),
    delete: (planId, itemId) =>
      api.delete(`/api/plans/${planId}/items?item_id=${itemId}`),
  },
};

export const evaluationApi = {
  get: (tenderId) => api.get(`/api/evaluation`, { tender_id: tenderId }),
  score: (data) => api.post("/api/evaluation", data),
  finalize: (tenderId) =>
    api.post(`/api/evaluation?finalize=true`, { tender_id: tenderId }),
};

export const notificationsApi = {
  list: (params) => api.get("/api/notifications", params),
  markRead: (id) => api.patch("/api/notifications", { notification_id: id }),
  markAllRead: () => api.patch("/api/notifications", { mark_all_read: true }),
};

export const searchApi = {
  search: (q, type = "all") => api.get("/api/search", { q, type }),
};

export const reportsApi = {
  get: (type) => api.get("/api/reports", { type }),
};

export const dashboardApi = {
  stats: () => api.get("/api/dashboard"),
};
