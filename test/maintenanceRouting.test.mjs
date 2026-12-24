import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { decideRoute } from "../src/lib/maintenanceRouting.js";
import { maintenanceLocation, safeReturnPath } from "../src/lib/returnPath.js";
import {
  MAINTENANCE_SCOPE, describeAuditEntry, migrationMissingMessage,
} from "../src/lib/maintenance.js";

test("safeReturnPath keeps plain same-site paths and queries", () => {
  assert.equal(safeReturnPath("/shop"), "/shop");
  assert.equal(safeReturnPath("/product/gold-bangle?variant=2"), "/product/gold-bangle?variant=2");
  assert.equal(safeReturnPath("/shop?category=rings&sort=new"), "/shop?category=rings&sort=new");
  assert.equal(safeReturnPath("/return?order=SGS-100001"), "/return?order=SGS-100001");
  assert.equal(safeReturnPath("/shop?x=1&_rsc=abc"), "/shop?x=1", "framework _rsc param is dropped");
  assert.equal(safeReturnPath("/"), "/");
});

test("safeReturnPath rejects external, protocol-relative and unsafe destinations", () => {
  const bad = [
    "https://evil.example/", "http://evil.example", "//evil.example", "///evil.example", "/\\evil.example",
    "\\\\evil.example", "/\\/evil.example", "javascript:alert(1)", "data:text/html,x", "evil.example/path", "shop",
    "/.//evil.example", "/%2F/evil.example", "/%2f%2fevil.example", "/%5Cevil.example", "/\t/evil.example",
    "/shop\nSet-Cookie: a=b", "/shop\r\nLocation: //evil", "/ok\u0000", "/ok%00".replace("%00", "\u0000"),
    "", "   ", null, undefined, 42, {}, ["/shop"], "/".padEnd(2100, "a"),
  ];
  for (const value of bad) assert.equal(safeReturnPath(value), null, `must reject ${JSON.stringify(value)?.slice(0, 40)}`);
});

test("safeReturnPath never returns into maintenance, admin or the API (loop and escalation guard)", () => {
  for (const value of ["/maintenance", "/maintenance/", "/maintenance?from=/shop", "/maintenance-preview", "/MAINTENANCE", "/%6Daintenance", "/admin", "/admin/orders", "/api/products"]) {
    assert.equal(safeReturnPath(value), null, value);
  }
  assert.equal(safeReturnPath("/maintenance-info"), "/maintenance-info", "only the exact segments are blocked");
});

test("maintenanceLocation carries the original page", () => {
  assert.equal(maintenanceLocation("/"), "/maintenance");
  assert.equal(maintenanceLocation("/shop", "?category=rings"), `/maintenance?from=${encodeURIComponent("/shop?category=rings")}`);
  assert.equal(maintenanceLocation("/shop", "?_rsc=1"), `/maintenance?from=${encodeURIComponent("/shop")}`);
  assert.equal(maintenanceLocation("//evil.example"), "/maintenance", "an unsafe original is dropped, not carried");
});

test("ON then OFF returns the customer to the page they asked for", () => {
  const on = decideRoute({ on: true, pathname: "/product/gold-bangle", search: "?variant=2" });
  assert.equal(on.action, "redirect");
  assert.equal(on.location, `/maintenance?from=${encodeURIComponent("/product/gold-bangle?variant=2")}`);
  const from = new URL(on.location, "http://x").searchParams.get("from");
  assert.deepEqual(decideRoute({ on: false, pathname: "/maintenance", search: `?from=${encodeURIComponent(from)}`, fromParam: from }), {
    action: "redirect", location: "/product/gold-bangle?variant=2",
  });
});

test("OFF with no or an invalid destination goes home, never to an external site", () => {
  for (const fromParam of [null, "", "https://evil.example", "//evil.example", "/maintenance", "/\\evil.example"]) {
    assert.deepEqual(decideRoute({ on: false, pathname: "/maintenance", fromParam }), { action: "redirect", location: "/" }, String(fromParam));
  }
});

test("routing has no loops across every ON/OFF state", () => {
  // ON: the maintenance page and the preview are served, never redirected.
  assert.deepEqual(decideRoute({ on: true, pathname: "/maintenance", fromParam: "/shop" }), { action: "next" });
  assert.deepEqual(decideRoute({ on: true, pathname: "/maintenance-preview" }), { action: "next" });
  // Admin is never gated in either state.
  for (const on of [true, false]) assert.deepEqual(decideRoute({ on, pathname: "/admin/maintenance" }), { action: "next" });
  // OFF: normal pages are served untouched.
  assert.deepEqual(decideRoute({ on: false, pathname: "/shop" }), { action: "next" });
  // Following a redirect once always lands on a page that is served (no second redirect).
  for (const path of ["/", "/shop", "/cart", "/product/x"]) {
    const first = decideRoute({ on: true, pathname: path });
    assert.deepEqual(decideRoute({ on: true, pathname: new URL(first.location, "http://x").pathname }), { action: "next" });
  }
  const back = decideRoute({ on: false, pathname: "/maintenance", fromParam: "/shop" });
  assert.deepEqual(decideRoute({ on: false, pathname: back.location }), { action: "next" });
});

test("the proxy applies decideRoute, never caches, and fails open", () => {
  const proxy = readFileSync(new URL("../src/proxy.js", import.meta.url), "utf8");
  assert.match(proxy, /decideRoute\(/);
  assert.match(proxy, /new URL\(decision\.location, request\.url\)/, "redirects resolve against this site's origin");
  assert.match(proxy, /cache: "no-store"/);
  assert.match(proxy, /catch \{\s*return false;/);
  assert.match(proxy, /inflight = null/, "single-flight only: the shared promise is cleared when the call ends");
  assert.doesNotMatch(proxy, /Date\.now\(\)|ttl|expires/i, "no time-based cache");
});

test("admin wording is accurate about what keeps working and what pauses", () => {
  const { keepsWorking, paused, dialogOn, dialogOff } = MAINTENANCE_SCOPE;
  for (const text of [keepsWorking, dialogOn]) {
    assert.match(text, /Razorpay/);
    assert.match(text, /webhooks/);
    assert.match(text, /signed-in customers and guests/);
  }
  for (const text of [paused, dialogOn]) {
    assert.match(text, /customer login/i);
    assert.match(text, /order history/i);
    assert.match(text, /guest order tracking/i);
    assert.match(text, /return\/exchange/i);
  }
  assert.doesNotMatch(`${keepsWorking} ${dialogOn} ${dialogOff}`, /all payment confirmations|every payment/i);
  assert.match(dialogOff, /reopen/);
  const page = readFileSync(new URL("../src/app/admin/maintenance/page.jsx", import.meta.url), "utf8");
  assert.match(page, /MAINTENANCE_SCOPE\.dialogOn/);
  assert.match(page, /MAINTENANCE_SCOPE\.keepsWorking/);
  assert.doesNotMatch(page, /payment confirmations/);
});

test("missing-migration errors are recognised and never treated as OFF", () => {
  const error = Object.assign(new Error("Maintenance Mode migration not applied. Run migration 054 before using this feature."), {
    status: 503, errors: [{ code: "MAINTENANCE_MIGRATION_MISSING", migration: "054" }],
  });
  assert.match(migrationMissingMessage(error), /Run migration 054/);
  assert.equal(migrationMissingMessage(Object.assign(new Error("x"), { errors: [] })), null);
  assert.equal(migrationMissingMessage(new Error("boom")), null);
  const page = readFileSync(new URL("../src/app/admin/maintenance/page.jsx", import.meta.url), "utf8");
  assert.match(page, /migrationMissing/);
  assert.match(page, /RETRY/);
  assert.match(page, /!migrationMissing && !draft/, "no form is rendered while the migration is missing");
});

test("describeAuditEntry uses the recorded previous values", () => {
  assert.equal(describeAuditEntry({ was_enabled: false, is_enabled: true, heading: "A", previous_heading: "A", message: "m", previous_message: "m", reopening_message: null, previous_reopening_message: null }), "Turned ON");
  assert.equal(describeAuditEntry({ was_enabled: true, is_enabled: true, heading: "New", previous_heading: "Old", message: "m", previous_message: "m2", reopening_message: null, previous_reopening_message: null }), "Changed heading, message");
  assert.equal(describeAuditEntry({ was_enabled: true, is_enabled: false, heading: "A", previous_heading: null, message: "m", previous_message: null, reopening_message: null, previous_reopening_message: null }), "Turned OFF", "pre-055 rows have no previous values");
  assert.equal(describeAuditEntry({ was_enabled: false, is_enabled: false, heading: "A", previous_heading: null, message: "m", previous_message: null }), "Wording updated");
});
