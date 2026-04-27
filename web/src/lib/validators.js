/**
 * lib/validators.js — pure validation functions (no Zod dependency).
 * Each function returns null (valid) or a string (error message).
 */

import { MIN_SUBMISSION_DAYS } from "./constants";

// ─── Generic ──────────────────────────────────────────────────────────────────

export function required(value, fieldName = "Field") {
  if (!value || (typeof value === "string" && !value.trim())) {
    return `${fieldName} is required`;
  }
  return null;
}

export function minLength(value, min, fieldName = "Field") {
  if (!value || String(value).length < min) {
    return `${fieldName} must be at least ${min} characters`;
  }
  return null;
}

export function maxLength(value, max, fieldName = "Field") {
  if (value && String(value).length > max) {
    return `${fieldName} must be at most ${max} characters`;
  }
  return null;
}

// ─── Email ────────────────────────────────────────────────────────────────────

export function validateEmail(email) {
  if (!email) return "Email is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Invalid email address";
  return null;
}

// ─── Password ─────────────────────────────────────────────────────────────────

export function validatePassword(password) {
  if (!password) return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Z]/.test(password))
    return "Password must contain at least one uppercase letter";
  if (!/[0-9]/.test(password))
    return "Password must contain at least one number";
  return null;
}

// ─── CPV Code ─────────────────────────────────────────────────────────────────

/**
 * Validate a CPV (Common Procurement Vocabulary) code.
 * Format: 8 digits optionally followed by -[0-9] (check digit).
 * Example: "45000000" or "45000000-7"
 */
export function validateCpvCode(code) {
  if (!code) return "CPV code is required";
  if (!/^\d{8}(-\d)?$/.test(code.trim())) {
    return "CPV code must be 8 digits (e.g. 45000000) or 8 digits + check digit (45000000-7)";
  }
  return null;
}

// ─── Fiscal ID ────────────────────────────────────────────────────────────────

/**
 * Validate a fiscal/VAT registration number (generic EU format check).
 * At least 5 chars, alphanumeric.
 */
export function validateFiscalId(id) {
  if (!id) return "Fiscal ID is required";
  if (id.trim().length < 5) return "Fiscal ID must be at least 5 characters";
  if (!/^[A-Z0-9\-]+$/i.test(id.trim())) {
    return "Fiscal ID may only contain letters, digits and dashes";
  }
  return null;
}

// ─── Tender ───────────────────────────────────────────────────────────────────

export function validateTenderInfo({
  title,
  estimated_value,
  submission_deadline,
}) {
  const errors = {};
  if (!title?.trim()) errors.title = "Title is required";
  if (title?.trim().length > 500)
    errors.title = "Title too long (max 500 chars)";
  if (!estimated_value || parseFloat(estimated_value) <= 0) {
    errors.estimated_value = "Estimated value must be greater than 0";
  }
  if (!submission_deadline) {
    errors.submission_deadline = "Submission deadline is required";
  } else {
    const deadline = new Date(submission_deadline);
    const minDate = new Date();
    minDate.setDate(minDate.getDate() + MIN_SUBMISSION_DAYS);
    if (deadline < minDate) {
      errors.submission_deadline = `Deadline must be at least ${MIN_SUBMISSION_DAYS} days from today (EU Directive 2014/24/EU Art. 27)`;
    }
  }
  return Object.keys(errors).length ? errors : null;
}

/**
 * Validate criteria weight sum.
 */
export function validateCriteriaWeights(criteria) {
  const total = criteria.reduce((s, c) => s + parseFloat(c.weight || 0), 0);
  if (Math.abs(total - 100) > 0.01) {
    return `Criteria weights must sum to 100% (currently ${total.toFixed(1)}%)`;
  }
  return null;
}

// ─── Offer ────────────────────────────────────────────────────────────────────

export function validateOfferSubmission(offer, tender) {
  if (!offer.total_price || parseFloat(offer.total_price) <= 0) {
    return "Total price must be greater than 0";
  }
  if (
    tender?.submission_deadline &&
    new Date(tender.submission_deadline) < new Date()
  ) {
    return "The submission deadline has passed";
  }
  if (!["published", "submission_open"].includes(tender?.status)) {
    return "This tender is not currently accepting submissions";
  }
  return null;
}

// ─── Monetary ────────────────────────────────────────────────────────────────

export function validatePositiveAmount(value, fieldName = "Amount") {
  if (!value && value !== 0) return `${fieldName} is required`;
  if (parseFloat(value) <= 0) return `${fieldName} must be greater than 0`;
  if (!/^\d+(\.\d{0,2})?$/.test(String(value))) {
    return `${fieldName} must be a valid decimal with up to 2 decimal places`;
  }
  return null;
}

// ─── Combinator ───────────────────────────────────────────────────────────────

/**
 * Run multiple validators and collect errors.
 * @param {Record<string, () => string|null>} fieldValidators
 * @returns {Record<string, string>|null} errors object or null if valid
 */
export function runValidators(fieldValidators) {
  const errors = {};
  for (const [field, fn] of Object.entries(fieldValidators)) {
    const err = fn();
    if (err) errors[field] = err;
  }
  return Object.keys(errors).length ? errors : null;
}
