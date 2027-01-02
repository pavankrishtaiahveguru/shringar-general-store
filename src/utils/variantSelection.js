import { getAvailableStock, getStockStatus } from "./productAvailability.js";

export function getVariantValue(variant) {
  return typeof variant === "string"
    ? variant
    : (variant?.size ?? variant?.variant_name ?? null);
}

// Status is always derived from the quantity; it is never stored or sent.
export function describeStock(item) {
  const available = getAvailableStock(item);
  return { available, status: getStockStatus(item) ?? "in_stock" };
}

export function stockMessage(item, audience = "customer") {
  const { available, status } = describeStock(item);
  const admin = audience === "admin";
  if (status === "out_of_stock") {
    return admin
      ? "Out of Stock – 0 available"
      : "Out of Stock – Currently unavailable.";
  }
  if (status === "low_stock") {
    return admin
      ? `Low Stock – Only ${available} left`
      : `Low Stock – Only ${available} left.`;
  }
  return admin
    ? `In Stock – ${available} available`
    : "In Stock – Available.";
}

// The additional variant the product page is showing. Null means the main
// product, which is the default and is not a variant record.
export function findSelectedVariant(variants, selectedId) {
  if (!Array.isArray(variants)) return null;
  return variants.find((variant) => variant.id === selectedId) ?? null;
}

export function clampQuantity(quantity, available) {
  const whole = Math.floor(Number(quantity));
  if (!Number.isFinite(whole) || whole < 1) return 1;
  return available > 0 ? Math.min(whole, available) : 1;
}
