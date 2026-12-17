import { apiRequest } from "@/lib/apiClient";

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

export async function uploadVariantImage(productId, variantId, file) {
  const formData = new FormData();
  formData.append("image", file);
  return apiRequest(`admin/products/${productId}/variants/${variantId}/image`, {
    method: "POST",
    body: formData,
  });
}

export async function removeVariantImage(productId, variantId) {
  return apiRequest(`admin/products/${productId}/variants/${variantId}/image`, {
    method: "DELETE",
  });
}
