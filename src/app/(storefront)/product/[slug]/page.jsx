import { notFound } from "next/navigation";
import ProductDetails from "@/components/product/ProductDetails";
import { apiRequest } from "@/lib/apiClient";
import { getProductBadge } from "@/utils/productBadge";

export default async function ProductPage({ params }) {
  const { slug } = await params;

  let product;
  try {
    const response = await apiRequest(
      `products/slug/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );
    const backendProduct = response.data.product;
    const category =
      typeof backendProduct.category === "string"
        ? backendProduct.category
        : backendProduct.category?.name || "";
    const images = Array.isArray(backendProduct.images)
      ? backendProduct.images
          .map((image) => image?.image_url)
          .filter(
            (imageUrl) =>
              typeof imageUrl === "string" && imageUrl.trim().length > 0,
          )
      : [];
    product = {
      ...backendProduct,
      category,
      originalPrice: backendProduct.original_price,
      badge: getProductBadge(backendProduct),
      image: images[0] || null,
      images,
      variants: (backendProduct.variants || [])
        .filter((variant) => variant.active !== false)
        .map((variant) => ({
          ...variant,
          stock: Number(variant.stock || 0),
        })),
    };
  } catch {
    product = null;
  }

  if (!product) {
    notFound();
  }

  return <ProductDetails key={product.id} product={product} />;
}
