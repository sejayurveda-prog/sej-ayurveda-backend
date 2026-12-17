/* =========================================================
   INPUT VALIDATION — SEJ Ayurveda backend
   Before this fix, public endpoints only checked "field is
   present". A wrong phone number, a negative amount or a
   rating of 99 all passed through to Razorpay / Google
   Sheets. These helpers reject bad input with a clear 400.
========================================================= */

/** Indian mobile: optional +91 / 91 / 0 prefix, then 10 digits starting 6-9. */
export function normalizeIndianPhone(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  let digits = String(value).replace(/[\s-]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return digits;
}

export function isValidIndianPhone(value) {
  return normalizeIndianPhone(value) !== null;
}

export function isNonEmptyString(value, maxLength = 200) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength
  );
}

export function isValidEmail(value) {
  if (value === undefined || value === null || value === "") return true; // optional
  return (
    typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
  );
}

/** Accepts numbers and numeric strings; rejects NaN / zero / negative. */
export function toPositiveNumber(value) {
  const num = typeof value === "string" ? Number(value.trim()) : Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

export function isValidRating(value) {
  const num = Number(value);
  return Number.isInteger(num) && num >= 1 && num <= 5;
}

export function isValidSlug(value) {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export const CONSULTATION_TYPES = ["audio", "video"];
export const PAYMENT_TYPES = ["PARTIAL", "FULL"];
export const ORDER_STATUSES = [
  "CREATED",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED"
];
export const CONSULTATION_STATUSES = [
  "CREATED",
  "PAID",
  "SCHEDULED",
  "COMPLETED",
  "CANCELLED"
];
export const REVIEW_DECISIONS = ["YES", "NO"];
