/**
 * ocds-mapper.js — Transforms raw MTender OCDS releases into
 * ProcureNet's data model that the UI already expects.
 */

import { translateStatus, getProcurementMethodLabel, getCategoryLabel } from "./status-translator.js";

// ─── Main Mapper: OCDS Release Package → ProcureNet Tender List ─────────────

/**
 * Map a full OCDS release package (from /tenders/{ocid}) to an array
 * of ProcureNet-compatible tender objects.
 *
 * MTender returns multiple compiledReleases per package (parent + sub-processes).
 * We extract the most relevant one (usually the EV or main tender).
 */
export function mapReleasePackage(releasePackage, ocid) {
  if (!releasePackage) return null;

  // MTender returns an array of compiled releases
  const releases = Array.isArray(releasePackage)
    ? releasePackage
    : releasePackage.records ||
      releasePackage.releases ||
      releasePackage.data ||
      [releasePackage];

  // Find the primary release — prefer the one with tender data and matching ocid
  let primary = null;
  let evaluation = null;

  for (const rel of releases) {
    const cr = rel.compiledRelease || rel;
    if (!cr?.tender) continue;

    // The parent OCID is the base tender
    if (cr.ocid === ocid) {
      primary = cr;
    }
    // EV (evaluation) releases often have the richest data (lots, items, periods)
    if (cr.ocid?.includes("-EV-") || cr.ocid?.includes("-NP-")) {
      evaluation = cr;
    }
  }

  // Prefer evaluation release (has lots, periods, items), fallback to primary
  const best = evaluation || primary;
  if (!best) {
    // Try first release with tender data
    for (const rel of releases) {
      const cr = rel.compiledRelease || rel;
      if (cr?.tender) {
        return mapCompiledRelease(cr);
      }
    }
    return null;
  }

  return mapCompiledRelease(best, primary);
}

/**
 * Map a single OCDS compiledRelease into a ProcureNet tender object.
 */
export function mapCompiledRelease(compiledRelease, parentRelease = null) {
  const cr = compiledRelease;
  const t = cr.tender || {};
  const parent = parentRelease?.tender || {};

  // Extract buyer/procuring entity from parties
  const buyer = extractPartyByRole(cr.parties, "buyer");
  const procuringEntity = extractPartyByRole(cr.parties, "procuringEntity") || buyer;

  // Use parent's value if evaluation release doesn't have it
  const value = t.value || parent.value || {};
  const title = pickPreferredText(t.title, parent.title, "Untitled Tender");
  const description = pickPreferredText(t.description, parent.description, "");

  // Status translation
  const statusInfo = translateStatus(t.status, t.statusDetails);

  // Calculate duration from tenderPeriod
  const tenderPeriod = t.tenderPeriod || {};
  const durationDays = calculateDurationDays(tenderPeriod.startDate, tenderPeriod.endDate);

  // Extract lots
  const lots = (t.lots || []).map((lot, i) => mapLot(lot, i));

  // Extract items with CPV classifications
  const items = (t.items || []).map(mapItem);

  // Extract awards
  const awards = (cr.awards || []).map(mapAward);

  // Extract documents
  const documents = (t.documents || []).map(mapDocument);

  // Classification (CPV)
  const classification = t.classification || parent.classification || {};

  return {
    // Core identification
    id: cr.ocid || cr.id,
    reference_number: cr.ocid || "",
    ocid: cr.ocid,

    // Content
    title,
    description,

    // Status (translated)
    status: statusInfo.procurenetStatus,
    status_label: statusInfo.label,
    status_icon: statusInfo.icon,
    status_phase: statusInfo.phase,
    ocds_status: t.status || "",
    ocds_status_details: t.statusDetails || "",

    // Value
    estimated_value: safeNumber(value.amount),
    currency: value.currency || "MDL",

    // Dates
    submission_deadline: tenderPeriod.endDate || null,
    created_at: cr.date || null,
    tender_period_start: tenderPeriod.startDate || null,
    tender_period_end: tenderPeriod.endDate || null,
    duration_days: durationDays,
    enquiry_period_start: t.enquiryPeriod?.startDate || null,
    enquiry_period_end: t.enquiryPeriod?.endDate || null,
    contract_period_start: t.contractPeriod?.startDate || parent.contractPeriod?.startDate || null,
    contract_period_end: t.contractPeriod?.endDate || parent.contractPeriod?.endDate || null,

    // Organization
    org_id: procuringEntity?.id || buyer?.id || "",
    org_name: procuringEntity?.name || buyer?.name || "Unknown Entity",
    buyer_contact: buyer?.contactPoint || null,
    buyer_address: buyer?.address || null,

    // Procurement details
    procurement_method: t.procurementMethod || parent.procurementMethod || "",
    procurement_method_label: getProcurementMethodLabel(
      t.procurementMethod || parent.procurementMethod,
      t.procurementMethodDetails || parent.procurementMethodDetails
    ),
    procurement_method_details: t.procurementMethodDetails || parent.procurementMethodDetails || "",
    main_category: t.mainProcurementCategory || parent.mainProcurementCategory || "",
    category_label: getCategoryLabel(t.mainProcurementCategory || parent.mainProcurementCategory),

    // Classification
    cpv_code: classification.id || "",
    cpv_description: classification.description || "",
    cpv_scheme: classification.scheme || "CPV",

    // Nested data
    lots,
    items,
    awards,
    documents,

    // Award criteria
    award_criteria: t.awardCriteria || "",
    award_criteria_details: t.awardCriteriaDetails || "",

    // Submission
    submission_method: t.submissionMethod || [],
    has_enquiries: t.hasEnquiries || false,

    // Meta
    language: cr.language || "ro",
    legal_basis: t.legalBasis || parent.legalBasis || "",
    is_framework: t.framework?.isAFramework || false,
    is_joint_procurement: t.jointProcurement?.isJointProcurement || false,

    // Source tracking
    _source: "mtender",
    _fetchedAt: new Date().toISOString(),
  };
}

// ─── Sub-Entity Mappers ──────────────────────────────────────────────────────

function mapLot(lot, index) {
  const statusInfo = translateStatus(lot.status, lot.statusDetails);
  return {
    id: lot.id || `lot-${index + 1}`,
    title: lot.title || `Lot ${index + 1}`,
    description: lot.description || "",
    value: safeNumber(lot.value?.amount),
    currency: lot.value?.currency || "MDL",
    status: statusInfo.procurenetStatus,
    status_label: statusInfo.label,
    contract_period_start: lot.contractPeriod?.startDate || null,
    contract_period_end: lot.contractPeriod?.endDate || null,
    place_of_performance: lot.placeOfPerformance?.description || "",
  };
}

function mapItem(item) {
  return {
    id: item.id,
    description: item.description || "",
    cpv_code: item.classification?.id || "",
    cpv_description: item.classification?.description || "",
    quantity: safeNumber(item.quantity),
    unit: item.unit?.name || "",
    related_lot: item.relatedLot || null,
  };
}

function mapAward(award) {
  const statusInfo = translateStatus(award.status, award.statusDetails);
  return {
    id: award.id,
    title: award.title || "",
    description: award.description || "",
    status: statusInfo.procurenetStatus,
    status_label: statusInfo.label,
    date: award.date || null,
    value: safeNumber(award.value?.amount),
    currency: award.value?.currency || "MDL",
    related_lots: award.relatedLots || [],
    suppliers: (award.suppliers || []).map(s => ({
      id: s.id,
      name: s.name,
    })),
  };
}

function mapDocument(doc) {
  return {
    id: doc.id,
    type: doc.documentType || "",
    title: doc.title || "",
    description: doc.description || "",
    url: doc.url || "",
    date_published: doc.datePublished || null,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function extractPartyByRole(parties, role) {
  if (!Array.isArray(parties)) return null;
  return parties.find(p => Array.isArray(p.roles) && p.roles.includes(role)) || null;
}

function safeNumber(val) {
  if (val === null || val === undefined) return 0;
  const n = Number(val);
  return isNaN(n) ? 0 : n;
}

const GENERIC_MTENDER_LABELS = new Set(["evaluation", "planning notice"]);

function pickPreferredText(current, parent, fallback = "") {
  const currentText = String(current || "").trim();
  const parentText = String(parent || "").trim();

  if (!currentText) return parentText || fallback;
  if (GENERIC_MTENDER_LABELS.has(currentText.toLowerCase()) && parentText) {
    return parentText;
  }
  return currentText;
}

function calculateDurationDays(start, end) {
  if (!start || !end) return null;
  const ms = new Date(end) - new Date(start);
  return Math.max(0, Math.round(ms / (1000 * 60 * 60 * 24)));
}

// ─── List Mapper (for search results / list views) ───────────────────────────

/**
 * Map a minimal tender listing item (from paginated list) to a summary object.
 * Used when we only have OCID + date (before fetching full details).
 */
export function mapListItem(item) {
  return {
    id: item.ocid,
    ocid: item.ocid,
    reference_number: item.ocid,
    date: item.date,
    _needsDetail: true, // Flag: needs fetchTenderDetail for full data
  };
}

/**
 * Batch-map an array of list items.
 */
export function mapListItems(items) {
  return (items || []).map(mapListItem);
}
