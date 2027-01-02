const DEFAULT_LOW_STOCK_THRESHOLD = 5;

export function getAvailableStock(item) {
  const stock = Number(item?.available_stock ?? item?.stock);
  return Number.isFinite(stock) ? Math.max(stock, 0) : 0;
}

export function getStockStatus(item) {
  const availableStock = getAvailableStock(item);
  if (availableStock === 0) return "out_of_stock";

  const configuredThreshold = Number(
    item?.low_stock_threshold ?? DEFAULT_LOW_STOCK_THRESHOLD,
  );
  const threshold = Number.isFinite(configuredThreshold)
    ? Math.max(configuredThreshold, 0)
    : DEFAULT_LOW_STOCK_THRESHOLD;

  return availableStock <= threshold ? "low_stock" : null;
}

// The main product's own stock. With variants, `available_stock` on the product
// is the total, so the main product is read from its separate field.
export function getMainProductStockItem(product) {
  if (!product?.variants?.length) return product;
  return {
    available_stock: product.product_available_stock ?? 0,
    low_stock_threshold: product.low_stock_threshold,
  };
}

function getSellableOptions(product) {
  return [
    getMainProductStockItem(product),
    ...product.variants.filter((variant) => variant.active !== false),
  ];
}

export function getProductAvailableStock(product) {
  if (Array.isArray(product?.variants) && product.variants.length > 0) {
    return getSellableOptions(product).reduce(
      (total, option) => total + getAvailableStock(option),
      0,
    );
  }
  return getAvailableStock(product);
}

export function getProductStockStatus(product) {
  if (Array.isArray(product?.variants) && product.variants.length > 0) {
    const statuses = getSellableOptions(product).map(getStockStatus);
    if (statuses.every((status) => status === "out_of_stock")) {
      return "out_of_stock";
    }
    return statuses.includes("low_stock") ? "low_stock" : null;
  }
  return getStockStatus(product);
}
