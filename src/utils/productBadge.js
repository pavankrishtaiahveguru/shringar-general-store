const supportedBadges = new Set([
  "FEATURED",
  "POPULAR",
  "BESTSELLER",
  "NEW",
]);

const badgeFlags = [
  ["FEATURED", "featured"],
  ["POPULAR", "popular"],
  ["BESTSELLER", "bestseller"],
  ["NEW", "is_new"],
];

export function isSupportedProductBadge(badge) {
  return supportedBadges.has(badge);
}

export function getProductBadge(product) {
  if (!product || typeof product !== "object") return null;

  const storedBadge = Array.isArray(product.badges)
    ? product.badges.find(isSupportedProductBadge)
    : null;
  if (storedBadge) return storedBadge;
  if (isSupportedProductBadge(product.badge)) return product.badge;

  return badgeFlags.find(([, field]) => product[field])?.[0] || null;
}
