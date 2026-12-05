"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import CategoryProducts from "./CategoryProducts";
import SubcategoryNav from "./SubcategoryNav";

export default function CategoryProductSection({
  category,
  products = [],
  initialSubcategorySlug = null,
}) {
  const [selectedSubcategorySlug, setSelectedSubcategorySlug] = useState(
    initialSubcategorySlug,
  );
  const pathname = usePathname();
  const router = useRouter();
  const subcategories = [
    { id: "all", name: "All", slug: null },
    ...category.subcategories,
  ];
  const activeSubcategory =
    subcategories.find(
      (subcategory) => subcategory.slug === selectedSubcategorySlug,
    ) || subcategories[0];
  const selectedSubcategory = activeSubcategory.slug
    ? activeSubcategory
    : null;
  const visibleProducts = selectedSubcategory
    ? products.filter(
        (product) => product.subcategorySlug === selectedSubcategory.slug,
      )
    : products;

  const selectSubcategory = (slug) => {
    setSelectedSubcategorySlug(slug);

    const url = new URL(window.location.href);
    if (slug) {
      url.searchParams.set("subcategory", slug);
    } else {
      url.searchParams.delete("subcategory");
    }

    router.replace(`${pathname}${url.search}${url.hash}`, { scroll: false });
  };

  return (
    <>
      <SubcategoryNav
        subcategories={subcategories}
        activeSubcategory={activeSubcategory}
        onSubcategoryChange={selectSubcategory}
      />
      <CategoryProducts
        category={category}
        products={visibleProducts}
        selectedSubcategory={selectedSubcategory}
      />
    </>
  );
}
