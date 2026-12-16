"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import SparkleLoader from "@/components/common/SparkleLoader";
import { apiRequest } from "@/lib/apiClient";
import {
  MIN_QUERY_LENGTH,
  SUGGESTION_LIMIT,
  createProductSearcher,
  normalizeQuery,
  productHref,
} from "@/lib/productSearch.mjs";

const IDLE = { status: "idle", query: "", results: [] };

function formatPrice(price) {
  return `₹${price.toLocaleString("en-IN")}`;
}

async function fetchProducts(query, signal) {
  const response = await apiRequest(
    `products/search?q=${encodeURIComponent(query)}&limit=${SUGGESTION_LIMIT}`,
    { cache: "no-store", signal },
  );
  if (!Array.isArray(response.data?.products)) {
    throw new Error("Incomplete search response.");
  }
  return response.data.products;
}

export default function SearchBox({ onClose }) {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef(null);
  const rootRef = useRef(null);
  const optionRefs = useRef([]);
  const [query, setQuery] = useState("");
  const [state, setState] = useState(IDLE);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [listOpen, setListOpen] = useState(true);

  const searcher = useMemo(
    () =>
      createProductSearcher({
        fetchProducts,
        onChange: (next) => {
          setState(next);
          setActiveIndex(-1);
        },
      }),
    [],
  );

  useEffect(() => {
    inputRef.current?.focus();
    return () => searcher.cancel();
  }, [searcher]);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setListOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const trimmed = normalizeQuery(query);
  const hasQuery = trimmed.length >= MIN_QUERY_LENGTH;
  const showPanel = listOpen && hasQuery;
  const { status, results } = state;

  const handleChange = (event) => {
    setQuery(event.target.value);
    setListOpen(true);
    searcher.search(event.target.value);
  };

  const clear = () => {
    setQuery("");
    searcher.search("");
    inputRef.current?.focus();
  };

  const move = (delta) => {
    if (!results.length) return;
    const next = (activeIndex + delta + results.length) % results.length;
    setActiveIndex(next);
    optionRefs.current[next]?.scrollIntoView({ block: "nearest" });
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setListOpen(true);
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const active = results[activeIndex];
    if (active) {
      // Click the real link so the page transition runs like any navigation.
      optionRefs.current[activeIndex]?.click();
      return;
    }
    if (!trimmed) return;
    onClose();
    router.push(`/products?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form
      ref={rootRef}
      onSubmit={handleSubmit}
      role="search"
      className="mx-auto w-full max-w-[900px] px-5 py-4"
    >
      <div className="relative w-full">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8B7E]" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
          }
          aria-label="Search products by name or SKU"
          autoComplete="off"
          value={query}
          onChange={handleChange}
          onFocus={() => setListOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search products by name or SKU..."
          className="h-12 w-full rounded-control border border-[#D9C9B8] bg-[#FCF8F2] pl-11 pr-12 font-sans text-sm text-[#21130D] outline-none placeholder:text-[#9A8B7E] focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
        />
        <div className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center">
          {status === "loading" || status === "debouncing" ? (
            <SparkleLoader size="small" text="Searching products" className="scale-[0.6]" />
          ) : query ? (
            <button
              type="button"
              onClick={clear}
              aria-label="Clear search"
              className="text-lg leading-none text-[#9A8B7E] hover:text-[#21130D]"
            >
              ×
            </button>
          ) : null}
        </div>

        <AnimatePresence>
          {showPanel && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-card border border-[#E5D8C8] bg-[#FCF8F2] shadow-[0_18px_40px_-18px_rgba(33,19,13,0.35)]"
            >
              {status === "success" && results.length > 0 && (
                <ul
                  id={listId}
                  role="listbox"
                  aria-label="Product suggestions"
                  className="max-h-[min(60dvh,26rem)] overflow-y-auto overscroll-contain py-1"
                >
                  {results.map((product, index) => (
                    <li
                      key={product.id}
                      id={`${listId}-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                    >
                      <Link
                        ref={(node) => {
                          optionRefs.current[index] = node;
                        }}
                        href={productHref(product)}
                        tabIndex={-1}
                        onClick={onClose}
                        onMouseEnter={() => setActiveIndex(index)}
                        className={`flex items-center gap-4 px-4 py-3 transition-colors ${
                          index === activeIndex ? "bg-[#F5EBDD]" : ""
                        }`}
                      >
                        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-control border border-[#E5D8C8] bg-[#F5EBDD]">
                          {product.image && (
                            <Image
                              src={product.image}
                              alt=""
                              fill
                              sizes="56px"
                              unoptimized={/^https?:\/\//i.test(product.image)}
                              className="object-cover"
                            />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-sans text-sm font-semibold text-[#21130D]">
                            {product.name}
                          </span>
                          {product.sku && (
                            <span className="block truncate font-sans text-xs text-[#8F7D70]">
                              SKU: {product.sku}
                            </span>
                          )}
                          <span className="block font-sans text-sm font-semibold text-[#8F6410]">
                            {formatPrice(product.price)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {status === "success" && results.length === 0 && (
                <p id={listId} role="status" className="px-4 py-6 text-center font-sans text-sm text-[#6B5A4E]">
                  No products found
                </p>
              )}
              {status === "error" && (
                <div id={listId} role="alert" className="px-4 py-6 text-center font-sans text-sm text-[#6B5A4E]">
                  <p>Search is unavailable right now.</p>
                  <button
                    type="button"
                    onClick={searcher.retry}
                    className="mt-2 text-[10px] font-bold tracking-[0.14em] text-[#8F6410] underline decoration-[#C99524] underline-offset-4"
                  >
                    RETRY
                  </button>
                </div>
              )}
              {(status === "loading" || status === "debouncing") && (
                <p id={listId} role="status" className="px-4 py-5 text-center font-sans text-xs text-[#8F7D70]">
                  Searching...
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}
