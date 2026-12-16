import assert from "node:assert/strict";
import test from "node:test";
import {
  createProductSearcher,
  mapSuggestion,
  normalizeQuery,
  productHref,
} from "../src/lib/productSearch.mjs";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const product = (n) => ({
  id: `id-${n}`,
  slug: `item ${n}`,
  name: `Item ${n}`,
  sku: `JH00${n}`,
  price: "1599.00",
  images: [
    { image_url: "/a.jpg", is_primary: false },
    { image_url: "/b.jpg", is_primary: true },
  ],
  cost_price: 10,
});

function harness(fetchProducts, debounceMs = 20, extra = {}) {
  const states = [];
  const searcher = createProductSearcher({
    fetchProducts,
    debounceMs,
    ...extra,
    onChange: (s) => states.push(s),
  });
  return { states, searcher, last: () => states[states.length - 1] };
}

test("normalizes whitespace and ignores queries under 2 characters", async () => {
  assert.equal(normalizeQuery("  JH001 "), "JH001");
  let calls = 0;
  const h = harness(async () => (calls++, []));
  h.searcher.search(" a ");
  await wait(50);
  assert.equal(calls, 0);
  assert.equal(h.last().status, "idle");
});

test("debounces rapid typing into a single request", async () => {
  const queries = [];
  const h = harness(async (q) => (queries.push(q), [product(1)]));
  for (const q of ["te", "tem", "temp", " temple "]) h.searcher.search(q);
  assert.equal(h.last().status, "debouncing");
  await wait(60);
  assert.deepEqual(queries, ["temple"]);
  assert.equal(h.last().status, "success");
});

test("aborts the previous request and ignores its stale response", async () => {
  const signals = [];
  const h = harness((q, signal) => {
    signals.push(signal);
    return new Promise((resolve) =>
      setTimeout(() => resolve([product(q === "old" ? 1 : 2)]), q === "old" ? 60 : 5),
    );
  }, 5);
  h.searcher.search("old");
  await wait(15);
  h.searcher.search("new");
  await wait(100);
  assert.equal(signals[0].aborted, true);
  assert.equal(h.last().query, "new");
  assert.deepEqual(h.last().results.map((r) => r.id), ["id-2"]);
  assert.ok(!h.states.some((s) => s.query === "old" && s.status === "success"));
});

test("limits suggestions to 8 and exposes only public fields", async () => {
  const h = harness(async () => Array.from({ length: 12 }, (_, i) => product(i)));
  h.searcher.search("item");
  await wait(50);
  assert.equal(h.last().results.length, 8);
  assert.deepEqual(Object.keys(h.last().results[0]).sort(), [
    "id", "image", "name", "price", "sku", "slug",
  ]);
  assert.equal(h.last().results[0].image, "/b.jpg");
  assert.equal(h.last().results[0].price, 1599);
});

test("reports failures and retry recovers", async () => {
  let fail = true;
  const h = harness(async () => {
    if (fail) throw new Error("down");
    return [product(1)];
  });
  h.searcher.search("temple");
  await wait(50);
  assert.equal(h.last().status, "error");
  fail = false;
  h.searcher.retry();
  await wait(20);
  assert.equal(h.last().status, "success");
});

test("clearing the input resets results and cancels in-flight work", async () => {
  const h = harness(async () => {
    await wait(30);
    return [product(1)];
  }, 5);
  h.searcher.search("temple");
  await wait(15);
  h.searcher.search("");
  await wait(60);
  assert.deepEqual(h.last(), { status: "idle", query: "", results: [] });
});

test("navigates to the product's real slug and falls back without images", () => {
  assert.equal(productHref({ slug: "temple-style-necklace-set" }), "/product/temple-style-necklace-set");
  assert.equal(productHref({ slug: "a b" }), "/product/a%20b");
  assert.equal(mapSuggestion({ id: 1, slug: "x", name: "X", price: 5 }).image, null);
});

test("default debounce is 400ms", async () => {
  const { DEBOUNCE_MS } = await import("../src/lib/productSearch.mjs");
  assert.equal(DEBOUNCE_MS, 400);
});

test("repeated query is served from cache without another request", async () => {
  let calls = 0;
  const h = harness(async () => (calls++, [product(1)]));
  h.searcher.search("Temple");
  await wait(50);
  h.searcher.search("temple "); // same normalized query
  assert.equal(h.last().status, "success"); // immediate, no debounce wait
  await wait(50);
  assert.equal(calls, 1);
});

test("failed requests are not cached and cache entries expire", async () => {
  let calls = 0;
  let fail = true;
  let clock = 0;
  const h = harness(
    async () => {
      calls++;
      if (fail) throw new Error("down");
      return [product(1)];
    },
    10,
    { now: () => clock, cacheTtlMs: 1000 },
  );
  h.searcher.search("temple");
  await wait(40);
  fail = false;
  h.searcher.search("temple");
  await wait(40);
  assert.equal(calls, 2); // error was not cached
  h.searcher.search("temple");
  assert.equal(calls, 2); // cache hit
  clock = 5000;
  h.searcher.search("temple");
  await wait(40);
  assert.equal(calls, 3); // expired
});
