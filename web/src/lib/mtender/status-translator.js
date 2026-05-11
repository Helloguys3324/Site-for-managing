/**
 * status-translator.js — Maps OCDS statuses from MTender
 * into human-readable labels and ProcureNet-compatible status codes.
 */

export const STATUS_MAP = {
  planning:                  { label: "Planning",            procurenetStatus: "draft",            phase: "preparation", icon: "📋" },
  planned:                   { label: "Planned",             procurenetStatus: "published",        phase: "preparation", icon: "📑" },
  active:                    { label: "Active",              procurenetStatus: "submission_open",   phase: "active",      icon: "🟢" },
  "active.tendering":        { label: "Open for Bids",       procurenetStatus: "submission_open",   phase: "tendering",   icon: "📬" },
  "active.enquiries":        { label: "Enquiry Period",      procurenetStatus: "submission_open",   phase: "tendering",   icon: "❓" },
  "active.auction":          { label: "Auction Active",      procurenetStatus: "submission_open",   phase: "tendering",   icon: "🔨" },
  "active.qualification":    { label: "Under Evaluation",    procurenetStatus: "under_evaluation",  phase: "evaluation",  icon: "🔍" },
  "active.awarded":          { label: "Awarded",             procurenetStatus: "awarded",           phase: "award",       icon: "🏆" },
  "active.negotiation":      { label: "Under Negotiation",   procurenetStatus: "under_evaluation",  phase: "evaluation",  icon: "🤝" },
  "active.preQualification": { label: "Pre-Qualification",   procurenetStatus: "submission_open",   phase: "tendering",   icon: "📋" },
  "active.preSelected":      { label: "Pre-Selected",        procurenetStatus: "under_evaluation",  phase: "evaluation",  icon: "✅" },
  "active.standstill":       { label: "Standstill Period",   procurenetStatus: "awarded",           phase: "award",       icon: "⏸️" },
  complete:                  { label: "Completed",           procurenetStatus: "completed",         phase: "closed",      icon: "✅" },
  cancelled:                 { label: "Cancelled",           procurenetStatus: "cancelled",         phase: "closed",      icon: "❌" },
  unsuccessful:              { label: "Unsuccessful",        procurenetStatus: "cancelled",         phase: "closed",      icon: "⚠️" },
  withdrawn:                 { label: "Withdrawn",           procurenetStatus: "cancelled",         phase: "closed",      icon: "↩️" },
};

export const STATUS_DETAILS_MAP = {
  empty: "", negotiation: " (Negotiation)", awarding: " (Awarding)",
  signed: " (Signed)", evaluation: " (Evaluation)", clarification: " (Clarification)",
  verification: " (Verification)", lotCancelled: " (Lot Cancelled)",
};

function humanizeStatus(s) {
  return s.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[._-]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function guessStatus(raw) {
  if (raw.includes("cancel") || raw.includes("unsuccessful")) return "cancelled";
  if (raw.includes("complete") || raw.includes("closed")) return "completed";
  if (raw.includes("award")) return "awarded";
  if (raw.includes("eval") || raw.includes("qualif")) return "under_evaluation";
  if (raw.includes("tender") || raw.includes("active")) return "submission_open";
  return "draft";
}

export function translateStatus(status, statusDetails = null) {
  if (!status) return { label: "Unknown", procurenetStatus: "draft", phase: "unknown", icon: "❔", raw: "" };
  const raw = status.toLowerCase().trim();
  const compoundKey = statusDetails ? `${raw}.${statusDetails}` : null;
  let mapping = compoundKey ? STATUS_MAP[compoundKey] : null;
  if (!mapping) mapping = STATUS_MAP[raw];
  if (!mapping) return { label: humanizeStatus(raw), procurenetStatus: guessStatus(raw), phase: "unknown", icon: "❔", raw };
  const suffix = statusDetails ? (STATUS_DETAILS_MAP[statusDetails] || "") : "";
  return { ...mapping, label: mapping.label + suffix, raw };
}

export function toProcurenetStatus(s, d) { return translateStatus(s, d).procurenetStatus; }
export function getStatusLabel(s, d) { return translateStatus(s, d).label; }
export function getPhase(s, d) { return translateStatus(s, d).phase; }

export const OCDS_STATUS_BADGE_CLASSES = {
  draft: "bg-slate-100 text-slate-600", published: "bg-blue-100 text-blue-700",
  submission_open: "bg-emerald-100 text-emerald-700", submission_closed: "bg-orange-100 text-orange-700",
  under_evaluation: "bg-purple-100 text-purple-700", awarded: "bg-teal-100 text-teal-700",
  completed: "bg-slate-200 text-slate-600", cancelled: "bg-red-100 text-red-600",
};

export function getStatusBadgeClass(s, d) {
  return OCDS_STATUS_BADGE_CLASSES[translateStatus(s, d).procurenetStatus] || "bg-slate-100 text-slate-600";
}

export const PROCUREMENT_METHOD_LABELS = {
  open: "Open Tender", selective: "Selective Tender", limited: "Limited Tender", direct: "Direct Award",
};
export const PROCUREMENT_DETAIL_LABELS = {
  microValue: "Micro Value", smallValue: "Small Value", belowThreshold: "Below Threshold",
  aboveThreshold: "Above Threshold", negotiation: "Competitive Negotiation",
  priceQuotation: "Price Quotation", eMiniCompetition: "E-Mini Competition",
};
export function getProcurementMethodLabel(method, details) {
  const base = PROCUREMENT_METHOD_LABELS[method] || humanizeStatus(method || "Unknown");
  const detail = details ? PROCUREMENT_DETAIL_LABELS[details] : null;
  return detail ? `${base} — ${detail}` : base;
}

export const CATEGORY_LABELS = {
  works: "Construction / Works", goods: "Goods / Supplies",
  services: "Services", consultingServices: "Consulting Services",
};
export function getCategoryLabel(cat) {
  return CATEGORY_LABELS[cat] || humanizeStatus(cat || "Other");
}
