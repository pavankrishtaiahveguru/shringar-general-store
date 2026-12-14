export function getDisplayableProductSku(sku) {
  return typeof sku === "string" && /^[A-Z0-9]{5}$/.test(sku) ? sku : null;
}
