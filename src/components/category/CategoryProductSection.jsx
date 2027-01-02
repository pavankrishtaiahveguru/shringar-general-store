"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import CategoryProducts from "./CategoryProducts";
import SubcategoryNav from "./SubcategoryNav";
import NestedSubcategoryNav from "./NestedSubcategoryNav";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import {
  buildSelectionSearch,
  resolveCategorySelection,
  selectionScrollTarget,
} from "@/lib/categorySelection";

export default function CategoryProductSection({ category }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const shouldReduceMotion = useReducedMotionPreference();

  // The URL is the source of truth: deep links, refresh and back/forward all
  // restore the same selection, and invalid slugs are ignored.
  const { subcategory, nested } = useMemo(
    () => resolveCategorySelection(category, searchParams),
    [category, searchParams],
  );

  const subcategories = [
    { id: "all", name: "All", slug: null },
    ...category.subcategories,
  ];
  const activeSubcategory = subcategory || subcategories[0];
  const nestedSubcategories = subcategory?.nested_subcategories || [];

  const nestedRef = useRef(null);
  const productsRef = useRef(null);
  // Set only by a click, and used once. Renders, data loading, filtering and
  // back/forward leave it empty, so they never move the page.
  const pendingScroll = useRef(null);
  const selectionKey = `${subcategory?.slug || ""}/${nested?.slug || ""}`;

  const scrollToSection = useCallback(
    (target) => {
      const section = target === "nested" ? nestedRef : productsRef;
      section.current?.scrollIntoView({
        behavior: shouldReduceMotion ? "auto" : "smooth",
        block: "start",
      });
    },
    [shouldReduceMotion],
  );

  // The clicked selection is on screen only after the URL has updated.
  useEffect(() => {
    const pending = pendingScroll.current;
    if (pending?.key !== selectionKey) return;
    pendingScroll.current = null;
    scrollToSection(pending.target);
  }, [selectionKey, scrollToSection]);

  useEffect(() => {
    const cancel = () => {
      pendingScroll.current = null;
    };
    window.addEventListener("popstate", cancel);
    return () => window.removeEventListener("popstate", cancel);
  }, []);

  const select = ({ subcategorySlug = null, nestedSlug = null }, target) => {
    const key = `${subcategorySlug || ""}/${nestedSlug || ""}`;
    // Clicking the current choice changes nothing, so scroll straight away.
    if (key === selectionKey) {
      pendingScroll.current = null;
      scrollToSection(target);
    } else {
      pendingScroll.current = { key, target };
    }

    const search = buildSelectionSearch(window.location.search, {
      subcategorySlug,
      nestedSlug,
    });
    router.push(`${pathname}${search}${window.location.hash}`, {
      scroll: false,
    });
  };

  const selectSubcategory = (slug) =>
    select(
      { subcategorySlug: slug },
      selectionScrollTarget(category, { subcategorySlug: slug }),
    );

  // Any choice in the style row, including its ALL, goes on to the products.
  const selectNested = (slug) =>
    select(
      { subcategorySlug: subcategory?.slug || null, nestedSlug: slug },
      "products",
    );

  return (
    <>
      <SubcategoryNav
        subcategories={subcategories}
        activeSubcategory={activeSubcategory}
        onSubcategoryChange={selectSubcategory}
      />
      <NestedSubcategoryNav
        key={subcategory?.id || "none"}
        subcategory={subcategory}
        nestedSubcategories={nestedSubcategories}
        activeNested={nested}
        onSelect={selectNested}
        sectionRef={nestedRef}
      />
      <CategoryProducts
        key={`${subcategory?.slug || "all"}/${nested?.slug || "all"}`}
        category={category}
        selectedSubcategory={subcategory}
        selectedNestedSubcategory={nested}
        onClearNested={() => selectNested(null)}
        sectionRef={productsRef}
      />
    </>
  );
}
