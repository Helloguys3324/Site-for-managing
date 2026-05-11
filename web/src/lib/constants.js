// ─── Status labels & colors ───────────────────────────────────────────────────

export const TENDER_STATUSES = [
  "draft",
  "published",
  "submission_open",
  "submission_closed",
  "under_evaluation",
  "awarded",
  "completed",
  "cancelled",
];

export const OFFER_STATUSES = [
  "draft",
  "submitted",
  "under_review",
  "qualified",
  "awarded",
  "withdrawn",
  "disqualified",
  "rejected",
];

export const CONTRACT_STATUSES = [
  "draft",
  "signed",
  "active",
  "completed",
  "suspended",
  "terminated",
];

export const PLAN_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "active",
  "closed",
  "rejected",
];

export const MILESTONE_STATUSES = [
  "pending",
  "in_progress",
  "completed",
  "overdue",
];

// ─── OCDS / MTender Status Constants ──────────────────────────────────────────

export const MTENDER_STATUSES = [
  "planning", "planned", "active", "active.tendering", "active.enquiries",
  "active.auction", "active.qualification", "active.awarded", "active.negotiation",
  "active.preQualification", "active.standstill", "complete", "cancelled",
  "unsuccessful", "withdrawn",
];

export const MTENDER_STATUS_LABELS = {
  "planning": "Planning",
  "planned": "Planned",
  "active": "Active",
  "active.tendering": "Open for Bids",
  "active.enquiries": "Enquiry Period",
  "active.auction": "Auction Active",
  "active.qualification": "Under Evaluation",
  "active.awarded": "Awarded",
  "active.negotiation": "Under Negotiation",
  "active.preQualification": "Pre-Qualification",
  "active.standstill": "Standstill Period",
  "complete": "Completed",
  "cancelled": "Cancelled",
  "unsuccessful": "Unsuccessful",
  "withdrawn": "Withdrawn",
};

export const MTENDER_STATUS_TO_PROCURENET = {
  "planning": "draft",
  "planned": "published",
  "active": "submission_open",
  "active.tendering": "submission_open",
  "active.enquiries": "submission_open",
  "active.auction": "submission_open",
  "active.qualification": "under_evaluation",
  "active.awarded": "awarded",
  "active.negotiation": "under_evaluation",
  "active.preQualification": "submission_open",
  "active.standstill": "awarded",
  "complete": "completed",
  "cancelled": "cancelled",
  "unsuccessful": "cancelled",
  "withdrawn": "cancelled",
};

export const PROCUREMENT_PHASES = [
  "preparation", "tendering", "evaluation", "award", "closed",
];

/** @type {Record<string, string>} Tailwind class string per status */
export const STATUS_BADGE_CLASSES = {
  // Tender
  draft: "bg-slate-100 text-slate-600",
  published: "bg-blue-100 text-blue-700",
  submission_open: "bg-emerald-100 text-emerald-700",
  submission_closed: "bg-orange-100 text-orange-700",
  under_evaluation: "bg-purple-100 text-purple-700",
  awarded: "bg-teal-100 text-teal-700",
  completed: "bg-slate-200 text-slate-600",
  cancelled: "bg-red-100 text-red-600",
  // Offer
  submitted: "bg-blue-100 text-blue-700",
  under_review: "bg-yellow-100 text-yellow-700",
  qualified: "bg-emerald-100 text-emerald-700",
  withdrawn: "bg-slate-200 text-slate-500",
  disqualified: "bg-red-100 text-red-600",
  rejected: "bg-red-100 text-red-600",
  // Contract
  signed: "bg-blue-100 text-blue-700",
  active: "bg-emerald-100 text-emerald-700",
  suspended: "bg-orange-100 text-orange-700",
  terminated: "bg-red-100 text-red-600",
  // Plan
  pending_approval: "bg-yellow-100 text-yellow-700",
  approved: "bg-blue-100 text-blue-700",
  closed: "bg-slate-200 text-slate-500",
  // Milestone
  pending: "bg-slate-100 text-slate-600",
  in_progress: "bg-blue-100 text-blue-700",
  overdue: "bg-red-100 text-red-600",
};

// ─── RBAC ────────────────────────────────────────────────────────────────────

export const ROLES = [
  "admin",
  "procurement_officer",
  "evaluator",
  "bidder",
  "auditor",
  "contract_manager",
  "viewer",
];

export const ROLE_LABELS = {
  admin: "Administrator",
  procurement_officer: "Procurement Officer",
  evaluator: "Evaluator",
  bidder: "Bidder",
  auditor: "Auditor",
  contract_manager: "Contract Manager",
  viewer: "Viewer",
};

// Which roles can manage tenders / plans
export const MANAGER_ROLES = ["admin", "procurement_officer"];
export const EVALUATOR_ROLES = ["admin", "evaluator", "procurement_officer"];
export const CONTRACT_ROLES = [
  "admin",
  "procurement_officer",
  "contract_manager",
];
export const AUDITOR_ROLES = ["admin", "auditor"];

// ─── Pagination ───────────────────────────────────────────────────────────────

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

// ─── CPV Codes (top-level divisions — EU standard) ────────────────────────────

export const CPV_DIVISIONS = [
  { code: "03000000", label: "Agricultural, farming, fishing..." },
  { code: "09000000", label: "Petroleum products, fuel..." },
  { code: "14000000", label: "Mining, basic metals..." },
  { code: "15000000", label: "Food, beverages, tobacco..." },
  { code: "16000000", label: "Agricultural machinery" },
  { code: "18000000", label: "Clothing, footwear, bags..." },
  { code: "22000000", label: "Printed matter and related" },
  { code: "24000000", label: "Chemical products" },
  { code: "30000000", label: "Office and computing machinery" },
  { code: "31000000", label: "Electrical machinery, apparatus" },
  { code: "32000000", label: "Radio, TV, telecom equipment" },
  { code: "33000000", label: "Medical equipments, pharma" },
  { code: "34000000", label: "Transport equipment" },
  { code: "35000000", label: "Security, fire-fighting, police" },
  { code: "37000000", label: "Musical instruments, sport goods" },
  { code: "38000000", label: "Laboratory and precision equip" },
  { code: "39000000", label: "Furniture, domestic appliances" },
  { code: "41000000", label: "Collected and purified water" },
  { code: "42000000", label: "Industrial machinery" },
  { code: "43000000", label: "Machinery for mining, quarrying" },
  { code: "44000000", label: "Construction structures, materials" },
  { code: "45000000", label: "Construction work" },
  { code: "48000000", label: "Software package and information" },
  { code: "50000000", label: "Repair and maintenance services" },
  { code: "51000000", label: "Installation services" },
  { code: "55000000", label: "Hotel, restaurant, retail trade" },
  { code: "60000000", label: "Transport services (excl. waste)" },
  { code: "63000000", label: "Supporting transport services" },
  { code: "64000000", label: "Postal and telecommunication" },
  { code: "65000000", label: "Public utilities" },
  { code: "66000000", label: "Financial and insurance services" },
  { code: "70000000", label: "Real estate services" },
  { code: "71000000", label: "Architectural, engineering..." },
  { code: "72000000", label: "IT services" },
  { code: "73000000", label: "Research and development" },
  { code: "75000000", label: "Administration, defence, social" },
  { code: "76000000", label: "Services related to oil and gas" },
  { code: "77000000", label: "Agricultural, forestry, horticulture" },
  { code: "79000000", label: "Business services (law, marketing)" },
  { code: "80000000", label: "Education and training" },
  { code: "85000000", label: "Health and social work" },
  { code: "90000000", label: "Sewage, refuse, cleaning..." },
  { code: "92000000", label: "Recreation, culture, sport" },
  { code: "98000000", label: "Other community/personal services" },
];

// ─── Evaluation ───────────────────────────────────────────────────────────────

export const CRITERIA_TYPES = [
  { value: "quality", label: "Quality" },
  { value: "price", label: "Price" },
];

export const MIN_SUBMISSION_DAYS = 15; // EU Directive 2014/24/EU Art. 27
