// Dependency-free autocomplete logic: debounce, cancellation, stale-response
// protection. The UI supplies `fetchProducts(query, signal)`.

export const MIN_QUERY_LENGTH = 2;
export const DEBOUNCE_MS = 400;
export const CACHE_MAX_ENTRIES = 30;
export const CACHE_TTL_MS = 60_000;
export const SUGGESTION_LIMIT = 8;

export function normalizeQuery(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function mapSuggestion(product) {
  const image =
    product.images?.find((item) => item.is_primary)?.image_url ||
    product.images?.[0]?.image_url ||
    product.image ||
    null;
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    sku: product.sku || null,
    price: Number(product.price),
    image,
  };
}

export function productHref(suggestion) {
  return `/product/${encodeURIComponent(suggestion.slug)}`;
}

const IDLE = { status: "idle", query: "", results: [] };

export function createProductSearcher({
  fetchProducts,
  onChange,
  debounceMs = DEBOUNCE_MS,
  minLength = MIN_QUERY_LENGTH,
  cacheTtlMs = CACHE_TTL_MS,
  now = Date.now,
}) {
  // Bounded LRU keyed by normalized lowercase query. Only successful
  // responses are stored, and entries expire so inactive products don't linger.
  const cache = new Map();
  const cacheKey = (query) => query.toLowerCase();
  function readCache(query) {
    const key = cacheKey(query);
    const entry = cache.get(key);
    if (!entry) return null;
    if (now() - entry.at > cacheTtlMs) {
      cache.delete(key);
      return null;
    }
    cache.delete(key);
    cache.set(key, entry); // refresh LRU position
    return entry.results;
  }
  function writeCache(query, results) {
    const key = cacheKey(query);
    cache.delete(key);
    cache.set(key, { at: now(), results });
    while (cache.size > CACHE_MAX_ENTRIES) {
      cache.delete(cache.keys().next().value);
    }
  }

  let timer = null;
  let controller = null;
  let requestId = 0;
  let lastQuery = "";

  function cancelPending() {
    clearTimeout(timer);
    timer = null;
    controller?.abort();
    controller = null;
    requestId += 1;
  }

  async function run(query) {
    controller = new AbortController();
    const { signal } = controller;
    const id = ++requestId;
    onChange({ status: "loading", query, results: [] });
    try {
      const products = await fetchProducts(query, signal);
      if (id !== requestId || signal.aborted) return; // stale
      const results = products.slice(0, SUGGESTION_LIMIT).map(mapSuggestion);
      writeCache(query, results);
      onChange({ status: "success", query, results });
    } catch {
      if (id !== requestId || signal.aborted) return;
      onChange({ status: "error", query, results: [] });
    }
  }

  function search(rawQuery) {
    cancelPending();
    const query = normalizeQuery(rawQuery);
    lastQuery = query;
    if (query.length < minLength) {
      onChange(IDLE);
      return;
    }
    const cached = readCache(query);
    if (cached) {
      onChange({ status: "success", query, results: cached });
      return;
    }
    onChange({ status: "debouncing", query, results: [] });
    timer = setTimeout(() => run(query), debounceMs);
  }

  function retry() {
    if (lastQuery.length < minLength) return;
    cancelPending();
    run(lastQuery);
  }

  return { search, retry, cancel: cancelPending };
}
