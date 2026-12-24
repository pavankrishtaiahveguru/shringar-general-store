import { whatsappUrl } from "./whatsapp.js";

export const LIMITS = { heading: 120, message: 600, reopening: 200 };

// Shown only before any settings load (preview before the first fetch, or the
// API being unreachable on /maintenance). Mirrors the migration's defaults.
export const DEFAULT_COPY = {
  heading: "We'll be right back",
  message: "Our website is undergoing scheduled maintenance. Thank you for your patience.",
  reopening_message: "",
};

// The store's existing verified contact details (same as the storefront footer
// and the floating WhatsApp button). Nothing is invented here.
export const STORE_CONTACT = {
  phoneDisplay: "+91 97394 38339",
  phoneHref: "tel:+919739438339",
  email: "info@shringargeneralstore.com",
  emailHref: "mailto:info@shringargeneralstore.com?subject=Help%20with%20my%20order",
  whatsappHref: whatsappUrl("Hi Shringar General Store, I need help with an order I placed earlier."),
  hours: ["Mon – Sat: 10:00 AM – 8:30 PM", "Sunday: 12:00 PM – 7:30 PM"],
  place: "Kamareddy, Telangana, India",
};

export function validateMaintenance({ heading, message, reopening_message }) {
  const errors = {};
  if (!heading.trim()) errors.heading = "Enter a heading.";
  else if (heading.trim().length > LIMITS.heading) errors.heading = `Keep the heading within ${LIMITS.heading} characters.`;
  if (!message.trim()) errors.message = "Enter a message for customers.";
  else if (message.trim().length > LIMITS.message) errors.message = `Keep the message within ${LIMITS.message} characters.`;
  if ((reopening_message || "").trim().length > LIMITS.reopening) errors.reopening_message = `Keep this within ${LIMITS.reopening} characters.`;
  return errors;
}

export function toDraft(maintenance) {
  return {
    is_enabled: Boolean(maintenance.is_enabled),
    heading: maintenance.heading || "",
    message: maintenance.message || "",
    reopening_message: maintenance.reopening_message || "",
  };
}

export function isDirty(draft, saved) {
  if (!draft || !saved) return false;
  return (
    draft.is_enabled !== saved.is_enabled ||
    draft.heading.trim() !== saved.heading.trim() ||
    draft.message.trim() !== saved.message.trim() ||
    draft.reopening_message.trim() !== saved.reopening_message.trim()
  );
}

export const PREVIEW_MESSAGE_TYPE = "sgs-maintenance-preview";

// What maintenance does and does not stop. Shown in the admin page and the
// confirmation dialog; kept here so the wording is tested against the real rules
// in the backend (see sgs-backend/src/app.js STOREFRONT_PREFIXES).
export const MAINTENANCE_SCOPE = {
  keepsWorking:
    "Admin sign-in and this dashboard, Razorpay and courier webhooks, and payment verification for signed-in customers and guests.",
  paused:
    "Browsing, customer login, customer order history, guest order tracking, new orders, and return/exchange requests.",
  dialogOn:
    "Customers will immediately see the maintenance page. Customer login, order history, guest order tracking, new orders and return/exchange requests stop working. Still working: admin tools, Razorpay and courier webhooks, and payment verification for signed-in customers and guests.",
  dialogOff: "The store will reopen immediately and customers can browse, order and request returns again.",
};

export const MIGRATION_MISSING_CODE = "MAINTENANCE_MIGRATION_MISSING";

// A missing migration comes back as a 503 with this code in errors[0].
export function migrationMissingMessage(error) {
  const entry = error?.errors?.[0];
  return entry?.code === MIGRATION_MISSING_CODE ? error.message : null;
}

// One line describing what an audit entry changed, using the previous values the
// backend now records (older entries have none, so they get a generic line).
export function describeAuditEntry(entry) {
  const parts = [];
  if (entry.was_enabled !== entry.is_enabled) parts.push(entry.is_enabled ? "Turned ON" : "Turned OFF");
  const changed = [];
  if (entry.previous_heading != null && entry.previous_heading !== entry.heading) changed.push("heading");
  if (entry.previous_message != null && entry.previous_message !== entry.message) changed.push("message");
  if (entry.previous_heading != null && (entry.previous_reopening_message || "") !== (entry.reopening_message || "")) changed.push("reopening message");
  if (changed.length) parts.push(`Changed ${changed.join(", ")}`);
  if (!parts.length) parts.push("Wording updated");
  return parts.join(" · ");
}
