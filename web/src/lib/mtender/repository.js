/**
 * repository.js — Unified data provider pattern.
 * Abstracts the data source (MTender API vs demo) so the app's
 * business logic never knows where the data comes from.
 */

import { fetchTenderList, fetchTenderDetail, fetchRecentTenders, fetchAllPages, healthCheck } from "./mtender-client.js";
import { mapReleasePackage, mapCompiledRelease } from "./ocds-mapper.js";
import { translateStatus } from "./status-translator.js";

const DATA_SOURCE = process.env.DATA_SOURCE || "demo";

function isMTenderEnabled() {
  return DATA_SOURCE === "mtender";
}

// ─── Tender List ─────────────────────────────────────────────────────────────

/**
 * List tenders with optional filters.
 * @param {Object} filters
 * @param {string} [filters.status] — ProcureNet status filter
 * @param {string} [filters.search] — Text search query
 * @param {string} [filters.offset] — MTender pagination offset
 * @param {number} [filters.limit] — Max results per page
 * @param {string} [filters.category] — mainProcurementCategory filter
 * @returns {Promise<{ items: Array, total: number, offset: string|null, source: string }>}
 */
export async function listTenders(filters = {}) {
  if (!isMTenderEnabled()) {
    return { items: [], total: 0, offset: null, source: "demo" };
  }

  try {
    const limit =
      Number.isFinite(Number(filters.limit)) && Number(filters.limit) > 0
        ? Number(filters.limit)
        : null;
    const maxPages = limit ? Math.ceil(limit / 100) : 3;
    const { tenders: ocidList, nextOffset } = await fetchAllPages({
      maxPages,
      startOffset: filters.offset || null,
    });

    // Fetch details for each tender (in parallel, batched)
    const batchSize = 10;
    const allMapped = [];

    for (let i = 0; i < ocidList.length; i += batchSize) {
      const batch = ocidList.slice(i, i + batchSize);
      const details = await Promise.allSettled(
        batch.map(item => fetchTenderDetail(item.ocid))
      );

      for (let j = 0; j < details.length; j++) {
        if (details[j].status === "fulfilled" && details[j].value) {
          const mapped = mapReleasePackage(details[j].value, batch[j].ocid);
          if (mapped) allMapped.push(mapped);
        }
      }
    }

    // Apply client-side filters
    let filtered = allMapped;

    if (filters.status) {
      filtered = filtered.filter(t => t.status === filters.status);
    }

    if (filters.search) {
      const q = filters.search.toLowerCase();
      filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.reference_number.toLowerCase().includes(q) ||
        t.org_name.toLowerCase().includes(q) ||
        t.cpv_description.toLowerCase().includes(q)
      );
    }

    if (filters.category) {
      filtered = filtered.filter(t => t.main_category === filters.category);
    }

    if (filters.procurement_method) {
      const method = String(filters.procurement_method).toLowerCase();
      filtered = filtered.filter(
        (t) => (t.procurement_method || "").toLowerCase() === method,
      );
    }

    if (filters.cpv_code) {
      const cpv = String(filters.cpv_code).trim();
      filtered = filtered.filter((t) => (t.cpv_code || "").startsWith(cpv));
    }

    if (filters.min_value !== undefined && filters.min_value !== null && filters.min_value !== "") {
      const min = Number(filters.min_value);
      if (Number.isFinite(min)) {
        filtered = filtered.filter((t) => Number(t.estimated_value || 0) >= min);
      }
    }

    if (filters.max_value !== undefined && filters.max_value !== null && filters.max_value !== "") {
      const max = Number(filters.max_value);
      if (Number.isFinite(max)) {
        filtered = filtered.filter((t) => Number(t.estimated_value || 0) <= max);
      }
    }

    if (filters.date_from) {
      const fromTs = new Date(filters.date_from).getTime();
      if (Number.isFinite(fromTs)) {
        filtered = filtered.filter((t) => {
          const ts = new Date(t.created_at).getTime();
          return Number.isFinite(ts) && ts >= fromTs;
        });
      }
    }

    if (filters.date_to) {
      const toTs = new Date(filters.date_to).getTime();
      if (Number.isFinite(toTs)) {
        filtered = filtered.filter((t) => {
          const ts = new Date(t.created_at).getTime();
          return Number.isFinite(ts) && ts <= toTs;
        });
      }
    }

    if (limit) {
      filtered = filtered.slice(0, limit);
    }

    return {
      items: filtered,
      total: filtered.length,
      offset: nextOffset,
      source: "mtender",
    };
  } catch (err) {
    console.error("[Repository] listTenders failed:", err.message);
    return { items: [], total: 0, offset: null, source: "mtender", error: err.message };
  }
}

// ─── Tender Detail ───────────────────────────────────────────────────────────

/**
 * Get a single tender by OCID.
 * @param {string} ocid
 * @returns {Promise<Object|null>}
 */
export async function getTender(ocid) {
  if (!isMTenderEnabled()) return null;

  try {
    const releasePackage = await fetchTenderDetail(ocid);
    return mapReleasePackage(releasePackage, ocid);
  } catch (err) {
    console.error("[Repository] getTender failed:", err.message);
    return null;
  }
}

// ─── Dashboard Stats ─────────────────────────────────────────────────────────

/**
 * Compute dashboard statistics from live MTender data.
 * @returns {Promise<Object>}
 */
export async function getDashboardStats() {
  if (!isMTenderEnabled()) return null;

  try {
    const { items } = await listTenders({ limit: 300 });

    const stats = {
      tenders: {
        total: items.length,
        active: items.filter(t => !["completed", "cancelled", "draft"].includes(t.status)).length,
        submission_open: items.filter(t => t.status === "submission_open").length,
        under_evaluation: items.filter(t => t.status === "under_evaluation").length,
        awarded: items.filter(t => t.status === "awarded").length,
        published: items.filter(t => t.status === "published").length,
        completed: items.filter(t => t.status === "completed").length,
        cancelled: items.filter(t => t.status === "cancelled").length,
        total_value: items.reduce((s, t) => s + (t.estimated_value || 0), 0),
        currency: items[0]?.currency || "MDL",
      },
      contracts: { total: 0, total_value: 0, currency: items[0]?.currency || "MDL" },
      offers: { total: 0, submitted: 0 },
      recentActivity: items.slice(0, 8).map(t => ({
        action: "TENDER_PUBLISHED",
        entity_type: "tender",
        entity_id: t.id,
        timestamp: t.created_at,
        user_email: t.org_name,
        user_role: "procuringEntity",
      })),
      source: "mtender",
    };

    return stats;
  } catch (err) {
    console.error("[Repository] getDashboardStats failed:", err.message);
    return null;
  }
}

// ─── Search ──────────────────────────────────────────────────────────────────

/**
 * Search tenders by text query.
 */
export async function searchTenders(query) {
  if (!isMTenderEnabled() || !query) return { results: [], total: 0 };

  const { items } = await listTenders({ search: query, limit: 200 });
  return {
    results: items.map(t => ({
      id: t.id,
      type: "tender",
      title: t.title,
      status: t.status,
      reference_number: t.reference_number,
      estimated_value: t.estimated_value,
      currency: t.currency,
      org_name: t.org_name,
      submission_deadline: t.submission_deadline,
    })),
    total: items.length,
  };
}

// ─── Health ──────────────────────────────────────────────────────────────────

/**
 * Check MTender API health and configuration.
 */
export async function getHealth() {
  const health = await healthCheck();
  return {
    ...health,
    dataSource: DATA_SOURCE,
    enabled: isMTenderEnabled(),
  };
}

export { isMTenderEnabled };
