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
