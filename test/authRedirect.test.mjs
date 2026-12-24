import assert from "node:assert/strict";
import { test } from "node:test";

globalThis.window = { location: { origin: "https://shop.example" } };
const { getSafeStorefrontRedirect } = await import("../src/lib/navigation.js");

const safe = (redirect, fallback = "/account") =>
  getSafeStorefrontRedirect(`?redirect=${encodeURIComponent(redirect)}`, fallback);

test("internal destinations (checkout, account, reviews anchor) are kept", () => {
  assert.equal(safe("/checkout"), "/checkout");
  assert.equal(safe("/account"), "/account");
  assert.equal(safe("/#reviews"), "/#reviews");
  assert.equal(safe("/product/abc?variant=2"), "/product/abc?variant=2");
});

test("external, protocol-relative and scripted redirects fall back", () => {
  for (const bad of [
    "https://evil.example/",
    "//evil.example/x",
    "/\\evil.example",
    "javascript:alert(1)",
    "evil.example",
    "/%2F%2Fevil.example",
  ]) {
    assert.equal(safe(bad), "/account", bad);
  }
  assert.equal(getSafeStorefrontRedirect("", "/account"), "/account");
});

test("auth and admin pages cannot be redirect targets (no loops)", () => {
  for (const loop of ["/login", "/login?redirect=%2Fcheckout", "/signup", "/admin/orders", "/guest"]) {
    assert.equal(safe(loop), "/account", loop);
  }
});
