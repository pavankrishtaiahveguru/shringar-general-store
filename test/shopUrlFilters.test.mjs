import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./helpers/jsxHooks.mjs", import.meta.url);
process.env.NEXT_PUBLIC_API_URL ??= "http://localhost:5050/api";

const f = await import("../src/lib/shopFilters.js");

const ID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const C1 = ID(1), C2 = ID(2), S1 = ID(11), S1b = ID(12), S2 = ID(21), N1 = ID(31), N1b = ID(32), N2 = ID(41);
const facets = {
  categories: [{ id: C1 }, { id: C2 }],
  subcategories: [
    { id: S1, category_id: C1 },
    { id: S1b, category_id: C1 },
    { id: S2, category_id: C2 },
  ],
  nestedSubcategories: [
    { id: N1, subcategory_id: S1 },
    { id: N1b, subcategory_id: S1 },
    { id: N2, subcategory_id: S2 },
  ],
};
const parse = (qs) => f.parseShopSearchParams(new URLSearchParams(qs));
const empty = () => f.createDefaultFilters();

test("plain /shop parses to defaults and builds an empty query", () => {
  const { filters, sort } = parse("");
  assert.equal(f.getFiltersKey(filters), f.getFiltersKey(empty()));
  assert.equal(sort, "display_order");
  assert.equal(f.buildShopQueryString(filters, sort), "");
});

test("filters and sort round-trip through the URL", () => {
  const state = {
    ...empty(),
    categoryIds: [C1, C2],
    subcategoryIds: [S1],
    nestedSubcategoryIds: [N1],
    availability: ["in_stock", "out_of_stock"],
    badges: ["NEW"],
    minPrice: 100,
    maxPrice: 900,
  };
  const qs = f.buildShopQueryString(state, "price_asc");
  const back = parse(qs);
  assert.equal(f.getFiltersKey(back.filters), f.getFiltersKey(state));
  assert.equal(back.sort, "price_asc");
  assert.equal(f.buildShopQueryString(back.filters, back.sort), qs);
});

test("empty availability round-trips via availability=all", () => {
  const qs = f.buildShopQueryString({ ...empty(), availability: [] }, "display_order");
  assert.equal(qs, "availability=all");
  assert.deepEqual(parse(qs).filters.availability, []);
});

test("invalid URL values are ignored gracefully", () => {
  const { filters, sort } = parse(
    `category=nope&category=${C1}&subcategory=<script>&badges=EVIL&badges=NEW&availability=bogus&minPrice=abc&maxPrice=-4&sort=hax&nested_subcategory=1`,
  );
  assert.deepEqual(filters.categoryIds, [C1]);
  assert.deepEqual(filters.subcategoryIds, []);
  assert.deepEqual(filters.nestedSubcategoryIds, []);
  assert.deepEqual(filters.badges, ["NEW"]);
  assert.deepEqual(filters.availability, ["in_stock"]);
  assert.equal(filters.minPrice, null);
  assert.equal(filters.maxPrice, null);
  assert.equal(sort, "display_order");
  assert.equal(parse("minPrice=500&maxPrice=100").filters.minPrice, null);
});

test("comma separated and repeated params both work; duplicates collapse", () => {
  const { filters } = parse(`category=${C1},${C2}&category=${C1}`);
  assert.deepEqual(filters.categoryIds, [C1, C2].sort());
});

test("selecting a subcategory selects its category; deselecting a category clears its subtree", () => {
  let state = f.toggleSubcategoryFilter(empty(), S1, facets);
  assert.deepEqual(state.categoryIds, [C1]);
  assert.deepEqual(state.subcategoryIds, [S1]);
  state = f.toggleNestedFilter(state, N1, facets);
  assert.deepEqual(state.nestedSubcategoryIds, [N1]);
  state = f.toggleSubcategoryFilter(state, S2, facets);
  state = f.toggleNestedFilter(state, N2, facets);
  assert.deepEqual(state.categoryIds, [C1, C2].sort());
  state = f.toggleCategoryFilter(state, C1, facets);
  assert.deepEqual(state.categoryIds, [C2]);
  assert.deepEqual(state.subcategoryIds, [S2]);
  assert.deepEqual(state.nestedSubcategoryIds, [N2]);
});

test("deselecting a subcategory clears only its nested styles; nested select pulls in parents", () => {
  let state = f.toggleNestedFilter(empty(), N1, facets);
  assert.deepEqual(state.categoryIds, [C1]);
  assert.deepEqual(state.subcategoryIds, [S1]);
  assert.deepEqual(state.nestedSubcategoryIds, [N1]);
  state = f.toggleSubcategoryFilter(state, S1b, facets);
  state = f.toggleSubcategoryFilter(state, S1, facets);
  assert.deepEqual(state.subcategoryIds, [S1b]);
  assert.deepEqual(state.nestedSubcategoryIds, []);
  assert.deepEqual(f.clearNestedFilters({ ...empty(), nestedSubcategoryIds: [N1] }).nestedSubcategoryIds, []);
});

test("sanitizeFilters removes unknown and contradictory selections, keeps valid ones", () => {
  const dirty = { ...empty(), categoryIds: [C1, ID(99)], subcategoryIds: [S1, S2], nestedSubcategoryIds: [N1, N2, N1b] };
  const clean = f.sanitizeFilters(dirty, facets);
  assert.deepEqual(clean.categoryIds, [C1]);
  assert.deepEqual(clean.subcategoryIds, [S1]);
  assert.deepEqual(clean.nestedSubcategoryIds, [N1, N1b].sort());
  const valid = { ...empty(), categoryIds: [C1], subcategoryIds: [S1], nestedSubcategoryIds: [N1] };
  assert.equal(f.getFiltersKey(f.sanitizeFilters(valid, facets)), f.getFiltersKey(valid));
});

test("API path carries nested only together with a subcategory and counts as an active filter", () => {
  const withSub = f.buildProductsPath({ ...empty(), subcategoryIds: [S1], nestedSubcategoryIds: [N1] }, "display_order", 1);
  assert.match(withSub, new RegExp(`nested_subcategory=${N1}`));
  const orphan = f.buildProductsPath({ ...empty(), nestedSubcategoryIds: [N1] }, "display_order", 1);
  assert.doesNotMatch(orphan, /nested_subcategory/);
  assert.equal(f.countActiveFilters({ ...empty(), subcategoryIds: [S1], nestedSubcategoryIds: [N1] }), 2);
});
