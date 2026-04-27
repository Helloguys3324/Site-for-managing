/**
 * lib/workflow.js — Finite State Machine engine.
 *
 * Enforces valid status transitions for all entities.
 * Used both client-side (UI button visibility) and server-side (API validation).
 * Transition graph from master plan §4.2.
 */

// ═══════════════════════════════════════════════════════════════════════════
// Transition graphs — if a transition isn't listed, it's FORBIDDEN.
// ═══════════════════════════════════════════════════════════════════════════

export const VALID_TRANSITIONS = {
  plan: {
    draft: ["pending_approval"],
    pending_approval: ["approved", "rejected"],
    rejected: ["draft"],
    approved: ["active"],
    active: ["closed"],
    closed: [],
  },
  tender: {
    draft: ["published", "cancelled"],
    published: ["submission_open", "cancelled"],
    submission_open: ["submission_closed", "cancelled"],
    submission_closed: ["under_evaluation", "cancelled"],
    under_evaluation: ["awarded", "cancelled"],
    awarded: ["completed", "cancelled"],
    completed: [],
    cancelled: [],
  },
  offer: {
    draft: ["submitted"],
    submitted: ["under_review", "withdrawn"],
    under_review: ["qualified", "disqualified"],
    qualified: ["awarded", "rejected"],
    awarded: [],
    withdrawn: [],
    disqualified: [],
    rejected: [],
  },
  contract: {
    draft: ["signed"],
    signed: ["active"],
    active: ["completed", "suspended"],
    suspended: ["active", "terminated"],
    completed: [],
    terminated: [],
  },
  milestone: {
    pending: ["in_progress"],
    in_progress: ["completed", "overdue"],
    overdue: ["completed", "in_progress"],
    completed: [],
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// Core functions
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Check whether a transition is valid.
 * @param {string} entityType — "tender", "offer", etc.
 * @param {string} currentStatus
 * @param {string} newStatus
 * @returns {boolean}
 */
export function isValidTransition(entityType, currentStatus, newStatus) {
  const graph = VALID_TRANSITIONS[entityType];
  if (!graph) return false;
  const allowed = graph[currentStatus];
  if (!allowed) return false;
  return allowed.includes(newStatus);
}

/**
 * Get list of valid next statuses for an entity.
 * @param {string} entityType
 * @param {string} currentStatus
 * @returns {string[]}
 */
export function getNextStatuses(entityType, currentStatus) {
  const graph = VALID_TRANSITIONS[entityType];
  if (!graph) return [];
  return graph[currentStatus] || [];
}

/**
 * Validate a transition and throw if invalid.
 * Used in API routes as a guard.
 * @param {string} entityType
 * @param {string} currentStatus
 * @param {string} newStatus
 * @throws {Error}
 */
export function validateTransition(entityType, currentStatus, newStatus) {
  if (!isValidTransition(entityType, currentStatus, newStatus)) {
    const allowed = getNextStatuses(entityType, currentStatus);
    throw new Error(
      `Invalid ${entityType} transition: "${currentStatus}" → "${newStatus}". ` +
      `Allowed: [${allowed.join(", ")}]`
    );
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Action-to-transition mapping (for PATCH { action: "publish" } style APIs)
// ═══════════════════════════════════════════════════════════════════════════

export const ACTION_MAP = {
  tender: {
    publish: "published",
    open_submission: "submission_open",
    close_submission: "submission_closed",
    start_evaluation: "under_evaluation",
    award: "awarded",
    complete: "completed",
    cancel: "cancelled",
  },
  plan: {
    submit: "pending_approval",
    approve: "approved",
    reject: "rejected",
    activate: "active",
    close: "closed",
    restart: "draft",
  },
  offer: {
    submit: "submitted",
    review: "under_review",
    qualify: "qualified",
    disqualify: "disqualified",
    award: "awarded",
    reject: "rejected",
    withdraw: "withdrawn",
  },
  contract: {
    sign: "signed",
    activate: "active",
    suspend: "suspended",
    resume: "active",
    complete: "completed",
    terminate: "terminated",
  },
};

/**
 * Resolve an action name to a target status and validate the transition.
 * @param {string} entityType
 * @param {string} currentStatus
 * @param {string} action — e.g. "publish", "approve"
 * @returns {string} newStatus
 * @throws {Error} if action unknown or transition invalid
 */
export function resolveAction(entityType, currentStatus, action) {
  const map = ACTION_MAP[entityType];
  if (!map) throw new Error(`Unknown entity type: ${entityType}`);
  const newStatus = map[action];
  if (!newStatus) throw new Error(`Unknown action "${action}" for ${entityType}`);
  validateTransition(entityType, currentStatus, newStatus);
  return newStatus;
}

// ═══════════════════════════════════════════════════════════════════════════
// Guard conditions (pre-transition checks)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Guard conditions that must pass before a transition is allowed.
 * Returns null if OK, or an error string if blocked.
 *
 * @param {string} entityType
 * @param {string} action
 * @param {object} entity — the full entity row
 * @param {object} [context] — extra data (lots count, criteria, etc.)
 * @returns {string|null}
 */
export function checkGuard(entityType, action, entity, context = {}) {
  if (entityType === "tender") {
    if (action === "publish") {
      if (!context.lotsCount || context.lotsCount < 1) {
        return "Cannot publish: tender must have at least 1 lot";
      }
      if (!context.criteriaCount || context.criteriaCount < 1) {
        return "Cannot publish: tender must have at least 1 evaluation criterion";
      }
      if (context.criteriaWeightSum !== undefined && Math.abs(context.criteriaWeightSum - 100) > 0.01) {
        return `Cannot publish: criteria weights must sum to 100% (currently ${context.criteriaWeightSum}%)`;
      }
      if (!entity.submission_deadline) {
        return "Cannot publish: submission deadline is required";
      }
      const deadline = new Date(entity.submission_deadline);
      const minDeadline = new Date();
      minDeadline.setDate(minDeadline.getDate() + 15);
      if (deadline < minDeadline) {
        return "Cannot publish: submission deadline must be at least 15 days from today (EU Directive 2014/24/EU)";
      }
    }
    if (action === "close_submission") {
      if (entity.submission_deadline && new Date(entity.submission_deadline) > new Date()) {
        return "Cannot close submission: deadline has not passed yet";
      }
    }
  }

  if (entityType === "offer") {
    if (action === "submit") {
      if (!entity.total_price || parseFloat(entity.total_price) <= 0) {
        return "Cannot submit: total price must be greater than 0";
      }
    }
  }

  return null; // All guards passed
}
