import { notFound } from "next/navigation";
import CategoryHero from "@/components/category/CategoryHero";
import CategoryProductSection from "@/components/category/CategoryProductSection";
import CategoryIntroduction from "@/components/category/CategoryIntroduction";
import CategoryBreadcrumb from "@/components/category/CategoryBreadcrumb";
import categories, { getCategoryBySlug } from "@/data/categories";

export function generateStaticParams() {
  return Object.keys(categories).map((slug) => ({ slug }));
}

export default async function CategoryPage({ params, searchParams }) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const requestedSubcategory = Array.isArray(
    resolvedSearchParams?.subcategory,
  )
    ? resolvedSearchParams.subcategory[0]
    : resolvedSearchParams?.subcategory;
  const initialSubcategorySlug = category.subcategories.some(
    (subcategory) => subcategory.slug === requestedSubcategory,
  )
    ? requestedSubcategory
    : null;

  return (
    <>
      <CategoryHero category={category} banners={category.banners} />
      <CategoryBreadcrumb category={category} />
      <CategoryIntroduction category={category} />
      <CategoryProductSection
        key={`${category.slug}-${initialSubcategorySlug || "all"}`}
        category={category}
        initialSubcategorySlug={initialSubcategorySlug}
      />
    </>
  );
}
