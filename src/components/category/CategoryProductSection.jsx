"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import CategoryProducts from "./CategoryProducts";
import SubcategoryNav from "./SubcategoryNav";
import NestedSubcategoryNav from "./NestedSubcategoryNav";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import {
  buildSelectionSearch,
  resolveCategorySelection,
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

  const navigate = ({ subcategorySlug = null, nestedSlug = null }) => {
    const search = buildSelectionSearch(window.location.search, {
      subcategorySlug,
      nestedSlug,
    });
    router.push(`${pathname}${search}${window.location.hash}`, {
      scroll: false,
    });
  };

  const selectSubcategory = (slug) => navigate({ subcategorySlug: slug });

  const selectNested = (slug) => {
    navigate({ subcategorySlug: subcategory?.slug || null, nestedSlug: slug });
    if (slug) {
      document.getElementById("category-products")?.scrollIntoView({
        behavior: shouldReduceMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  };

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
      />
      <CategoryProducts
        key={`${subcategory?.slug || "all"}/${nested?.slug || "all"}`}
        category={category}
        selectedSubcategory={subcategory}
        selectedNestedSubcategory={nested}
        onClearNested={() => selectNested(null)}
      />
    </>
  );
}
