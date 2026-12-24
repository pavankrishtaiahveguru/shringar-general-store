// Presentation helpers for Return & Exchange. Status transitions are decided by
// the backend; this file only maps values to customer/admin-facing labels.

export const REASON_LABELS = {
  DAMAGED: "Item arrived damaged",
  DEFECTIVE: "Item is defective",
  WRONG_ITEM: "Wrong item received",
  NOT_AS_DESCRIBED: "Not as described",
  SIZE_OR_FIT: "Size or fit issue",
  CHANGED_MIND: "Changed my mind",
  OTHER: "Other",
  UNSPECIFIED: "Not specified (quick request)",
};

export const STATUS_LABELS = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  RETURN_PICKUP_PENDING: "Return pickup arranged",
  RETURN_PICKUP_FAILED: "Return pickup failed",
  RETURN_IN_TRANSIT: "Return in transit",
  RETURN_RECEIVED: "Return received",
  INSPECTION_PENDING: "Inspection pending",
  INSPECTION_APPROVED: "Inspection approved",
  INSPECTION_REJECTED: "Inspection rejected",
  REFUND_PENDING: "Refund pending",
  REFUND_PROCESSING: "Refund processing",
  REFUNDED: "Refunded",
  EXCHANGE_REPLACEMENT_PENDING: "Replacement pending",
  REPLACEMENT_PROCESSING: "Replacement processing",
  REPLACEMENT_SHIPPED: "Replacement shipped",
  REPLACEMENT_DISPATCH_FAILED: "Replacement dispatch failed",
  EXCHANGE_COMPLETED: "Exchange completed",
  CLOSED: "Closed",
};

export function statusLabel(status) {
  return STATUS_LABELS[status] || "In progress";
}

export function statusTone(status) {
  if (["REJECTED", "INSPECTION_REJECTED", "RETURN_PICKUP_FAILED", "REPLACEMENT_DISPATCH_FAILED"].includes(status)) return "danger";
  if (["REFUNDED", "EXCHANGE_COMPLETED", "CLOSED"].includes(status)) return "success";
  if (status === "REQUESTED") return "pending";
  return "active";
}

export const TONE_CLASSES = {
  danger: "border-[#E6C7C2] bg-[#FBF0EE] text-[#9A5147]",
  success: "border-[#C6D9C6] bg-[#EFF6EE] text-[#456B43]",
  pending: "border-[#E6D5A9] bg-[#FBF5E6] text-[#8B681B]",
  active: "border-[#D9CBB8] bg-[#F5EBDD] text-[#6B5A4E]",
};

export function formatMoney(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(number);
}

// Instants are stored in UTC by the server and always shown in Indian time.
const IST = "Asia/Kolkata";

export function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: IST,
  }).format(date)} IST`;
}

export function formatSubmittedDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: IST }).format(date);
}

export function formatSubmittedTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: IST }).format(date)} IST`;
}

// "2 days 3 hours", "5 hours 10 minutes", "12 minutes". Whole seconds in.
export function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const unit = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  if (days) return hours ? `${unit(days, "day")} ${unit(hours, "hour")}` : unit(days, "day");
  if (hours) return minutes ? `${unit(hours, "hour")} ${unit(minutes, "minute")}` : unit(hours, "hour");
  return unit(Math.max(minutes, total > 0 ? 1 : 0), "minute");
}

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export const COURIER_LABELS = {
  DELHIVERY: "Delhivery",
  DTDC: "DTDC",
  RAPIDO: "Rapido (local)",
  CUSTOMER_SELF: "Customer ships it",
  OTHER: "Other",
};

export const REQUEST_TYPES = [
  { value: "RETURN", label: "Return" },
  { value: "EXCHANGE", label: "Exchange" },
];

// Client-side validation only; the backend re-verifies everything.
export function validateRequestForm({ orderNumber, contact, type }) {
  const errors = {};
  if (!/^(SGS-?)?\d{4,12}$/i.test((orderNumber || "").trim().replace(/\s+/g, ""))) {
    errors.orderNumber = "Enter a valid order number, e.g. SGS-100001.";
  }
  const value = (contact || "").trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const digits = value.replace(/\D/g, "");
  if (!isEmail && !(digits.length >= 10 && !value.includes("@"))) {
    errors.contact = "Enter the phone number or email used for the order.";
  }
  if (!REQUEST_TYPES.some((option) => option.value === type)) {
    errors.type = "Select Return or Exchange.";
  }
  return errors;
}

/* --------------------------- categories and states --------------------------- */

export const CATEGORY_LABELS = {
  WRONG_DAMAGED: "Wrong / damaged item",
  CUSTOMER_RETURN: "Customer return",
  EXCHANGE: "Exchange",
};

export const ISSUE_TYPES = [
  { value: "WRONG_ITEM", label: "Wrong product" },
  { value: "DAMAGED_ITEM", label: "Damaged product" },
  { value: "DEFECTIVE_ITEM", label: "Defective product" },
];
export const ISSUE_LABELS = Object.fromEntries(ISSUE_TYPES.map((issue) => [issue.value, issue.label]));

export const RETURN_REASONS = [
  { value: "NOT_AS_DESCRIBED", label: "Not as described" },
  { value: "SIZE_OR_FIT", label: "Size or fit issue" },
  { value: "CHANGED_MIND", label: "Changed my mind" },
  { value: "OTHER", label: "Other" },
];
export const EXCHANGE_REASONS = [
  { value: "SIZE_OR_FIT", label: "Size or fit issue" },
  { value: "NOT_AS_DESCRIBED", label: "Not as described" },
  { value: "CHANGED_MIND", label: "Prefer a different unit of the same product" },
  { value: "OTHER", label: "Other" },
];

export const APPROVAL_LABELS = {
  PENDING_APPROVAL: "Pending approval",
  OVERDUE: "Overdue",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export function approvalTone(state) {
  if (state === "REJECTED") return "danger";
  if (state === "APPROVED") return "success";
  return "pending"; // PENDING_APPROVAL and OVERDUE both mean "still waiting"
}

export const REFUND_STAGE_LABELS = {
  APPROVED: "Refund approved",
  PROCESSING: "Refund processing",
  COMPLETED: "Refund completed",
  FAILED: "Refund failed",
};

export function refundStageTone(stage) {
  if (stage === "COMPLETED") return "success";
  if (stage === "FAILED") return "danger";
  return "active";
}

// Ordered steps for the customer's exchange progress view.
export const EXCHANGE_STEPS = [
  ["REQUESTED", "Request submitted"],
  ["APPROVED", "Approved"],
  ["RETURN_RECEIVED", "Original item received"],
  ["EXCHANGE_REPLACEMENT_PENDING", "Replacement being arranged"],
  ["REPLACEMENT_SHIPPED", "Replacement shipped"],
  ["EXCHANGE_COMPLETED", "Exchange completed"],
];
const EXCHANGE_RANK = {
  REQUESTED: 0, APPROVED: 1, RETURN_PICKUP_PENDING: 1, RETURN_PICKUP_FAILED: 1, RETURN_IN_TRANSIT: 1,
  RETURN_RECEIVED: 2, INSPECTION_PENDING: 2, INSPECTION_APPROVED: 2,
  EXCHANGE_REPLACEMENT_PENDING: 3, REPLACEMENT_PROCESSING: 3, REPLACEMENT_DISPATCH_FAILED: 3,
  REPLACEMENT_SHIPPED: 4, EXCHANGE_COMPLETED: 5, CLOSED: 5,
};
export function exchangeProgress(status) {
  if (status === "REJECTED") return null;
  const reached = EXCHANGE_RANK[status] ?? 0;
  return EXCHANGE_STEPS.map(([key, label], index) => ({ key, label, done: index <= reached }));
}

// Remaining customer submission time for a wrong/damaged claim, from the
// server-supplied seconds (never from the browser clock).
export function claimWindowText(claim) {
  if (!claim) return "";
  if (claim.reason === "NO_DELIVERY_TIMESTAMP") return "We could not verify this order's delivery time. Please contact support.";
  if (!claim.open) return "The 48-hour window to report a wrong or damaged item has ended for this order.";
  return `You can report an issue for ${formatDuration(claim.remaining_seconds)} more.`;
}

// Client-side validation only; the backend re-verifies everything.
export function validateLookup({ orderNumber, contact }) {
  const errors = {};
  if (!/^(SGS-?)?\d{4,12}$/i.test((orderNumber || "").trim().replace(/\s+/g, ""))) {
    errors.orderNumber = "Enter a valid order number, e.g. SGS-100001.";
  }
  const value = (contact || "").trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  const digits = value.replace(/\D/g, "");
  if (!isEmail && !(digits.length >= 10 && !value.includes("@"))) {
    errors.contact = "Enter the phone number or email used for the order.";
  }
  return errors;
}

export function validateClaimForm({ itemId, issueType, description, quantity, maxQuantity }) {
  const errors = {};
  if (quantity !== undefined) validateQuantity(errors, quantity, maxQuantity);
  if (!itemId) errors.itemId = "Select the affected product.";
  if (!ISSUE_TYPES.some((issue) => issue.value === issueType)) errors.issueType = "Select the type of issue.";
  if ((description || "").trim().length < 10) errors.description = "Describe the issue in at least 10 characters.";
  return errors;
}

function validateQuantity(errors, quantity, max) {
  const n = Number(quantity);
  if (!Number.isInteger(n) || n < 1) errors.quantity = "Enter a quantity of at least 1.";
  else if (max && n > max) errors.quantity = `Only ${max} can be requested for this product.`;
}

// "Other" needs an explanation so our team knows what happened; other reasons may add detail.
function validateOtherReason(errors, reason, description) {
  if (reason === "OTHER" && (description || "").trim().length < 10) {
    errors.description = "Please explain in at least 10 characters when the reason is “Other”.";
  }
}

export function validateReturnForm({ itemId, reason, description, quantity, maxQuantity }) {
  const errors = {};
  if (!itemId) errors.itemId = "Select the product to return.";
  if (!RETURN_REASONS.some((option) => option.value === reason)) errors.reason = "Select a return reason.";
  validateOtherReason(errors, reason, description);
  if (quantity !== undefined) validateQuantity(errors, quantity, maxQuantity);
  return errors;
}

export function validateExchangeForm({ itemId, reason, description, quantity, maxQuantity }) {
  const errors = {};
  if (!itemId) errors.itemId = "Select the product to exchange.";
  if (!EXCHANGE_REASONS.some((option) => option.value === reason)) errors.reason = "Select an exchange reason.";
  validateOtherReason(errors, reason, description);
  if (quantity !== undefined) validateQuantity(errors, quantity, maxQuantity);
  return errors;
}

/* ------------------------- order summary and eligibility ------------------- */

export const SHIPPING_LABELS = {
  PENDING: "Order placed",
  CONFIRMED: "Confirmed",
  PROCESSING: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURNED: "Returned",
};

export function deliveryText(order) {
  if (!order) return "";
  const label = SHIPPING_LABELS[order.shipping_status] || order.shipping_status || "";
  if (order.shipping_status === "DELIVERED" && order.delivered_at) return `${label} on ${formatDateTime(order.delivered_at)}`;
  return label;
}

function remainingText(deadline, serverTime) {
  if (!deadline) return null;
  const seconds = (new Date(deadline).getTime() - new Date(serverTime || Date.now()).getTime()) / 1000;
  return Number.isFinite(seconds) ? formatDuration(seconds) : null;
}

// One row per request option, from the server's eligibility verdict. The server
// decides every rule and deadline; this only explains it. Nothing is invented:
// when the published policy sets no day limit the row says exactly that.
export function eligibilityRows(view) {
  const e = view?.eligibility;
  if (!e) return [];
  if (!e.eligible) return [{ key: "all", title: "Requests", open: false, text: e.message }];
  const rows = [];
  rows.push({
    key: "claim",
    title: "Wrong or damaged product",
    open: Boolean(e.claim?.open),
    deadline: e.claim?.deadline || null,
    text: e.claim?.open
      ? `Report within 48 hours of delivery: by ${formatDateTime(e.claim.deadline)} (${formatDuration(e.claim.remaining_seconds)} left).`
      : claimWindowText(e.claim),
  });
  for (const [key, type, title, deadline, noun] of [
    ["return", "RETURN", "Return a product", e.return_deadline, "return"],
    ["exchange", "EXCHANGE", "Exchange a product", e.exchange_deadline, "exchange"],
  ]) {
    const open = (e.allowed_types || []).includes(type);
    let text;
    if (!open) text = `The ${noun} window for this order has closed.`;
    else if (deadline) text = `Request by ${formatDateTime(deadline)} (${remainingText(deadline, e.server_time)} left).`;
    else text = "No fixed day limit is set in the published policy.";
    rows.push({ key, title, open, deadline: deadline || null, text });
  }
  return rows;
}

// Rules shown next to each form. They restate what the backend enforces; the
// window comes from the published policy and no fee or timeline is invented.
export function modeRules(mode, view) {
  const days = view?.policy?.return_window_days;
  const exDays = view?.policy?.exchange_window_days;
  if (mode === "claim") {
    return [
      "Report a wrong, damaged or defective product within 48 hours of the delivery time recorded for your order.",
      "Every claim is reviewed manually by our team. Nothing is approved automatically.",
      "If your claim is approved, Shringar General Store covers the applicable return transportation. No transport charge is deducted from your refund.",
    ];
  }
  if (mode === "return") {
    return [
      days ? `Return requests are accepted within ${days} day${days === 1 ? "" : "s"} of delivery, as set in our published policy.` : "Return requests are accepted as set out in our published policy.",
      "Every return needs manual approval from our team. We aim to decide within 24 hours, but nothing is approved or rejected automatically.",
      "The actual courier charge for sending your item back is recorded by our team from the courier's bill and deducted from your eligible refund. We never assume a charge before it is recorded.",
    ];
  }
  return [
    exDays ? `Exchange requests are accepted within ${exDays} day${exDays === 1 ? "" : "s"} of delivery, as set in our published policy.` : "Exchange requests are accepted as set out in our published policy.",
    "You receive the same product, the same variant and the same quantity. A different product or variant cannot be chosen.",
    "The replacement is subject to stock availability and manual approval.",
    "Your original product must be received and inspected before the replacement is dispatched.",
  ];
}

export function contactKind(contact) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((contact || "").trim()) ? "email" : "phone";
}

// Honest about what we know: a looked-up email is certainly the address on file.
export function emailNotice(contact) {
  if (contactKind(contact) === "email") {
    return `We will email the confirmation and our decision to ${(contact || "").trim()}.`;
  }
  return "If a registered email is available for this order, we will email the confirmation and our decision there. You can also follow the status in your profile.";
}

// Rows for the "review your request" step; pure so it can be tested.
export function buildRequestSummary({ mode, view, form, item }) {
  const rows = [
    ["Order", view?.order?.order_number],
    ["Request type", mode === "claim" ? "Wrong or damaged product" : mode === "return" ? "Customer return" : "Exchange"],
    ["Product", item ? `${item.product_name}${item.variant_name ? ` — ${item.variant_name}` : ""}` : ""],
    [mode === "claim" ? "Affected quantity" : mode === "return" ? "Return quantity" : "Exchange quantity", String(form.quantity)],
  ];
  if (mode === "claim") rows.push(["Issue", ISSUE_LABELS[form.issueType] || ""]);
  else rows.push(["Reason", (mode === "exchange" ? EXCHANGE_REASONS : RETURN_REASONS).find((o) => o.value === form.reason)?.label || ""]);
  if ((form.description || "").trim()) rows.push(["Description", form.description.trim()]);
  if (mode === "exchange" && item) rows.push(["Replacement", `Same product and variant: ${item.product_name}${item.variant_name ? ` — ${item.variant_name}` : ""} × ${form.quantity}`]);
  return rows.filter(([, value]) => value);
}
