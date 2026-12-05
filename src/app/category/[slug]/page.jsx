import { notFound } from "next/navigation";
import CategoryHero from "@/components/category/CategoryHero";
import CategoryProductSection from "@/components/category/CategoryProductSection";
import CategoryIntroduction from "@/components/category/CategoryIntroduction";
import CategoryBreadcrumb from "@/components/category/CategoryBreadcrumb";
import { ApiError, apiRequest } from "@/lib/apiClient";

export const dynamic = "force-dynamic";

function getProductImage(product) {
  const primaryImage = product.images?.find((image) => image.is_primary);
  return (
    primaryImage?.image_url ||
    product.images?.[0]?.image_url ||
    null
  );
}

function getProductBadge(product) {
  return (
    product.badges?.[0] ||
    (product.bestseller && "BESTSELLER") ||
    (product.is_new && "NEW") ||
    (product.popular && "POPULAR") ||
    (product.featured && "FEATURED") ||
    (product.sale && "SALE") ||
    null
  );
}

export default async function CategoryPage({ params, searchParams }) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);

  let categoryResponse;
  try {
    categoryResponse = await apiRequest(
      `categories/slug/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }

  const category = categoryResponse.data?.category;
  if (!category?.id || !Array.isArray(category.subcategories)) {
    throw new Error("The category API returned incomplete category details.");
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

  const [productsResponse, bannerResponse] = await Promise.all([
    apiRequest(
      `products?category_id=${encodeURIComponent(category.id)}`,
      { cache: "no-store" },
    ),
    apiRequest(`banners/category/${encodeURIComponent(category.id)}`, {
      cache: "no-store",
    }),
  ]);

  const apiProducts = productsResponse.data?.products;
  const apiBanners = bannerResponse.data?.banners;
  if (!Array.isArray(apiProducts) || !Array.isArray(apiBanners)) {
    throw new Error("The category storefront APIs returned incomplete data.");
  }

  const products = apiProducts.map((product) => ({
    ...product,
    category: product.category?.name || category.name,
    subcategory: product.subcategory?.name || null,
    subcategorySlug: product.subcategory?.slug || null,
    image: getProductImage(product),
    originalPrice: product.original_price,
    badge: getProductBadge(product),
  }));
  const banners = apiBanners.map((banner) => ({
    id: banner.id,
    image: banner.desktop_image || category.image || "/images/hero-bg.png",
    mobileImage:
      banner.mobile_image ||
      banner.desktop_image ||
      category.image ||
      "/images/hero-bg.png",
    eyebrow: banner.eyebrow || category.eyebrow,
    title: banner.title || category.name,
    highlight: banner.highlight || "",
    description: banner.description || category.description,
  }));

  return (
    <>
      <CategoryHero category={category} banners={banners} />
      <CategoryBreadcrumb category={category} />
      <CategoryIntroduction category={category} />
      <CategoryProductSection
        key={`${category.slug}-${initialSubcategorySlug || "all"}`}
        category={category}
        products={products}
        initialSubcategorySlug={initialSubcategorySlug}
      />
    </>
  );
}
