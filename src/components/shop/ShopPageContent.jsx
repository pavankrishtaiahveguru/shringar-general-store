"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpDown, SlidersHorizontal } from "lucide-react";
import SparkleLoader from "@/components/common/SparkleLoader";
import ProductCard from "@/components/product/ProductCard";
import CategoryEmptyState from "@/components/category/CategoryEmptyState";
import FilterDrawer from "@/components/shop/FilterDrawer";
import SortPanel from "@/components/shop/SortPanel";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { apiRequest } from "@/lib/apiClient";
import { getProductBadge } from "@/utils/productBadge";
import {
  DEFAULT_SORT,
  PAGE_SIZE,
  SORT_OPTIONS,
  buildProductsPath,
  buildShopQueryString,
  countActiveFilters,
  createDefaultFilters,
  getFiltersKey,
  normalizeFilters,
  parseShopSearchParams,
  sanitizeFilters,
} from "@/lib/shopFilters";

function getProductImage(product) {
  const primaryImage = product.images?.find((image) => image.is_primary);
  return primaryImage?.image_url || product.images?.[0]?.image_url || null;
}

function mapProduct(product) {
  return {
    ...product,
    category:
      typeof product.category === "string"
        ? product.category
        : product.category?.name || "",
    image: getProductImage(product),
    price: Number(product.price),
    originalPrice:
      product.original_price == null ? null : Number(product.original_price),
    badge: getProductBadge(product),
    href: `/product/${encodeURIComponent(product.slug)}`,
  };
}

function mergeUniqueProducts(currentProducts, nextProducts) {
  const productsById = new Map(
    currentProducts.map((product) => [product.id, product]),
  );
  for (const product of nextProducts) {
    if (!productsById.has(product.id)) {
      productsById.set(product.id, product);
    }
  }
  return [...productsById.values()];
}

function ProductGridSkeleton({ categoryLayout = false }) {
  return (
    <div
      aria-label="Loading products"
      className={
        categoryLayout
          ? "grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4"
          : "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4"
      }
    >
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} aria-hidden="true" className="animate-pulse">
          <div className="aspect-[4/5] rounded-card bg-[#E9DCCB]" />
          <div className="mt-4 h-3 w-1/3 rounded bg-[#E9DCCB]" />
          <div className="mt-3 h-5 w-3/4 rounded bg-[#E9DCCB]" />
          <div className="mt-3 h-4 w-1/2 rounded bg-[#E9DCCB]" />
        </div>
      ))}
    </div>
  );
}

function getResponsePage(response) {
  const data = response.data;
  if (!Array.isArray(data?.products)) {
    throw new Error("The products API returned an invalid response.");
  }
  return {
    products: data.products.map(mapProduct),
    currentPage: Number(data.pagination?.page ?? data.currentPage ?? 1),
    totalProducts: data.pagination?.total ?? data.totalProducts ?? null,
    hasMore:
      typeof data.hasMore === "boolean"
        ? data.hasMore
        : typeof data.pagination?.hasMore === "boolean"
          ? data.pagination.hasMore
          : data.products.length === PAGE_SIZE,
  };
}

function normalizeFacets(data) {
  const price = data?.priceRange || {};
  return {
    priceRange: {
      min: Number(price.min ?? 0),
      max: Number(price.max ?? 0),
    },
    categories: Array.isArray(data?.categories) ? data.categories : [],
    subcategories: Array.isArray(data?.subcategories) ? data.subcategories : [],
    nestedSubcategories: Array.isArray(data?.nestedSubcategories)
      ? data.nestedSubcategories
      : [],
    availability: data?.availability || {},
    badges: Array.isArray(data?.badges) ? data.badges : [],
  };
}

export default function ShopPageContent({ scope = null, emptyState = null }) {
  const shouldReduceMotion = useReducedMotionPreference();
  const categoryId = scope?.categoryId || null;
  const subcategoryId = scope?.subcategoryId || null;
  const nestedSubcategoryId = scope?.nestedSubcategoryId || null;
  const isScoped = Boolean(categoryId);
  const filterScope = subcategoryId
    ? "subcategory"
    : categoryId
      ? "category"
      : "shop";
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // On the global Shop page the URL is the single source of truth for the
  // applied filters and the sort order. Scoped category pages keep local state
  // because their own URL carries the subcategory/nested selection.
  const searchKey = searchParams.toString();
  const urlState = useMemo(
    () => parseShopSearchParams(new URLSearchParams(searchKey)),
    [searchKey],
  );
  const [localFilters, setLocalFilters] = useState(createDefaultFilters);
  const [localSort, setLocalSort] = useState(DEFAULT_SORT);
  const appliedFilters = isScoped ? localFilters : urlState.filters;
  const sort = isScoped ? localSort : urlState.sort;
  const [products, setProducts] = useState([]);
  const [totalProducts, setTotalProducts] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [requestError, setRequestError] = useState(null);
  const [retryVersion, setRetryVersion] = useState(0);
  const [facets, setFacets] = useState(null);
  const [facetsStatus, setFacetsStatus] = useState("loading");
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState(createDefaultFilters);
  const [sortOpen, setSortOpen] = useState(false);
  const [loadedQueryKey, setLoadedQueryKey] = useState("");
  const sentinelRef = useRef(null);
  const filterButtonRef = useRef(null);
  const sortButtonRef = useRef(null);
  const generationRef = useRef(0);
  const requestControllerRef = useRef(null);
  const requestInFlightRef = useRef(false);
  const currentPageRef = useRef(0);
  const hasMoreRef = useRef(true);
  const activeRequestKeyRef = useRef("");

  const filtersKey = getFiltersKey(appliedFilters);
  const scopeKey = `${categoryId || ""}\u0000${subcategoryId || ""}\u0000${nestedSubcategoryId || ""}`;
  const queryKey = `${scopeKey}\u0000${filtersKey}\u0000${sort}`;

  // Global Shop only: do not query with hierarchy ids from the URL until they
  // have been checked against the facets (unknown / contradictory ids are
  // repaired first), so a stale link never triggers a rejected request.
  const hasHierarchyFilter =
    appliedFilters.categoryIds.length > 0 ||
    appliedFilters.subcategoryIds.length > 0 ||
    appliedFilters.nestedSubcategoryIds.length > 0;
  const holdProductRequest =
    !isScoped &&
    hasHierarchyFilter &&
    ((facetsStatus === "loading" && !facets) ||
      (facetsStatus === "ready" &&
        facets &&
        getFiltersKey(sanitizeFilters(appliedFilters, facets)) !== filtersKey));

  const loadFacets = useCallback(async () => {
    setFacetsStatus("loading");
    try {
      const params = new URLSearchParams();
      if (categoryId) params.set("category_id", categoryId);
      if (subcategoryId) params.set("subcategory_id", subcategoryId);
      if (nestedSubcategoryId) {
        params.set("nested_subcategory_id", nestedSubcategoryId);
      }
      const query = params.toString();
      const response = await apiRequest(
        `products/filters${query ? `?${query}` : ""}`,
        {
          cache: "no-store",
        },
      );
      if (!response.data?.priceRange) {
        throw new Error("The product filters API returned invalid data.");
      }
      setFacets(normalizeFacets(response.data));
      setFacetsStatus("ready");
    } catch {
      setFacetsStatus("error");
    }
  }, [categoryId, subcategoryId, nestedSubcategoryId]);

  useEffect(() => {
    const timer = window.setTimeout(loadFacets, 0);
    return () => window.clearTimeout(timer);
  }, [loadFacets]);

  useEffect(() => {
    if (holdProductRequest) return undefined;
    const generation = generationRef.current + 1;
    generationRef.current = generation;
    requestControllerRef.current?.abort();

    const controller = new AbortController();
    requestControllerRef.current = controller;
    activeRequestKeyRef.current = queryKey;
    requestInFlightRef.current = true;
    currentPageRef.current = 0;
    hasMoreRef.current = true;

    const timer = window.setTimeout(async () => {
      setProducts([]);
      setTotalProducts(null);
      setHasMore(true);
      setInitialLoading(true);
      setLoadingMore(false);
      setRequestError(null);
      try {
        const response = await apiRequest(
          buildProductsPath(appliedFilters, sort, 1, {
            categoryId,
            subcategoryId,
            nestedSubcategoryId,
          }),
          { cache: "no-store", signal: controller.signal },
        );
        const result = getResponsePage(response);
        if (generation !== generationRef.current) return;

        setProducts(mergeUniqueProducts([], result.products));
        setLoadedQueryKey(queryKey);
        currentPageRef.current = result.currentPage;
        hasMoreRef.current = result.hasMore;
        setTotalProducts(
          result.totalProducts == null ? null : Number(result.totalProducts),
        );
        setHasMore(result.hasMore);
      } catch (error) {
        if (generation === generationRef.current && !controller.signal.aborted) {
          setRequestError({
            type: "initial",
            message: error.message || "Products are unavailable right now.",
          });
        }
      } finally {
        if (generation === generationRef.current) {
          requestInFlightRef.current = false;
          requestControllerRef.current = null;
          setInitialLoading(false);
        }
      }
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
      requestInFlightRef.current = false;
    };
  }, [
    appliedFilters,
    categoryId,
    holdProductRequest,
    nestedSubcategoryId,
    queryKey,
    retryVersion,
    sort,
    subcategoryId,
  ]);

  const loadMore = useCallback(async () => {
    const generation = generationRef.current;
    if (
      requestInFlightRef.current ||
      !hasMoreRef.current ||
      activeRequestKeyRef.current !== queryKey
    ) {
      return;
    }

    requestInFlightRef.current = true;
    setLoadingMore(true);
    setRequestError(null);
    const controller = new AbortController();
    requestControllerRef.current = controller;
    const nextPage = currentPageRef.current + 1;

    try {
      const response = await apiRequest(
        buildProductsPath(appliedFilters, sort, nextPage, {
          categoryId,
          subcategoryId,
          nestedSubcategoryId,
        }),
        { cache: "no-store", signal: controller.signal },
      );
      const result = getResponsePage(response);
      if (generation !== generationRef.current) return;

      setProducts((currentProducts) =>
        mergeUniqueProducts(currentProducts, result.products),
      );
      currentPageRef.current = result.currentPage;
      hasMoreRef.current = result.hasMore;
      setHasMore(result.hasMore);
      setTotalProducts((currentTotal) =>
        result.totalProducts == null
          ? currentTotal
          : Number(result.totalProducts),
      );
    } catch (error) {
      if (generation === generationRef.current && !controller.signal.aborted) {
        setRequestError({
          type: "more",
          message: error.message || "More products could not be loaded.",
        });
      }
    } finally {
      if (generation === generationRef.current) {
        requestInFlightRef.current = false;
        requestControllerRef.current = null;
        setLoadingMore(false);
      }
    }
  }, [
    appliedFilters,
    categoryId,
    nestedSubcategoryId,
    queryKey,
    sort,
    subcategoryId,
  ]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (
      !sentinel ||
      loadedQueryKey !== queryKey ||
      initialLoading ||
      loadingMore ||
      requestError ||
      !hasMore
    ) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadMore();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    hasMore,
    initialLoading,
    loadMore,
    loadedQueryKey,
    loadingMore,
    queryKey,
    requestError,
  ]);

  const navigateShop = useCallback(
    (nextFilters, nextSort, { replace = false } = {}) => {
      const query = buildShopQueryString(nextFilters, nextSort);
      const href = query ? `${pathname}?${query}` : pathname;
      if (replace) router.replace(href, { scroll: false });
      else router.push(href, { scroll: false });
    },
    [pathname, router],
  );

  // Hand-edited or stale URLs: drop unknown ids and anything that contradicts
  // the category > subcategory > nested hierarchy. Runs only when something
  // actually changes, so it cannot loop.
  useEffect(() => {
    if (isScoped || facetsStatus !== "ready" || !facets) return;
    const clean = sanitizeFilters(urlState.filters, facets);
    if (getFiltersKey(clean) !== getFiltersKey(urlState.filters)) {
      navigateShop(clean, urlState.sort, { replace: true });
    }
  }, [facets, facetsStatus, isScoped, navigateShop, urlState]);

  const openFilters = () => {
    setDraftFilters(normalizeFilters(appliedFilters));
    setFilterOpen(true);
  };

  const applyFilters = (nextFilters) => {
    const normalized = normalizeFilters(nextFilters);
    if (isScoped) setLocalFilters(normalized);
    else navigateShop(normalized, sort);
  };

  const changeSort = (nextSort) => {
    if (isScoped) setLocalSort(nextSort);
    else navigateShop(appliedFilters, nextSort);
  };

  const clearAllFilters = () => {
    if (isScoped) setLocalFilters(createDefaultFilters());
    else navigateShop(createDefaultFilters(), sort);
    setDraftFilters(createDefaultFilters());
  };

  const retryRequest = () => {
    if (requestError?.type === "more") {
      loadMore();
    } else {
      setRetryVersion((version) => version + 1);
    }
  };

  const activeFilterCount = countActiveFilters(appliedFilters);
  const hasActiveFilters =
    activeFilterCount > 0 || sort !== DEFAULT_SORT;
  const selectedSortLabel =
    SORT_OPTIONS.find((option) => option.value === sort)?.label ||
    "Default";
  const resultCount =
    totalProducts === null
      ? `${products.length} PRODUCTS`
      : `SHOWING ${products.length} OF ${totalProducts} ${
          totalProducts === 1 ? "PRODUCT" : "PRODUCTS"
        }`;
  const productCards = products.map((product, index) => (
    <ProductCard
      key={product.id}
      product={product}
      priority={index === 0}
      shouldReduceMotion={isScoped && shouldReduceMotion}
    />
  ));
  const productGridClassName = isScoped
    ? "grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4"
    : "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4";

  return (
    <div
      className={
        isScoped
          ? "text-[#21130D]"
          : "min-h-dvh bg-[#FCF8F2] text-[#21130D]"
      }
    >
      {!isScoped && (
        <header className="border-b border-[#E5D8C8] bg-[#F5EBDD]">
          <div className="mx-auto max-w-[1600px] px-5 pb-10 pt-8 sm:px-8 sm:pb-14 sm:pt-10 lg:px-12 lg:pb-16">
            <nav
              aria-label="Breadcrumb"
              className="mb-7 flex items-center gap-2 font-sans text-[9px] font-semibold tracking-[0.16em] text-[#9A8B7E]"
            >
              <Link href="/" className="transition-colors hover:text-[#C99524]">
                HOME
              </Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="text-[#6B5A4E]">
                SHOP
              </span>
            </nav>
            <p className="mb-3 font-sans text-[10px] font-bold tracking-[0.3em] text-[#C99524]">
              THE SHRINGAR COLLECTION
            </p>
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="font-product font-medium text-4xl leading-[0.95] tracking-[-0.03em] sm:text-5xl lg:text-6xl">
                  Discover Our{" "}
                  <span className="italic text-[#C99524]">Collection</span>
                </h1>
                <p className="mt-4 max-w-2xl font-sans text-sm leading-6 text-[#6B5A4E] sm:text-base sm:leading-7">
                  Explore our carefully curated collection of jewellery,
                  accessories, cosmetics and everyday essentials.
                </p>
              </div>
              {totalProducts !== null && (
                <p className="shrink-0 font-sans text-[10px] font-semibold tracking-[0.16em] text-[#8F7D70]">
                  {totalProducts}{" "}
                  {totalProducts === 1 ? "PRODUCT" : "PRODUCTS"}
                </p>
              )}
            </div>
          </div>
        </header>
      )}

      <section
        className={
          isScoped
            ? "pt-5 sm:pt-7"
            : "mx-auto max-w-[1600px] px-5 pb-16 pt-7 sm:px-8 sm:pb-20 sm:pt-9 lg:px-12"
        }
      >
        <div className="mb-7 border-b border-[#E5D8C8] pb-5 sm:mb-8">
          <p
            aria-live="polite"
            className="mb-3 font-sans text-[10px] font-semibold tracking-[0.12em] text-[#8F7D70] md:hidden"
          >
            {resultCount}
          </p>
          <div className="flex items-center justify-between gap-3">
            <div
              className={`flex min-w-0 items-center gap-2 ${
                activeFilterCount > 0
                  ? "flex-none"
                  : "flex-1 md:flex-none"
              }`}
            >
              <button
                ref={filterButtonRef}
                type="button"
                onClick={openFilters}
                aria-haspopup="dialog"
                className={`flex h-11 items-center justify-center gap-2 rounded-control border border-[#D9C9B8] bg-[#FCF8F2] font-sans text-[10px] font-bold tracking-[0.14em] text-[#21130D] transition-colors hover:border-[#C99524] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40 ${
                  activeFilterCount > 0
                    ? "flex-none px-2.5 md:px-4"
                    : "flex-1 px-4 md:flex-none"
                }`}
              >
                <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
                FILTERS
                {activeFilterCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C99524] px-1 font-sans text-[10px] font-bold text-[#21130D]">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="shrink-0 whitespace-nowrap font-sans text-xs text-[#6B5A4E] underline decoration-[#9A8B7E] underline-offset-4 transition-colors hover:text-[#21130D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40"
                >
                  Clear All
                </button>
              )}
            </div>

            <p
              aria-live="polite"
              className="ml-auto hidden font-sans text-[10px] font-semibold tracking-[0.12em] text-[#8F7D70] md:block"
            >
              {resultCount}
            </p>

            <div className="min-w-0 flex-1 md:flex-none">
              <SortPanel
                open={sortOpen}
                onClose={() => setSortOpen(false)}
                options={SORT_OPTIONS}
                value={sort}
                onChange={changeSort}
                onClearAll={() => changeSort(DEFAULT_SORT)}
                restoreFocusRef={sortButtonRef}
              >
                <button
                  ref={sortButtonRef}
                  type="button"
                  onClick={() => setSortOpen((current) => !current)}
                  aria-haspopup="dialog"
                  aria-expanded={sortOpen}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-control border border-[#D9C9B8] bg-[#FCF8F2] px-3 font-sans text-[10px] font-bold tracking-[0.14em] text-[#21130D] transition-colors hover:border-[#C99524] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40 md:w-auto md:px-4"
                >
                  <ArrowUpDown aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 truncate">
                    <span className="hidden sm:inline">SORT BY · </span>
                    {selectedSortLabel}
                  </span>
                </button>
              </SortPanel>
            </div>
          </div>
        </div>

        {initialLoading ? (
          <ProductGridSkeleton categoryLayout={isScoped} />
        ) : requestError?.type === "initial" ? (
          <div
            role="alert"
            className="flex flex-col items-center py-16 text-center"
          >
            <p className="font-sans text-sm text-[#6B5A4E]">
              Products are unavailable right now. Please try again.
            </p>
            <button
              type="button"
              onClick={retryRequest}
              className="mt-4 rounded-action bg-[#21130D] px-5 py-3 font-sans text-[10px] font-bold tracking-[0.14em] text-[#F5EBDD] transition-colors hover:bg-[#C99524] hover:text-[#21130D]"
            >
              RETRY
            </button>
          </div>
        ) : products.length === 0 ? (
          isScoped && !hasActiveFilters ? (
            (emptyState ?? <CategoryEmptyState />)
          ) : (
            <div
              role="status"
              className="flex flex-col items-center py-16 text-center"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#D9C9B8] bg-[#F5EBDD]">
                <Image
                  src="/logo/sgs-logo.png"
                  alt=""
                  width={40}
                  height={40}
                  className="h-10 w-10 object-contain"
                />
              </div>
              <h2 className="mt-5 font-heading text-3xl text-[#21130D]">
                No products found.
              </h2>
              <p className="mt-2 max-w-md font-sans text-sm leading-6 text-[#6B5A4E]">
                Try adjusting your filters or browse another category to
                explore more of our collection.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-5 font-sans text-[10px] font-bold tracking-[0.14em] text-[#8F6410] underline decoration-[#C99524] underline-offset-4"
                >
                  CLEAR FILTERS
                </button>
              )}
            </div>
          )
        ) : (
          <>
            {isScoped ? (
              <motion.div
                initial={shouldReduceMotion ? false : "hidden"}
                whileInView="visible"
                viewport={{ once: true, amount: 0.08 }}
                variants={{
                  hidden: {},
                  visible: {
                    transition: {
                      staggerChildren: shouldReduceMotion ? 0 : 0.08,
                    },
                  },
                }}
                className={productGridClassName}
              >
                {productCards}
              </motion.div>
            ) : (
              <div className={productGridClassName}>{productCards}</div>
            )}

            {requestError?.type === "more" ? (
              <div role="alert" className="py-8 text-center">
                <p className="font-sans text-sm text-[#6B5A4E]">
                  More products could not be loaded. Please try again.
                </p>
                <button
                  type="button"
                  onClick={retryRequest}
                  className="mt-3 font-sans text-[10px] font-bold tracking-[0.14em] text-[#8F6410] underline decoration-[#C99524] underline-offset-4"
                >
                  RETRY
                </button>
              </div>
            ) : loadingMore ? (
              <div className="flex justify-center py-8">
                <SparkleLoader
                  size="small"
                  showText
                  text="Discovering more products..."
                />
              </div>
            ) : hasMore ? (
              <div
                ref={sentinelRef}
                aria-hidden="true"
                className="h-2 w-full"
              />
            ) : (
              <p className="py-8 text-center font-sans text-xs text-[#8F7D70]">
                You&apos;ve explored our entire collection.
              </p>
            )}
          </>
        )}
      </section>

      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={applyFilters}
        draft={draftFilters}
        setDraft={setDraftFilters}
        facets={facets}
        facetsStatus={facetsStatus}
        onRetryFacets={loadFacets}
        restoreFocusRef={filterButtonRef}
        filterScope={filterScope}
      />
    </div>
  );
}
