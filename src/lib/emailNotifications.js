// Display helpers for the admin email notification screens.
// "ACCEPTED" means the email provider took the message; it is never shown as
// "Delivered" because no delivery receipt is available.
export const NOTIFICATION_STATUS = {
  PENDING: { label: "Queued", tone: "amber" },
  PROCESSING: { label: "Sending", tone: "amber" },
  ACCEPTED: { label: "Accepted by provider", tone: "green" },
  FAILED: { label: "Failed", tone: "red" },
  SKIPPED: { label: "Not sent", tone: "grey" },
};

export const SKIP_REASONS = {
  NO_RECIPIENT: "No customer email on this order",
  NO_ADMIN_RECIPIENT: "No admin notification email configured",
  EMAIL_DISABLED: "Email sending is disabled",
  TEMPLATE_DISABLED: "Template is turned off",
};

export function notificationStatus(row) {
  const base = NOTIFICATION_STATUS[row?.status] || { label: row?.status || "Unknown", tone: "grey" };
  if (row?.status === "SKIPPED" && SKIP_REASONS[row.skip_reason]) {
    return { ...base, detail: SKIP_REASONS[row.skip_reason] };
  }
  return base;
}

export function canRetry(row) {
  return (
    row?.recipient_type !== "TEST" &&
    (row?.status === "FAILED" ||
      (row?.status === "SKIPPED" && ["EMAIL_DISABLED", "TEMPLATE_DISABLED"].includes(row.skip_reason)))
  );
}

export function providerSummary(provider) {
  if (!provider) return "Unknown";
  if (!provider.configured) return "Not configured — emails stay queued";
  return provider.provider === "test" ? "Test transport (no real emails)" : "SMTP configured";
}

// Audience filter used by the template list.
export function groupTemplates(templates) {
  const groups = new Map();
  for (const template of templates || []) {
    const group = template.audience === "ADMIN" ? "Admin alerts" : template.group;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(template);
  }
  return [...groups.entries()];
}
