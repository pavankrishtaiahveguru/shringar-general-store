"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import useOverlayDialog from "@/hooks/useOverlayDialog";
import {
  AVAILABILITY_OPTIONS,
  BADGE_OPTIONS,
  clearNestedFilters,
  createDefaultFilters,
  toggleCategoryFilter,
  toggleNestedFilter,
  toggleSubcategoryFilter,
} from "@/lib/shopFilters";
import PriceRangeFilter from "./PriceRangeFilter";

function toggleValue(list, value) {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

function FilterSection({ title, id, defaultOpen = false, children }) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const contentId = `filter-section-${id}`;

  return (
    <div className="border-b border-[#E5D8C8] py-1">
      <h3>
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          aria-controls={contentId}
          className="flex w-full items-center justify-between gap-3 py-3 font-sans text-[11px] font-bold tracking-[0.16em] text-[#21130D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40"
        >
          {title}
          <ChevronDown
            aria-hidden="true"
            className={`h-4 w-4 shrink-0 text-[#8F7D70] transition-transform duration-200 ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={contentId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="pb-4 pt-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterCheckbox({ checked, onChange, label, count, disabled = false }) {
  return (
    <label
      className={`flex items-center gap-3 py-2 font-sans text-sm ${
        disabled
          ? "cursor-not-allowed text-[#B0A296]"
          : "cursor-pointer text-[#4A3A30]"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="h-4 w-4 shrink-0 cursor-pointer rounded-[3px] border-[#C9B7A4] accent-[#C99524] disabled:cursor-not-allowed"
      />
      <span className="flex-1">{label}</span>
      {typeof count === "number" && (
        <span className="text-[11px] tabular-nums text-[#9A8B7E]">{count}</span>
      )}
    </label>
  );
}

export default function FilterDrawer({
  open,
  onClose,
  onApply,
  draft,
  setDraft,
  facets,
  facetsStatus,
  onRetryFacets,
  restoreFocusRef,
  filterScope = "shop",
}) {
  const panelRef = useRef(null);
  const handleClose = useCallback(() => onClose(), [onClose]);

  useOverlayDialog({
    open,
    onClose: handleClose,
    panelRef,
    restoreFocusRef,
  });

  const categories = facets?.categories || [];
  const subcategories = facets?.subcategories || [];
  const nestedSubcategories = facets?.nestedSubcategories || [];
  const priceRange = facets?.priceRange || { min: 0, max: 0 };
  const badgeCounts = new Map(
    (facets?.badges || []).map((badge) => [badge.value, badge.count]),
  );
  const availabilityCounts = facets?.availability || {};

  const clearAll = () => setDraft(createDefaultFilters());

  const applyFilters = (event) => {
    event.preventDefault();
    onApply(draft);
    handleClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="filter-backdrop"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            className="fixed inset-0 z-[70] bg-[#21130D]/45"
          />
          <motion.aside
            key="filter-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Filter products"
            tabIndex={-1}
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-y-0 left-0 z-[75] flex h-dvh w-full max-w-[23rem] flex-col border-r border-[#E5D8C8] bg-[#FCF8F2] shadow-[12px_0_40px_rgba(33,19,13,0.18)] outline-none"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#E5D8C8] px-5 py-4">
              <p className="font-sans text-[11px] font-bold tracking-[0.2em] text-[#21130D]">
                FILTERS
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={clearAll}
                  className="font-sans text-xs text-[#6B5A4E] underline decoration-[#9A8B7E] underline-offset-4 transition-colors hover:text-[#21130D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close filters"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5D8C8] text-[#6B5A4E] transition-colors hover:border-[#C99524] hover:text-[#21130D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>

            <form
              onSubmit={applyFilters}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-1">
                {facetsStatus === "error" ? (
                  <div role="alert" className="py-8 text-center">
                    <p className="font-sans text-sm leading-6 text-[#6B5A4E]">
                      Filter options are unavailable right now.
                    </p>
                    <button
                      type="button"
                      onClick={onRetryFacets}
                      className="mt-3 font-sans text-[10px] font-bold tracking-[0.14em] text-[#8F6410] underline decoration-[#C99524] underline-offset-4"
                    >
                      RETRY
                    </button>
                  </div>
                ) : (
                  <>
                    <FilterSection title="PRICE" id="price" defaultOpen>
                      {facetsStatus === "loading" ? (
                        <p className="font-sans text-xs text-[#8F7D70]">
                          Loading price range...
                        </p>
                      ) : (
                        <PriceRangeFilter
                          boundMin={priceRange.min}
                          boundMax={priceRange.max}
                          minValue={draft.minPrice}
                          maxValue={draft.maxPrice}
                          onChange={(next) =>
                            setDraft((current) => ({ ...current, ...next }))
                          }
                        />
                      )}
                    </FilterSection>

                    {filterScope === "shop" && (
                      <FilterSection
                        title="CATEGORY"
                        id="category"
                        defaultOpen
                      >
                        {facetsStatus === "loading" && !categories.length ? (
                          <p className="font-sans text-xs text-[#8F7D70]">
                            Loading categories...
                          </p>
                        ) : categories.length === 0 ? (
                          <p className="font-sans text-xs text-[#8F7D70]">
                            No categories available.
                          </p>
                        ) : (
                          <div className="max-h-72 overflow-y-auto pr-1">
                            {categories.map((category) => {
                              const children = subcategories.filter(
                                (subcategory) =>
                                  subcategory.category_id === category.id,
                              );
                              return (
                                <div key={category.id} className="mb-1">
                                  <FilterCheckbox
                                    checked={draft.categoryIds.includes(
                                      category.id,
                                    )}
                                    onChange={() =>
                                      setDraft((current) =>
                                        toggleCategoryFilter(
                                          current,
                                          category.id,
                                          facets,
                                        ),
                                      )
                                    }
                                    label={category.name}
                                    count={category.products_count}
                                  />
                                  {children.length > 0 && (
                                    <div className="ml-6 border-l border-[#EDE2D5] pl-3">
                                      {children.map((subcategory) => {
                                        const styles = nestedSubcategories.filter(
                                          (item) =>
                                            item.subcategory_id ===
                                            subcategory.id,
                                        );
                                        const selected =
                                          draft.subcategoryIds.includes(
                                            subcategory.id,
                                          );
                                        return (
                                          <div key={subcategory.id}>
                                            <FilterCheckbox
                                              checked={selected}
                                              onChange={() =>
                                                setDraft((current) =>
                                                  toggleSubcategoryFilter(
                                                    current,
                                                    subcategory.id,
                                                    facets,
                                                  ),
                                                )
                                              }
                                              label={subcategory.name}
                                              count={subcategory.products_count}
                                            />
                                            {selected && styles.length > 0 && (
                                              <div
                                                role="group"
                                                aria-label={`${subcategory.name} styles`}
                                                className="ml-6 border-l border-[#EDE2D5] pl-3"
                                              >
                                                {styles.map((style) => (
                                                  <FilterCheckbox
                                                    key={style.id}
                                                    checked={draft.nestedSubcategoryIds.includes(
                                                      style.id,
                                                    )}
                                                    onChange={() =>
                                                      setDraft((current) =>
                                                        toggleNestedFilter(
                                                          current,
                                                          style.id,
                                                          facets,
                                                        ),
                                                      )
                                                    }
                                                    label={style.name}
                                                    count={style.products_count}
                                                  />
                                                ))}
                                                {styles.some((style) =>
                                                  draft.nestedSubcategoryIds.includes(
                                                    style.id,
                                                  ),
                                                ) && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setDraft((current) =>
                                                        clearNestedFilters(
                                                          current,
                                                        ),
                                                      )
                                                    }
                                                    className="py-1 font-sans text-[11px] text-[#6B5A4E] underline decoration-[#9A8B7E] underline-offset-4 transition-colors hover:text-[#21130D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40"
                                                  >
                                                    Clear styles
                                                  </button>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </FilterSection>
                    )}

                    {filterScope === "category" && (
                      <FilterSection
                        title="SUBCATEGORY"
                        id="subcategory"
                        defaultOpen
                      >
                        {facetsStatus === "loading" && !subcategories.length ? (
                          <p className="font-sans text-xs text-[#8F7D70]">
                            Loading collections...
                          </p>
                        ) : subcategories.length === 0 ? (
                          <p className="font-sans text-xs text-[#8F7D70]">
                            No collections available.
                          </p>
                        ) : (
                          <div className="max-h-72 overflow-y-auto pr-1">
                            {subcategories.map((subcategory) => (
                              <FilterCheckbox
                                key={subcategory.id}
                                checked={draft.subcategoryIds.includes(
                                  subcategory.id,
                                )}
                                onChange={() =>
                                  setDraft((current) => ({
                                    ...current,
                                    subcategoryIds: toggleValue(
                                      current.subcategoryIds,
                                      subcategory.id,
                                    ),
                                  }))
                                }
                                label={subcategory.name}
                                count={subcategory.products_count}
                              />
                            ))}
                          </div>
                        )}
                      </FilterSection>
                    )}

                    <FilterSection title="AVAILABILITY" id="availability">
                      {AVAILABILITY_OPTIONS.map((option) => (
                        <FilterCheckbox
                          key={option.value}
                          checked={draft.availability.includes(option.value)}
                          onChange={() =>
                            setDraft((current) => ({
                              ...current,
                              availability: toggleValue(
                                current.availability,
                                option.value,
                              ),
                            }))
                          }
                          label={option.label}
                          count={availabilityCounts[option.value]}
                          disabled={option.value === "out_of_stock"}
                        />
                      ))}
                      <p className="mt-1 font-sans text-[11px] leading-5 text-[#9A8B7E]">
                        Out-of-stock pieces are hidden in the storefront.
                      </p>
                    </FilterSection>

                    <FilterSection title="PRODUCT BADGE" id="badge">
                      {BADGE_OPTIONS.map((option) => (
                        <FilterCheckbox
                          key={option.value}
                          checked={draft.badges.includes(option.value)}
                          onChange={() =>
                            setDraft((current) => ({
                              ...current,
                              badges: toggleValue(
                                current.badges,
                                option.value,
                              ),
                            }))
                          }
                          label={option.label}
                          count={badgeCounts.get(option.value)}
                        />
                      ))}
                    </FilterSection>
                  </>
                )}
              </div>

              <div className="shrink-0 border-t border-[#E5D8C8] bg-[#FCF8F2] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
                <button
                  type="submit"
                  disabled={facetsStatus === "error"}
                  className="h-11 w-full rounded-action bg-[#21130D] font-sans text-[10px] font-bold tracking-[0.14em] text-[#F5EBDD] transition-colors hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  APPLY FILTERS
                </button>
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
