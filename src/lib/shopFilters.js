export const PAGE_SIZE = 20;

export const SORT_OPTIONS = [
  { value: "display_order", label: "Default" },
  { value: "featured", label: "Featured" },
  { value: "popular", label: "Popular" },
  { value: "bestseller", label: "Bestseller" },
  { value: "new", label: "New" },
  { value: "name_asc", label: "Alphabetically, A-Z" },
  { value: "name_desc", label: "Alphabetically, Z-A" },
  { value: "price_asc", label: "Price, low to high" },
  { value: "price_desc", label: "Price, high to low" },
  { value: "date_asc", label: "Date, old to new" },
  { value: "date_desc", label: "Date, new to old" },
];

export const DEFAULT_SORT = "display_order";

export const BADGE_OPTIONS = [
  { value: "FEATURED", label: "Featured" },
  { value: "POPULAR", label: "Popular" },
  { value: "BESTSELLER", label: "Bestseller" },
  { value: "NEW", label: "New" },
];

export const AVAILABILITY_OPTIONS = [
  { value: "in_stock", label: "In stock" },
  { value: "out_of_stock", label: "Out of stock" },
];

export const DEFAULT_FILTERS = {
  categoryIds: [],
  subcategoryIds: [],
  nestedSubcategoryIds: [],
  availability: ["in_stock"],
  badges: [],
  minPrice: null,
  maxPrice: null,
};

export function createDefaultFilters() {
  return {
    ...DEFAULT_FILTERS,
    categoryIds: [],
    subcategoryIds: [],
    nestedSubcategoryIds: [],
    availability: [...DEFAULT_FILTERS.availability],
    badges: [],
  };
}

export function normalizeFilters(filters) {
  return {
    ...createDefaultFilters(),
    ...filters,
    categoryIds: [...(filters?.categoryIds || [])].sort(),
    subcategoryIds: [...(filters?.subcategoryIds || [])].sort(),
    nestedSubcategoryIds: [...(filters?.nestedSubcategoryIds || [])].sort(),
    availability: [...(filters?.availability || [])].sort(),
    badges: [...(filters?.badges || [])].sort(),
    minPrice: Number.isFinite(filters?.minPrice) ? filters.minPrice : null,
    maxPrice: Number.isFinite(filters?.maxPrice) ? filters.maxPrice : null,
  };
}

export function getFiltersKey(filters) {
  const normalized = normalizeFilters(filters);
  return JSON.stringify(normalized);
}

export function countActiveFilters(filters) {
  const normalized = normalizeFilters(filters);
  let count =
    normalized.categoryIds.length +
    normalized.subcategoryIds.length +
    normalized.nestedSubcategoryIds.length +
    normalized.badges.length;

  const availabilityIsDefault =
    normalized.availability.length === 1 &&
    normalized.availability[0] === "in_stock";
  if (normalized.availability.length && !availabilityIsDefault) {
    count += normalized.availability.length;
  }
  if (normalized.minPrice !== null || normalized.maxPrice !== null) count += 1;
  return count;
}

export function buildProductsPath(filters, sort, page, scope = {}) {
  const normalized = normalizeFilters(filters);
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
    sortBy: sort,
  });
  for (const categoryId of normalized.categoryIds) {
    params.append("category", categoryId);
  }
  for (const subcategoryId of normalized.subcategoryIds) {
    params.append("subcategory", subcategoryId);
  }
  // The API rejects a nested filter without its subcategory, so never send one.
  if (normalized.subcategoryIds.length) {
    for (const nestedId of normalized.nestedSubcategoryIds) {
      params.append("nested_subcategory", nestedId);
    }
  }
  if (normalized.availability.length === 1) {
    params.set("availability", normalized.availability[0]);
  }
  if (normalized.minPrice !== null) {
    params.set("minPrice", String(normalized.minPrice));
  }
  if (normalized.maxPrice !== null) {
    params.set("maxPrice", String(normalized.maxPrice));
  }
  for (const badge of normalized.badges) {
    params.append("badges", badge);
  }
  if (scope.categoryId) {
    params.set("scope_category_id", scope.categoryId);
  }
  if (scope.subcategoryId) {
    params.set("scope_subcategory_id", scope.subcategoryId);
  }
  if (scope.nestedSubcategoryId) {
    params.set("scope_nested_subcategory_id", scope.nestedSubcategoryId);
  }
  return `products?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Hierarchy rules (Category > Subcategory > Nested subcategory)
// ---------------------------------------------------------------------------
// `facets` supplies the parent links: facets.subcategories[].category_id and
// facets.nestedSubcategories[].subcategory_id.

function without(list, removed) {
  const drop = new Set(removed);
  return list.filter((id) => !drop.has(id));
}

function subcategoriesOf(facets, categoryId) {
  return (facets?.subcategories || [])
    .filter((item) => item.category_id === categoryId)
    .map((item) => item.id);
}

function nestedOf(facets, subcategoryIds) {
  const parents = new Set(subcategoryIds);
  return (facets?.nestedSubcategories || [])
    .filter((item) => parents.has(item.subcategory_id))
    .map((item) => item.id);
}

// Selecting a category never contradicts anything. Deselecting one also drops
// its subcategories and their nested styles.
export function toggleCategoryFilter(filters, categoryId, facets) {
  const next = normalizeFilters(filters);
  if (!next.categoryIds.includes(categoryId)) {
    return { ...next, categoryIds: [...next.categoryIds, categoryId] };
  }
  const subs = subcategoriesOf(facets, categoryId);
  return {
    ...next,
    categoryIds: without(next.categoryIds, [categoryId]),
    subcategoryIds: without(next.subcategoryIds, subs),
    nestedSubcategoryIds: without(
      next.nestedSubcategoryIds,
      nestedOf(facets, subs),
    ),
  };
}

// Selecting a subcategory selects its category too (so the pair is always
// consistent). Deselecting it drops its nested styles.
export function toggleSubcategoryFilter(filters, subcategoryId, facets) {
  const next = normalizeFilters(filters);
  if (!next.subcategoryIds.includes(subcategoryId)) {
    const parent = (facets?.subcategories || []).find(
      (item) => item.id === subcategoryId,
    )?.category_id;
    return {
      ...next,
      subcategoryIds: [...next.subcategoryIds, subcategoryId],
      categoryIds:
        parent && !next.categoryIds.includes(parent)
          ? [...next.categoryIds, parent]
          : next.categoryIds,
    };
  }
  return {
    ...next,
    subcategoryIds: without(next.subcategoryIds, [subcategoryId]),
    nestedSubcategoryIds: without(
      next.nestedSubcategoryIds,
      nestedOf(facets, [subcategoryId]),
    ),
  };
}

export function toggleNestedFilter(filters, nestedId, facets) {
  const next = normalizeFilters(filters);
  if (next.nestedSubcategoryIds.includes(nestedId)) {
    return {
      ...next,
      nestedSubcategoryIds: without(next.nestedSubcategoryIds, [nestedId]),
    };
  }
  const parent = (facets?.nestedSubcategories || []).find(
    (item) => item.id === nestedId,
  )?.subcategory_id;
  // Selecting a style also selects its subcategory (and that one its category).
  const base =
    parent && !next.subcategoryIds.includes(parent)
      ? toggleSubcategoryFilter(next, parent, facets)
      : next;
  return {
    ...base,
    nestedSubcategoryIds: [...base.nestedSubcategoryIds, nestedId],
  };
}

export function clearNestedFilters(filters) {
  return { ...normalizeFilters(filters), nestedSubcategoryIds: [] };
}

// Drops ids the catalogue does not know (stale/hand-edited URLs) and anything
// that contradicts the hierarchy. Pure: returns the same content when valid.
export function sanitizeFilters(filters, facets) {
  const next = normalizeFilters(filters);
  const categories = new Map((facets?.categories || []).map((c) => [c.id, c]));
  const subs = new Map((facets?.subcategories || []).map((c) => [c.id, c]));
  const nested = new Map(
    (facets?.nestedSubcategories || []).map((c) => [c.id, c]),
  );
  const categoryIds = next.categoryIds.filter((id) => categories.has(id));
  const subcategoryIds = next.subcategoryIds.filter((id) => {
    const sub = subs.get(id);
    return sub && (!categoryIds.length || categoryIds.includes(sub.category_id));
  });
  const nestedSubcategoryIds = next.nestedSubcategoryIds.filter((id) => {
    const item = nested.get(id);
    return item && subcategoryIds.includes(item.subcategory_id);
  });
  return normalizeFilters({
    ...next,
    categoryIds,
    subcategoryIds,
    nestedSubcategoryIds,
  });
}

// ---------------------------------------------------------------------------
// URL <-> state for the global Shop page
// ---------------------------------------------------------------------------
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BADGE_VALUES = BADGE_OPTIONS.map((option) => option.value);
const AVAILABILITY_VALUES = AVAILABILITY_OPTIONS.map((option) => option.value);
const SORT_VALUES = SORT_OPTIONS.map((option) => option.value);

function readList(searchParams, key) {
  return searchParams
    .getAll(key)
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);
}

function readIds(searchParams, key) {
  return [...new Set(readList(searchParams, key).filter((v) => UUID_PATTERN.test(v)))];
}

function readPrice(searchParams, key) {
  const raw = searchParams.get(key);
  if (raw === null || raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

// Invalid values are ignored, never thrown on.
export function parseShopSearchParams(searchParams) {
  const params = searchParams || new URLSearchParams();
  const sortValue = params.get("sort");
  const availabilityRaw = readList(params, "availability");
  let availability = createDefaultFilters().availability;
  if (availabilityRaw.includes("all")) {
    availability = [];
  } else {
    const valid = [
      ...new Set(availabilityRaw.filter((v) => AVAILABILITY_VALUES.includes(v))),
    ];
    if (valid.length) availability = valid;
  }
  let minPrice = readPrice(params, "minPrice");
  let maxPrice = readPrice(params, "maxPrice");
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    minPrice = null;
    maxPrice = null;
  }
  return {
    filters: normalizeFilters({
      categoryIds: readIds(params, "category"),
      subcategoryIds: readIds(params, "subcategory"),
      nestedSubcategoryIds: readIds(params, "nested_subcategory"),
      availability,
      badges: [
        ...new Set(
          readList(params, "badges").filter((v) => BADGE_VALUES.includes(v)),
        ),
      ],
      minPrice,
      maxPrice,
    }),
    sort: SORT_VALUES.includes(sortValue) ? sortValue : DEFAULT_SORT,
  };
}

// Defaults are omitted so the plain /shop URL stays clean.
export function buildShopQueryString(filters, sort = DEFAULT_SORT) {
  const normalized = normalizeFilters(filters);
  const params = new URLSearchParams();
  for (const id of normalized.categoryIds) params.append("category", id);
  for (const id of normalized.subcategoryIds) params.append("subcategory", id);
  for (const id of normalized.nestedSubcategoryIds) {
    params.append("nested_subcategory", id);
  }
  const isDefaultAvailability =
    normalized.availability.length === 1 &&
    normalized.availability[0] === "in_stock";
  if (!isDefaultAvailability) {
    if (normalized.availability.length === 0) {
      params.set("availability", "all");
    } else {
      for (const value of normalized.availability) {
        params.append("availability", value);
      }
    }
  }
  for (const badge of normalized.badges) params.append("badges", badge);
  if (normalized.minPrice !== null) {
    params.set("minPrice", String(normalized.minPrice));
  }
  if (normalized.maxPrice !== null) {
    params.set("maxPrice", String(normalized.maxPrice));
  }
  if (sort && sort !== DEFAULT_SORT) params.set("sort", sort);
  return params.toString();
}
