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
