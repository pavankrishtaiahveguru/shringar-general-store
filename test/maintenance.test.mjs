import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LIMITS, STORE_CONTACT, isDirty, toDraft, validateMaintenance } from "../src/lib/maintenance.js";

const draft = (extra = {}) => ({ is_enabled: false, heading: "Back soon", message: "We are updating.", reopening_message: "", ...extra });

test("validateMaintenance requires heading and message and enforces the limits", () => {
  assert.deepEqual(validateMaintenance(draft()), {});
  assert.ok(validateMaintenance(draft({ heading: "   " })).heading);
  assert.ok(validateMaintenance(draft({ message: "" })).message);
  assert.ok(validateMaintenance(draft({ heading: "x".repeat(LIMITS.heading + 1) })).heading);
  assert.ok(validateMaintenance(draft({ message: "x".repeat(LIMITS.message + 1) })).message);
  assert.ok(validateMaintenance(draft({ reopening_message: "x".repeat(LIMITS.reopening + 1) })).reopening_message);
  assert.deepEqual(validateMaintenance(draft({ reopening_message: "  " })), {}, "reopening message is optional");
});

test("isDirty compares trimmed content and the on/off state", () => {
  const saved = toDraft({ is_enabled: false, heading: "Back soon", message: "We are updating.", reopening_message: null });
  assert.equal(isDirty(saved, saved), false);
  assert.equal(isDirty(draft({ heading: "  Back soon  " }), saved), false);
  assert.equal(isDirty(draft({ heading: "Different" }), saved), true);
  assert.equal(isDirty(draft({ is_enabled: true }), saved), true);
  assert.equal(isDirty(draft({ reopening_message: "Tonight" }), saved), true);
  assert.equal(isDirty(null, saved), false);
});

test("customer contact links match the verified details used in the storefront footer", () => {
  const footer = readFileSync(new URL("../src/components/layout/Footer.jsx", import.meta.url), "utf8");
  assert.ok(footer.includes(STORE_CONTACT.phoneHref), "phone");
  assert.ok(footer.includes(STORE_CONTACT.email), "email");
  assert.match(STORE_CONTACT.whatsappHref, /^https:\/\/wa\.me\/919739438339\?text=/);
  assert.match(STORE_CONTACT.emailHref, /^mailto:info@shringargeneralstore\.com/);
});

test("the maintenance page never offers shop, cart, wishlist or checkout navigation", () => {
  const view = readFileSync(new URL("../src/components/maintenance/MaintenanceView.jsx", import.meta.url), "utf8");
  assert.ok(!/href=["'`]\/(shop|cart|checkout|wishlist|products|login|account)/.test(view));
  assert.ok(!/next\/link/.test(view));
  assert.ok(!/apiRequest/.test(view), "the view makes no API calls");
});

test("routing exempts admin and the preview, and cannot redirect the maintenance page to itself", () => {
  const routing = readFileSync(new URL("../src/lib/maintenanceRouting.js", import.meta.url), "utf8");
  assert.match(routing, /ALWAYS_ALLOWED = \["\/admin", "\/maintenance-preview"\]/);
  assert.match(routing, /on && !onMaintenancePage/);
  assert.match(routing, /!on && onMaintenancePage/);
});
