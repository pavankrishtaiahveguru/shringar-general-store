"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import CategoryProducts from "./CategoryProducts";
import SubcategoryNav from "./SubcategoryNav";

export default function CategoryProductSection({
  category,
  initialSubcategorySlug = null,
}) {
  const [selectedSubcategorySlug, setSelectedSubcategorySlug] = useState(
    initialSubcategorySlug,
  );
  const pathname = usePathname();
  const router = useRouter();
  const selectedSubcategory =
    category.subcategories.find(
      (subcategory) => subcategory.slug === selectedSubcategorySlug,
    ) || null;
  const visibleProducts = selectedSubcategory
    ? category.products.filter(
        (product) => product.subcategory === selectedSubcategory.name,
      )
    : category.products;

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
        category={category}
        selectedSubcategory={selectedSubcategory}
        onSelect={selectSubcategory}
      />
      <CategoryProducts
        category={category}
        products={visibleProducts}
        selectedSubcategory={selectedSubcategory}
      />
    </>
  );
}
