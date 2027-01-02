// URL <-> selection helpers for the category page hierarchy:
//   category (route) -> ?subcategory=<slug> -> &nested_subcategory=<slug>
// The URL is the single source of truth so deep links, refresh and the
// browser's back/forward buttons all restore the same selection.

export const SUBCATEGORY_PARAM = "subcategory";
export const NESTED_SUBCATEGORY_PARAM = "nested_subcategory";

function readParam(searchParams, name) {
  const value = searchParams?.get?.(name);
  return value ? value : null;
}

// Resolve the selection against the data the page actually has. Unknown or
// mismatched slugs are ignored (never thrown), so a stale or hand-edited URL
// falls back to the nearest valid level: a nested slug only counts when it
// belongs to the selected subcategory.
export function resolveCategorySelection(category, searchParams) {
  const subcategories = Array.isArray(category?.subcategories)
    ? category.subcategories
    : [];
  const subcategorySlug = readParam(searchParams, SUBCATEGORY_PARAM);
  const subcategory =
    subcategories.find((item) => item.slug === subcategorySlug) || null;
  if (!subcategory) return { subcategory: null, nested: null };

  const nestedList = Array.isArray(subcategory.nested_subcategories)
    ? subcategory.nested_subcategories
    : [];
  const nestedSlug = readParam(searchParams, NESTED_SUBCATEGORY_PARAM);
  const nested = nestedList.find((item) => item.slug === nestedSlug) || null;
  return { subcategory, nested };
}

// Where a click on this selection should scroll to: a subcategory with styles
// shows them first; every other choice goes straight to the products.
export function selectionScrollTarget(
  category,
  { subcategorySlug = null, nestedSlug = null } = {},
) {
  if (nestedSlug) return "products";
  const subcategory = category?.subcategories?.find(
    (item) => item.slug === subcategorySlug,
  );
  return subcategory?.nested_subcategories?.length ? "nested" : "products";
}

// Returns the new query string (with leading "?" or "") for a selection change.
// Changing the subcategory always drops the nested selection.
export function buildSelectionSearch(
  currentSearch,
  { subcategorySlug = null, nestedSlug = null } = {},
) {
  const params = new URLSearchParams(currentSearch || "");
  if (subcategorySlug) params.set(SUBCATEGORY_PARAM, subcategorySlug);
  else params.delete(SUBCATEGORY_PARAM);
  if (subcategorySlug && nestedSlug) {
    params.set(NESTED_SUBCATEGORY_PARAM, nestedSlug);
  } else {
    params.delete(NESTED_SUBCATEGORY_PARAM);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}
