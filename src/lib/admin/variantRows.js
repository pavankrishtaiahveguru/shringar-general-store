// Pure helpers for the variant rows of the admin product form. Every image
// action is addressed by rowKey, and saved rows are matched back to the server
// by variant value, so list position never decides which variant gets a file.

import { variantImageUrls } from "../../utils/variantImages.js";

export const MAX_VARIANT_IMAGES = 5;

// A row's `images` is the wanted gallery, first one primary. Saved entries are
// {url}; picked but unsent ones are {file, preview}.
export function variantImageState(variant = {}) {
  const urls = variantImageUrls(variant);
  return { images: urls.map((url) => ({ url })), savedImageUrls: urls };
}

const updateRowImages = (rows, rowKey, change) =>
  rows.map((row) =>
    row.rowKey === rowKey ? { ...row, images: change(row.images) } : row,
  );

export function addRowImages(rows, rowKey, added) {
  return updateRowImages(rows, rowKey, (images) =>
    images.length + added.length > MAX_VARIANT_IMAGES ? images : [...images, ...added],
  );
}

export function removeRowImage(rows, rowKey, index) {
  return updateRowImages(rows, rowKey, (images) =>
    images.filter((_, position) => position !== index),
  );
}

// Swaps an image with its neighbour; offset is -1 (earlier) or 1 (later).
export function moveRowImage(rows, rowKey, index, offset) {
  return updateRowImages(rows, rowKey, (images) => {
    const target = index + offset;
    if (target < 0 || target >= images.length) return images;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });
}

export function rowImagesChanged(row) {
  return (
    row.images.length !== row.savedImageUrls.length ||
    row.images.some((image, index) => image.url !== row.savedImageUrls[index])
  );
}

// Stock the storefront could sell if the entered quantity were saved.
export function rowStockItem(row) {
  const stock = Number(row.stock);
  if (row.stock === "" || !Number.isInteger(stock) || stock < 0) return null;
  return {
    available_stock: Math.max(stock - (row.reservedStock || 0), 0),
    low_stock_threshold: row.lowStockThreshold,
  };
}

const sameValue = (row, variant) =>
  variant.active !== false &&
  String(variant.size ?? "").trim() === row.value.trim();

export function findSavedVariant(row, savedVariants) {
  return (
    savedVariants.find((variant) => variant.id === row.id) ??
    savedVariants.find((variant) => sameValue(row, variant)) ??
    null
  );
}

// Sends each changed gallery after the product itself is saved.
export async function syncVariantImages({ productId, rows, savedVariants, save }) {
  let product = null;
  const failed = [];

  for (const row of rows) {
    if (!rowImagesChanged(row)) continue;
    const saved = findSavedVariant(row, savedVariants);
    try {
      if (!saved) throw new Error("The saved variant could not be found.");
      const response = await save(productId, saved.id, row.images);
      product = response.data.product;
    } catch (error) {
      failed.push({ row, variantId: saved?.id ?? null, error });
    }
  }

  return { product, failed };
}

// Keeps unsent gallery changes on rows rebuilt from the server's response.
export function restorePendingImages(serverRows, failed) {
  return serverRows.map((row) => {
    const pending = failed.find((item) => item.variantId === row.id)?.row;
    return pending ? { ...row, images: pending.images } : row;
  });
}
