// A variant's own images, primary first. `image_url` covers responses that
// predate galleries.
export function variantImageUrls(variant) {
  const urls = variant?.image_urls?.length ? variant.image_urls : [variant?.image_url];
  return urls.filter((url) => typeof url === "string" && url.trim().length > 0);
}

// The storefront gallery: the product's images, then the selected variant's,
// without repeating a URL.
export function galleryImageUrls(productImages, variant) {
  const own = (productImages ?? []).filter(
    (url) => typeof url === "string" && url.trim().length > 0,
  );
  return [...new Set([...own, ...variantImageUrls(variant)])];
}
