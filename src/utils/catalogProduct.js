import { getProductBadge } from "@/utils/productBadge";
import {
  getAvailableStock,
  getProductStockStatus,
  getStockStatus,
} from "@/utils/productAvailability";

function getVariantValue(variant) {
  return typeof variant === "string"
    ? variant
    : variant?.size ?? variant?.variant_name ?? null;
}

function getFinitePrice(value) {
  if (value == null || value === "") return null;
  const price = Number(value);
  return Number.isFinite(price) && price >= 0 ? price : null;
}

export function createProductSnapshot(product, selectedVariant = null) {
  if (!product || typeof product !== "object") return null;

  const id = String(product.id || "");
  const slug = typeof product.slug === "string" ? product.slug : "";
  const name = typeof product.name === "string" ? product.name : "";
  const variant = Array.isArray(product.variants)
    ? product.variants.find(
        (candidate) => getVariantValue(candidate) === selectedVariant,
      )
    : null;
  const price =
    getFinitePrice(variant?.price) ?? getFinitePrice(product.price);

  if (!id || !slug || !name || price === null) {
    return null;
  }

  const firstImage = Array.isArray(product.images) ? product.images[0] : null;
  const image =
    (typeof product.image === "string" ? product.image : null) ||
    (typeof firstImage === "string" ? firstImage : firstImage?.image_url) ||
    null;
  const originalPrice =
    getFinitePrice(variant?.original_price ?? variant?.originalPrice) ??
    getFinitePrice(product.originalPrice ?? product.original_price);
  const category =
    typeof product.category === "string"
      ? product.category
      : product.category?.name || "";

  return {
    id,
    slug,
    name,
    price,
    originalPrice,
    image,
    category,
    subcategory:
      typeof product.subcategory === "string"
        ? product.subcategory
        : product.subcategory?.name || "",
    sku: variant?.sku || product.sku || null,
    variantId: variant?.id || null,
    variantName: selectedVariant,
    stock: getAvailableStock(variant || product),
    stockStatus: variant
      ? getStockStatus(variant)
      : getProductStockStatus(product),
    badge: getProductBadge(product),
    href: product.href || `/product/${encodeURIComponent(slug)}`,
  };
}

export function isValidProductSnapshot(snapshot, productId) {
  return (
    snapshot &&
    typeof snapshot === "object" &&
    snapshot.id === productId &&
    typeof snapshot.slug === "string" &&
    typeof snapshot.name === "string" &&
    typeof snapshot.price === "number" &&
    Number.isFinite(snapshot.price) &&
    snapshot.price >= 0
  );
}
