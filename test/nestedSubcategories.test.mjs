import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./helpers/jsxHooks.mjs", import.meta.url);

process.env.NEXT_PUBLIC_API_URL ??= "http://localhost:5050/api";

const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const selection = await import("../src/lib/categorySelection.js");
const { buildProductsPath, createDefaultFilters } = await import(
  "../src/lib/shopFilters.js"
);
const { default: NestedSubcategoryNav } = await import(
  "../src/components/category/NestedSubcategoryNav.jsx"
);

const jhumkas = {
  id: "n1",
  subcategory_id: "s1",
  name: "Jhumkas",
  slug: "jhumkas",
  image: "http://localhost:5050/uploads/nested-subcategories/a/b.png",
};
const studs = {
  id: "n2",
  subcategory_id: "s1",
  name: "Stud Earrings",
  slug: "stud-earrings",
  image: null,
};
const category = {
  id: "c1",
  slug: "imitation-jewellery",
  subcategories: [
    {
      id: "s1",
      slug: "earrings",
      name: "Earrings",
      nested_subcategories: [jhumkas, studs],
    },
    { id: "s2", slug: "necklaces", name: "Necklaces", nested_subcategories: [] },
    // Older API payloads without the field must keep working.
    { id: "s3", slug: "bangles", name: "Bangles" },
  ],
};
const params = (query) => new URLSearchParams(query);

test("resolves category, subcategory and nested subcategory from the URL", () => {
  assert.deepEqual(selection.resolveCategorySelection(category, params("")), {
    subcategory: null,
    nested: null,
  });
  const sub = selection.resolveCategorySelection(
    category,
    params("subcategory=earrings"),
  );
  assert.equal(sub.subcategory.id, "s1");
  assert.equal(sub.nested, null);

  const nested = selection.resolveCategorySelection(
    category,
    params("subcategory=earrings&nested_subcategory=jhumkas"),
  );
  assert.equal(nested.subcategory.id, "s1");
  assert.equal(nested.nested.id, "n1");
});

test("ignores invalid or mismatched URL values", () => {
  // Unknown subcategory drops the nested value too.
  assert.deepEqual(
    selection.resolveCategorySelection(
      category,
      params("subcategory=unknown&nested_subcategory=jhumkas"),
    ),
    { subcategory: null, nested: null },
  );
  // Nested slug from another subcategory is not accepted.
  const mismatched = selection.resolveCategorySelection(
    category,
    params("subcategory=necklaces&nested_subcategory=jhumkas"),
  );
  assert.equal(mismatched.subcategory.id, "s2");
  assert.equal(mismatched.nested, null);
  // Nested slug without a subcategory is ignored.
  assert.equal(
    selection.resolveCategorySelection(category, params("nested_subcategory=jhumkas"))
      .nested,
    null,
  );
  // Missing nested_subcategories field is treated as empty.
  assert.equal(
    selection.resolveCategorySelection(
      category,
      params("subcategory=bangles&nested_subcategory=x"),
    ).nested,
    null,
  );
});

test("selection changes keep the parent and drop stale nested values", () => {
  // Pick a nested style, keeping unrelated query params.
  assert.equal(
    selection.buildSelectionSearch("?utm=1", {
      subcategorySlug: "earrings",
      nestedSlug: "jhumkas",
    }),
    "?utm=1&subcategory=earrings&nested_subcategory=jhumkas",
  );
  // "All" under a subcategory clears nested but retains the subcategory.
  assert.equal(
    selection.buildSelectionSearch("?subcategory=earrings&nested_subcategory=jhumkas", {
      subcategorySlug: "earrings",
      nestedSlug: null,
    }),
    "?subcategory=earrings",
  );
  // Switching subcategory never carries the previous nested selection.
  assert.equal(
    selection.buildSelectionSearch("?subcategory=earrings&nested_subcategory=jhumkas", {
      subcategorySlug: "necklaces",
    }),
    "?subcategory=necklaces",
  );
  // Selecting the top-level All clears both.
  assert.equal(
    selection.buildSelectionSearch("?subcategory=earrings&nested_subcategory=jhumkas", {}),
    "",
  );
  // A nested slug cannot be set without a subcategory.
  assert.equal(
    selection.buildSelectionSearch("", { nestedSlug: "jhumkas" }),
    "",
  );
});

test("product requests carry the nested scope only when selected", () => {
  const filters = createDefaultFilters();
  const plain = buildProductsPath(filters, "display_order", 1, {
    categoryId: "c1",
    subcategoryId: "s1",
  });
  assert.match(plain, /scope_subcategory_id=s1/);
  assert.doesNotMatch(plain, /nested/);

  const nested = buildProductsPath(filters, "display_order", 2, {
    categoryId: "c1",
    subcategoryId: "s1",
    nestedSubcategoryId: "n1",
  });
  const query = new URLSearchParams(nested.split("?")[1]);
  assert.equal(query.get("scope_category_id"), "c1");
  assert.equal(query.get("scope_subcategory_id"), "s1");
  assert.equal(query.get("scope_nested_subcategory_id"), "n1");
  assert.equal(query.get("page"), "2");
});

function render(props) {
  return renderToStaticMarkup(
    createElement(NestedSubcategoryNav, { onSelect() {}, ...props }),
  );
}

test("nested cards render images, names, heading and the All option", () => {
  const html = render({
    subcategory: category.subcategories[0],
    nestedSubcategories: [jhumkas, studs],
  });
  assert.match(html, /SHOP BY STYLE/);
  assert.match(html, /Earrings – Explore Styles/);
  assert.match(html, /Jhumkas/);
  assert.match(html, /Stud Earrings/);
  assert.match(html, /<img[^>]+src="http:\/\/localhost:5050\/uploads\/nested-subcategories\/a\/b\.png"/);
  assert.match(html, />ALL</);
  // The item without an image gets the lettered fallback instead of an <img>.
  assert.equal((html.match(/<img/g) || []).length, 1);
  assert.match(html, />S<\/span>/);
  assert.match(html, /type-name/);
});

test("the selected nested card and All expose their pressed state", () => {
  const none = render({
    subcategory: category.subcategories[0],
    nestedSubcategories: [jhumkas, studs],
    activeNested: null,
  });
  assert.equal((none.match(/aria-pressed="true"/g) || []).length, 1); // All

  const picked = render({
    subcategory: category.subcategories[0],
    nestedSubcategories: [jhumkas, studs],
    activeNested: jhumkas,
  });
  assert.equal((picked.match(/aria-pressed="true"/g) || []).length, 1); // Jhumkas
  assert.match(
    picked,
    /aria-pressed="true"[^>]*>(?:(?!<button).)*Jhumkas/s,
  );
});

test("the section is hidden without a subcategory or nested subcategories", () => {
  assert.equal(render({ subcategory: null, nestedSubcategories: [jhumkas] }), "");
  assert.equal(
    render({ subcategory: category.subcategories[1], nestedSubcategories: [] }),
    "",
  );
  assert.equal(
    render({ subcategory: category.subcategories[2] }),
    "",
  );
});

test("a click scrolls to the styles when there are some, otherwise to the products", () => {
  const target = (subcategorySlug, nestedSlug = null) =>
    selection.selectionScrollTarget(category, { subcategorySlug, nestedSlug });
  assert.equal(target("earrings"), "nested");
  assert.equal(target("earrings", "jhumkas"), "products");
  assert.equal(target("necklaces"), "products");
  assert.equal(target("bangles"), "products");
  assert.equal(target(null), "products");
});
