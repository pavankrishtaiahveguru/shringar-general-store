// A variant's own images, primary first. `image_url` covers responses that
// predate galleries.
export function variantImageUrls(variant) {
  const urls = variant?.image_urls?.length ? variant.image_urls : [variant?.image_url];
  return urls.filter((url) => typeof url === "string" && url.trim().length > 0);
}

// The storefront gallery: the selected variant's images alone. The main product,
// and a variant without images, show the product's images. No URL repeats.
export function galleryImageUrls(productImages, variant) {
  const variantImages = variantImageUrls(variant);
  const urls = variantImages.length ? variantImages : (productImages ?? []);
  return [
    ...new Set(
      urls.filter((url) => typeof url === "string" && url.trim().length > 0),
    ),
  ];
}
