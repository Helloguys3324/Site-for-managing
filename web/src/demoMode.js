/**
 * demoMode.js — Comprehensive demo data for all API endpoints.
 *
 * Intercepts all /api/* requests on localhost with realistic mock data
 * so the full application is demonstrable without a backend.
 */

const NOW = Date.now();
const DAY = 86400000;
const HOUR = 3600000;

// ═══════════════════════════════════════════════════════════════════════════
// Mock Data
// ═══════════════════════════════════════════════════════════════════════════

const ORGANIZATIONS = [
  { id: "org-1", name: "Ministry of Digital Transformation", type: "public" },
  { id: "org-2", name: "TechVista Solutions GmbH", type: "private" },
  { id: "org-3", name: "European Health Authority", type: "public" },
  { id: "org-4", name: "Quantum Systems AG", type: "private" },
  { id: "org-5", name: "Baltic Construction Group", type: "private" },
];

const TENDER_TITLES = [
  "Provision of Cloud Infrastructure Services 2026–2028",
  "Medical Equipment Supply for Regional Hospitals",
  "IT Infrastructure Upgrade — Phase II",
  "Cybersecurity Audit and Penetration Testing",
  "Office Furniture Procurement — HQ Renovation",
  "Fleet Management Software Licensing",
  "Data Centre Cooling System Installation",
  "Professional Translation Services",
  "Geographic Information System (GIS) Development",
  "Waste Management and Recycling Services",
  "E-Learning Platform Development and Deployment",
  "Building Maintenance and Facility Management",
];

const PLAN_TITLES = [
  "Healthcare Digitalization 2026",
  "Smart City Infrastructure Program",
  "Green Energy Transition Plan",
  "Public Transport Modernization",
  "Education Technology Initiative",
  "Cybersecurity Enhancement Program",
];

const mockTenders = TENDER_TITLES.map((title, i) => ({
  id: i + 1,
  reference_number: `TEN-2026-${String(1000 + i).slice(1)}`,
  title,
  description: `Comprehensive procurement for ${title.toLowerCase()}. This tender covers all aspects of delivery, implementation, and support in accordance with EU Directive 2014/24/EU.`,
  status: ["draft", "published", "submission_open", "submission_open", "submission_closed", "under_evaluation", "under_evaluation", "awarded", "awarded", "completed", "completed", "cancelled"][i],
  estimated_value: [2500000, 4800000, 1200000, 350000, 780000, 120000, 1950000, 45000, 890000, 560000, 1100000, 650000][i],
  submission_deadline: new Date(NOW + DAY * (i * 3 + 2)).toISOString(),
  created_at: new Date(NOW - DAY * (30 - i * 2)).toISOString(),
  org_id: ORGANIZATIONS[i % ORGANIZATIONS.length].id,
  org_name: ORGANIZATIONS[i % ORGANIZATIONS.length].name,
  lots: [
    { id: i * 10 + 1, title: "Lot 1 — Core Delivery", description: "Primary scope of work", value: Math.floor([2500000, 4800000, 1200000, 350000, 780000, 120000, 1950000, 45000, 890000, 560000, 1100000, 650000][i] * 0.6) },
    { id: i * 10 + 2, title: "Lot 2 — Support & Maintenance", description: "Post-delivery support package", value: Math.floor([2500000, 4800000, 1200000, 350000, 780000, 120000, 1950000, 45000, 890000, 560000, 1100000, 650000][i] * 0.4) },
  ],
  criteria: [
    { id: i * 10 + 1, title: "Technical Quality", weight: 40, type: "quality", max_score: 100 },
    { id: i * 10 + 2, title: "Price Competitiveness", weight: 30, type: "price", max_score: 100 },
    { id: i * 10 + 3, title: "Delivery Timeline", weight: 20, type: "quality", max_score: 100 },
    { id: i * 10 + 4, title: "Team Experience", weight: 10, type: "quality", max_score: 100 },
  ],
}));

const mockPlans = PLAN_TITLES.map((title, i) => ({
  id: i + 1,
  title,
  year: 2026,
  status: ["draft", "pending_approval", "approved", "active", "active", "closed"][i],
  total_estimated_value: [12000000, 8500000, 6200000, 4100000, 3200000, 1800000][i],
  items_count: [8, 6, 5, 4, 7, 3][i],
  org_id: ORGANIZATIONS[i % ORGANIZATIONS.length].id,
  org_name: ORGANIZATIONS[i % ORGANIZATIONS.length].name,
  created_at: new Date(NOW - DAY * (60 - i * 5)).toISOString(),
}));

const mockOffers = Array.from({ length: 15 }, (_, i) => ({
  id: i + 1,
  reference_number: `OFF-2026-${String(800 + i).slice(1)}`,
  tender_id: (i % 8) + 1,
  tender_title: mockTenders[(i % 8)].title,
  tender_ref: mockTenders[(i % 8)].reference_number,
  status: ["draft", "submitted", "submitted", "under_review", "qualified", "qualified", "awarded", "withdrawn", "disqualified", "rejected", "submitted", "submitted", "qualified", "awarded", "draft"][i],
  total_price: [2100000, 4200000, 980000, 310000, 695000, 108000, 1780000, 42000, 845000, 520000, 1050000, 610000, 750000, 1900000, 280000][i],
  bidder_org_id: ORGANIZATIONS[(i + 1) % ORGANIZATIONS.length].id,
  bidder_org_name: ORGANIZATIONS[(i + 1) % ORGANIZATIONS.length].name,
  submitted_at: i % 3 === 0 ? null : new Date(NOW - DAY * i).toISOString(),
  created_at: new Date(NOW - DAY * (i + 2)).toISOString(),
}));

const mockContracts = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1,
  reference_number: `CON-2026-${String(500 + i).slice(1)}`,
  tender_id: [7, 8, 9, 10, 7, 8, 9, 10][i],
  tender_title: mockTenders[[7, 8, 9, 10, 7, 8, 9, 10][i] - 1]?.title || "Tender",
  status: ["draft", "signed", "active", "active", "active", "completed", "completed", "suspended"][i],
  value: [1780000, 845000, 520000, 1050000, 610000, 2100000, 4200000, 310000][i],
  supplier_name: ORGANIZATIONS[(i + 1) % ORGANIZATIONS.length].name,
  start_date: new Date(NOW - DAY * 90 + DAY * i * 10).toISOString(),
  end_date: new Date(NOW + DAY * 365 + DAY * i * 10).toISOString(),
  sign_date: i > 0 ? new Date(NOW - DAY * 95 + DAY * i * 10).toISOString() : null,
  milestones: [
    { id: i * 10 + 1, title: "Kickoff & Planning", status: "completed", due_date: new Date(NOW - DAY * 60).toISOString(), milestone_value: Math.floor([1780000, 845000, 520000, 1050000, 610000, 2100000, 4200000, 310000][i] * 0.1), completion_date: new Date(NOW - DAY * 58).toISOString() },
    { id: i * 10 + 2, title: "Phase 1 Delivery", status: i > 3 ? "completed" : "in_progress", due_date: new Date(NOW + DAY * 30).toISOString(), milestone_value: Math.floor([1780000, 845000, 520000, 1050000, 610000, 2100000, 4200000, 310000][i] * 0.3) },
    { id: i * 10 + 3, title: "Phase 2 Delivery", status: i > 4 ? "completed" : "pending", due_date: new Date(NOW + DAY * 90).toISOString(), milestone_value: Math.floor([1780000, 845000, 520000, 1050000, 610000, 2100000, 4200000, 310000][i] * 0.4) },
    { id: i * 10 + 4, title: "Final Acceptance", status: "pending", due_date: new Date(NOW + DAY * 150).toISOString(), milestone_value: Math.floor([1780000, 845000, 520000, 1050000, 610000, 2100000, 4200000, 310000][i] * 0.2) },
  ],
}));

const mockNotifications = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  title: [
    "Tender TEN-2026-001 published",
    "New offer received for Cloud Infrastructure",
    "Evaluation deadline approaching",
    "Contract CON-2026-003 activated",
    "Plan approved: Healthcare Digitalization",
    "Submission deadline in 24 hours",
    "Score submitted for Medical Equipment tender",
    "Contract milestone completed",
    "New tender matching your profile",
    "System maintenance scheduled",
  ][i],
  body: [
    "A new tender has been published and is now accepting submissions.",
    "TechVista Solutions has submitted an offer worth €2.1M.",
    "The evaluation deadline for IT Infrastructure Upgrade is in 3 days.",
    "The contract with Quantum Systems AG is now active.",
    "Your plan has been approved by the procurement committee.",
    "TEN-2026-003 submission window closes tomorrow at 17:00 CET.",
    "An evaluator has submitted scores for all criteria.",
    "Phase 1 Delivery milestone has been marked as completed.",
    "A new tender for cybersecurity services matches your category.",
    "Planned maintenance window: Saturday 02:00–06:00 CET.",
  ][i],
  is_read: i > 3,
  created_at: new Date(NOW - HOUR * (i * 4 + 1)).toISOString(),
}));

const mockAuditLogs = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  action: ["TENDER_CREATE", "TENDER_STATUS_CHANGE", "OFFER_CREATE", "OFFER_STATUS_CHANGE", "CONTRACT_CREATE", "CONTRACT_STATUS_CHANGE", "PLAN_CREATE", "PLAN_STATUS_CHANGE", "EVALUATION_SCORE", "PLAN_ITEM_ADD", "ONBOARDING_COMPLETE"][i % 11],
  user_email: ["admin@procurenet.eu", "officer@procurenet.eu", "supplier@techvista.com", "evaluator@health.eu", "auditor@state.gov"][i % 5],
  user_role: ["admin", "procurement_officer", "bidder", "evaluator", "auditor"][i % 5],
  entity_type: ["tender", "tender", "offer", "offer", "contract", "contract", "plan", "plan", "evaluation_score", "plan_item", "user"][i % 11],
  entity_id: `ID-${1000 + i}`,
  timestamp: new Date(NOW - i * HOUR * 2).toISOString(),
  old_values: i % 2 === 0 ? JSON.stringify({ status: "draft" }) : null,
  new_values: JSON.stringify({ status: ["published", "submission_open", "submitted", "under_review", "active", "completed", "approved", "active", "scored", "added", "onboarded"][i % 11] }),
}));

// ═══════════════════════════════════════════════════════════════════════════
// Computed Dashboard Stats
// ═══════════════════════════════════════════════════════════════════════════

const dashboardStats = {
  tenders: {
    total: mockTenders.length,
    active: mockTenders.filter(t => !["completed", "cancelled", "draft"].includes(t.status)).length,
    submission_open: mockTenders.filter(t => t.status === "submission_open").length,
    under_evaluation: mockTenders.filter(t => t.status === "under_evaluation").length,
    awarded: mockTenders.filter(t => t.status === "awarded").length,
    total_value: mockTenders.reduce((s, t) => s + t.estimated_value, 0),
  },
  contracts: {
    total: mockContracts.filter(c => c.status === "active").length,
    total_value: mockContracts.filter(c => c.status === "active").reduce((s, c) => s + c.value, 0),
  },
  offers: {
    total: mockOffers.length,
    submitted: mockOffers.filter(o => o.status === "submitted").length,
  },
  recentActivity: mockAuditLogs.slice(0, 8),
};

// ═══════════════════════════════════════════════════════════════════════════
// Reports Data
// ═══════════════════════════════════════════════════════════════════════════

const reportsData = {
  overview: {
    tenderStats: [
      { status: "draft", count: 1, total_value: 2500000 },
      { status: "published", count: 1, total_value: 4800000 },
      { status: "submission_open", count: 2, total_value: 1550000 },
      { status: "submission_closed", count: 1, total_value: 780000 },
      { status: "under_evaluation", count: 2, total_value: 2070000 },
      { status: "awarded", count: 2, total_value: 935000 },
      { status: "completed", count: 2, total_value: 1660000 },
      { status: "cancelled", count: 1, total_value: 650000 },
    ],
    offerStats: [
      { status: "draft", count: 2 },
      { status: "submitted", count: 4 },
      { status: "under_review", count: 1 },
      { status: "qualified", count: 3 },
      { status: "awarded", count: 2 },
      { status: "withdrawn", count: 1 },
      { status: "disqualified", count: 1 },
      { status: "rejected", count: 1 },
    ],
    contractStats: [
      { status: "draft", count: 1, total_value: 1780000 },
      { status: "signed", count: 1, total_value: 845000 },
      { status: "active", count: 3, total_value: 2180000 },
      { status: "completed", count: 2, total_value: 6300000 },
      { status: "suspended", count: 1, total_value: 310000 },
    ],
  },
  budget: {
    budgetData: PLAN_TITLES.map((title, i) => ({
      plan_title: title,
      year: 2026,
      contracts_count: [4, 3, 2, 2, 3, 1][i],
      planned_value: [12000000, 8500000, 6200000, 4100000, 3200000, 1800000][i],
      awarded_value: [8500000, 3200000, 1800000, 2900000, 1500000, 1800000][i],
    })),
  },
  timeline: {
    timelineData: Array.from({ length: 6 }, (_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      return {
        month: d.toISOString(),
        tenders_created: [8, 12, 6, 15, 10, 14][i],
        tenders_awarded: [3, 5, 4, 8, 6, 9][i],
      };
    }),
  },
  audit_summary: {
    auditSummary: [
      { email: "admin@procurenet.eu", role: "admin", actions_count: 1245, last_action: new Date(NOW - HOUR).toISOString() },
      { email: "officer@procurenet.eu", role: "procurement_officer", actions_count: 843, last_action: new Date(NOW - HOUR * 3).toISOString() },
      { email: "evaluator@health.eu", role: "evaluator", actions_count: 312, last_action: new Date(NOW - DAY).toISOString() },
      { email: "supplier@techvista.com", role: "bidder", actions_count: 189, last_action: new Date(NOW - DAY * 2).toISOString() },
      { email: "auditor@state.gov", role: "auditor", actions_count: 156, last_action: new Date(NOW - DAY * 3).toISOString() },
    ],
  },
};

const searchData = {
  results: [
    { id: 1, type: "tender", title: "Provision of Cloud Infrastructure Services 2026–2028", status: "submission_open", reference_number: "TEN-2026-000", estimated_value: 2500000, org_name: "Ministry of Digital Transformation", submission_deadline: new Date(NOW + DAY * 5).toISOString() },
    { id: 3, type: "tender", title: "IT Infrastructure Upgrade — Phase II", status: "submission_open", reference_number: "TEN-2026-002", estimated_value: 1200000, org_name: "European Health Authority", submission_deadline: new Date(NOW + DAY * 8).toISOString() },
    { id: 1, type: "plan", title: "Healthcare Digitalization 2026", status: "active", estimated_value: 12000000, org_name: "Ministry of Digital Transformation" },
    { id: 3, type: "contract", title: "Waste Management and Recycling Services", status: "active", estimated_value: 520000, org_name: "European Health Authority" },
  ],
  total: 4,
};

// ═══════════════════════════════════════════════════════════════════════════
// URL Router
// ═══════════════════════════════════════════════════════════════════════════

function respond(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function filterByStatus(items, url) {
  const u = new URL(url, "http://localhost");
  const status = u.searchParams.get("status");
  if (status) return items.filter(i => i.status === status);
  return items;
}

function filterBySearch(items, url, field = "title") {
  const u = new URL(url, "http://localhost");
  const search = u.searchParams.get("search") || u.searchParams.get("q");
  if (search) {
    const q = search.toLowerCase();
    return items.filter(i => i[field]?.toLowerCase().includes(q) || i.reference_number?.toLowerCase().includes(q));
  }
  return items;
}

function routeRequest(url, method) {
  // Auth endpoints
  if (url.includes("/api/auth/")) {
    return respond({
      user: { id: "demo-1", name: "ProcureNet Admin", email: "admin@procurenet.eu", role: "admin", org_id: "org-1", image: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin" },
      expires: new Date(NOW + DAY * 30).toISOString(),
    });
  }

  // Dashboard
  if (url.includes("/api/dashboard")) {
    return respond(dashboardStats);
  }

  // Tenders — detail
  const tenderDetailMatch = url.match(/\/api\/tenders\/(\d+)(?:$|\?)/);
  if (tenderDetailMatch && !url.includes("/lots") && !url.includes("/criteria") && !url.includes("/offers")) {
    const id = parseInt(tenderDetailMatch[1]);
    const tender = mockTenders.find(t => t.id === id);
    if (tender) return respond(tender);
    return respond({ error: "Tender not found" }, 404);
  }

  // Tenders — lots
  if (url.includes("/lots")) {
    const m = url.match(/\/api\/tenders\/(\d+)\/lots/);
    if (m) {
      const tender = mockTenders.find(t => t.id === parseInt(m[1]));
      return respond({ items: tender?.lots || [] });
    }
  }

  // Tenders — criteria
  if (url.includes("/criteria")) {
    const m = url.match(/\/api\/tenders\/(\d+)\/criteria/);
    if (m) {
      const tender = mockTenders.find(t => t.id === parseInt(m[1]));
      return respond({ items: tender?.criteria || [] });
    }
  }

  // Tenders — offers for a tender
  if (url.match(/\/api\/tenders\/\d+\/offers/)) {
    const m = url.match(/\/api\/tenders\/(\d+)\/offers/);
    const tenderId = parseInt(m[1]);
    const offers = mockOffers.filter(o => o.tender_id === tenderId);
    return respond({ items: offers, total: offers.length });
  }

  // Tenders — list
  if (url.includes("/api/tenders")) {
    let items = filterByStatus(mockTenders, url);
    items = filterBySearch(items, url);
    return respond({ items, total: items.length });
  }

  // Plans — detail
  const planDetailMatch = url.match(/\/api\/plans\/(\d+)(?:$|\?)/);
  if (planDetailMatch && !url.includes("/items")) {
    const id = parseInt(planDetailMatch[1]);
    const plan = mockPlans.find(p => p.id === id);
    if (plan) {
      return respond({
        ...plan,
        items: Array.from({ length: plan.items_count }, (_, i) => ({
          id: plan.id * 100 + i + 1,
          title: `Procurement Item ${i + 1}`,
          description: `Budget item for ${plan.title}`,
          estimated_value: Math.floor(plan.total_estimated_value / plan.items_count),
          cpv_code: `${30 + i}000000`,
        })),
      });
    }
    return respond({ error: "Plan not found" }, 404);
  }

  // Plans — list
  if (url.includes("/api/plans")) {
    let items = filterByStatus(mockPlans, url);
    items = filterBySearch(items, url);
    return respond({ items, total: items.length });
  }

  // Offers — detail
  const offerDetailMatch = url.match(/\/api\/offers\/(\d+)(?:$|\?)/);
  if (offerDetailMatch) {
    const id = parseInt(offerDetailMatch[1]);
    const offer = mockOffers.find(o => o.id === id);
    if (offer) {
      return respond({
        ...offer,
        items: [
          { id: 1, description: "Core service delivery", quantity: 1, unit_price: offer.total_price * 0.7 },
          { id: 2, description: "Support package", quantity: 1, unit_price: offer.total_price * 0.3 },
        ],
      });
    }
    return respond({ error: "Offer not found" }, 404);
  }

  // Offers — list
  if (url.includes("/api/offers")) {
    let items = filterByStatus(mockOffers, url);
    return respond({ items, total: items.length });
  }

  // Contracts — detail
  const contractDetailMatch = url.match(/\/api\/contracts\/(\d+)(?:$|\?)/);
  if (contractDetailMatch && !url.includes("/milestones")) {
    const id = parseInt(contractDetailMatch[1]);
    const contract = mockContracts.find(c => c.id === id);
    if (contract) return respond(contract);
    return respond({ error: "Contract not found" }, 404);
  }

  // Contracts — milestones
  if (url.includes("/milestones")) {
    if (method === "POST" || method === "PATCH") {
      return respond({ success: true });
    }
    const m = url.match(/\/api\/contracts\/(\d+)\/milestones/);
    if (m) {
      const contract = mockContracts.find(c => c.id === parseInt(m[1]));
      return respond({ items: contract?.milestones || [] });
    }
  }

  // Contracts — list
  if (url.includes("/api/contracts")) {
    let items = filterByStatus(mockContracts, url);
    return respond({ items, total: items.length });
  }

  // Notifications
  if (url.includes("/api/notifications")) {
    if (method === "PATCH") return respond({ success: true });
    return respond({
      items: mockNotifications,
      unread_count: mockNotifications.filter(n => !n.is_read).length,
      total: mockNotifications.length,
    });
  }

  // Audit
  if (url.includes("/api/audit")) {
    const u = new URL(url, "http://localhost");
    const entityType = u.searchParams.get("entity_type");
    let items = mockAuditLogs;
    if (entityType && entityType !== "all") {
      items = items.filter(l => l.entity_type === entityType);
    }
    return respond({ items, total: items.length });
  }

  // Reports
  if (url.includes("/api/reports")) {
    const u = new URL(url, "http://localhost");
    const type = u.searchParams.get("type") || "overview";
    return respond(reportsData[type] || reportsData.overview);
  }

  // Search
  if (url.includes("/api/search")) {
    const u = new URL(url, "http://localhost");
    const q = (u.searchParams.get("q") || "").toLowerCase();
    if (!q) return respond({ results: [], total: 0 });
    const filtered = searchData.results.filter(r =>
      r.title.toLowerCase().includes(q) ||
      r.reference_number?.toLowerCase().includes(q) ||
      r.org_name?.toLowerCase().includes(q)
    );
    return respond({ results: filtered.length ? filtered : searchData.results, total: filtered.length || searchData.total });
  }

  // Evaluation
  if (url.includes("/api/evaluation")) {
    if (method === "POST") return respond({ success: true });
    return respond({
      scores: [],
      ranking: mockOffers.slice(0, 4).map((o, i) => ({
        offer_id: o.id,
        bidder_name: o.bidder_org_name,
        total_score: [92.5, 87.3, 81.7, 75.2][i],
        price: o.total_price,
        rank: i + 1,
      })),
    });
  }

  // Onboarding
  if (url.includes("/api/onboarding")) {
    return respond({ success: true });
  }

  // Generic fallback for any POST/PATCH/DELETE
  if (method === "POST") return respond({ id: Math.floor(Math.random() * 10000), success: true });
  if (method === "PATCH") return respond({ success: true });
  if (method === "DELETE") return respond({ success: true });

  // Generic fallback for GET
  return respond({ items: [], total: 0 });
}

function getDataSource() {
  const source =
    globalThis?.process?.env?.DATA_SOURCE ||
    globalThis?.process?.env?.VITE_DATA_SOURCE ||
    "demo";
  return source;
}

function shouldBypassDemoFallback(url) {
  if (getDataSource() !== "mtender") return false;
  return url.includes("/api/tenders") || url.includes("/api/dashboard");
}

// ═══════════════════════════════════════════════════════════════════════════
// Initialization
// ═══════════════════════════════════════════════════════════════════════════
// Init — attaches fetch interceptor with backend fallback
// ═══════════════════════════════════════════════════════════════════════════

export function initDemoMode() {
  if (typeof window === "undefined") return;

  const originalFetch = window.fetch;

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input?.url || "";
    const method = init?.method?.toUpperCase() || "GET";

    // Only intercept /api/ routes
    if (url.includes("/api/")) {
      if (shouldBypassDemoFallback(url)) {
        return originalFetch(input, init);
      }

      try {
        // First, try the real backend
        const realResponse = await originalFetch(input, init);
        // If the server returned a real response (not a framework error page), use it
        const contentType = realResponse.headers.get("content-type") || "";
        if (realResponse.ok && contentType.includes("application/json")) {
          return realResponse;
        }
        // If server returned 401/403/404/422 (intentional API errors), also use it
        if (realResponse.status >= 400 && realResponse.status < 500 && contentType.includes("application/json")) {
          return realResponse;
        }
        // Otherwise (500, HTML error pages, etc.), fall through to mock
      } catch {
        // Network error, server down — fall through to mock
      }

      // Fallback to mock data
      console.log(`%c[Demo Fallback]%c ${method} ${url}`, "color: #f59e0b; font-weight: bold;", "color: #94a3b8;");
      await new Promise(r => setTimeout(r, 50 + Math.random() * 100));
      return routeRequest(url, method);
    }

    return originalFetch(input, init);
  };

  console.log(
    "%c🚀 PROCURENET%c Backend mode with demo fallback active",
    "color: #3b82f6; font-weight: bold; font-size: 14px;",
    "color: #64748b; font-size: 11px;"
  );
}
