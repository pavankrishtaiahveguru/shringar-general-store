import assert from "node:assert/strict";
import test from "node:test";
import * as lib from "../src/lib/emailNotifications.js";

test("email notification display helpers never claim delivery", () => {
  assert.equal(lib.notificationStatus({ status: "ACCEPTED" }).label, "Accepted by provider");
  assert.equal(Object.values(lib.NOTIFICATION_STATUS).some((s) => /deliver/i.test(s.label)), false);
  assert.equal(lib.notificationStatus({ status: "SKIPPED", skip_reason: "NO_RECIPIENT" }).detail, "No customer email on this order");
  assert.equal(lib.canRetry({ status: "FAILED", recipient_type: "CUSTOMER" }), true);
  assert.equal(lib.canRetry({ status: "FAILED", recipient_type: "TEST" }), false);
  assert.equal(lib.canRetry({ status: "ACCEPTED", recipient_type: "CUSTOMER" }), false);
  assert.equal(lib.canRetry({ status: "SKIPPED", skip_reason: "NO_RECIPIENT" }), false);
  assert.match(lib.providerSummary({ configured: false }), /Not configured/);
  assert.match(lib.providerSummary({ configured: true, provider: "test" }), /no real emails/);
  const groups = lib.groupTemplates([{ key: "a", group: "Order", audience: "CUSTOMER" }, { key: "b", group: "Order", audience: "ADMIN" }]);
  assert.deepEqual(groups.map(([g]) => g), ["Order", "Admin alerts"]);
});
