import { apiRequest, storeUploadedImagePath } from "@/lib/apiClient";

const ALLOWED_IMAGE_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export function createLocalImagePreview(file) {
  if (!file) return null;
  const extension = `.${file.name.split(".").pop().toLowerCase()}`;
  if (ALLOWED_IMAGE_TYPES[extension] !== file.type) {
    throw new Error("Upload a JPG, PNG or WebP image.");
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("Image size must be 5 MB or smaller.");
  }
  return URL.createObjectURL(file);
}

export async function uploadProductImages(productId, files) {
  const formData = new FormData();
  for (const file of files) {
    formData.append("images", file);
  }
  return apiRequest(`admin/products/${productId}/images`, {
    method: "POST",
    body: formData,
  });
}

// Saves a variant's whole gallery in one request. `images` is the wanted order:
// saved ones carry `url`, newly picked ones carry `file`.
export async function saveVariantImages(productId, variantId, images) {
  const formData = new FormData();
  let fileCount = 0;
  const order = images.map((image) => {
    if (!image.file) return storeUploadedImagePath(image.url);
    formData.append("images", image.file);
    fileCount += 1;
    return `new:${fileCount - 1}`;
  });
  formData.append("order", JSON.stringify(order));
  return apiRequest(`admin/products/${productId}/variants/${variantId}/images`, {
    method: "PUT",
    body: formData,
  });
}
