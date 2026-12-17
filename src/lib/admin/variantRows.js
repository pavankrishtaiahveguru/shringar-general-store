// Pure helpers for the variant rows of the admin product form. Every image
// action is addressed by rowKey, and saved rows are matched back to the server
// by variant value, so list position never decides which variant gets a file.

export function variantImageState(variant = {}) {
  return {
    imageUrl: variant.image_url || null,
    imageFile: null,
    imagePreview: null,
    imageRemoved: false,
  };
}

export function selectRowImage(rows, rowKey, file, previewUrl) {
  return rows.map((row) =>
    row.rowKey === rowKey
      ? { ...row, imageFile: file, imagePreview: previewUrl, imageRemoved: false }
      : row,
  );
}

// Discards a pending file first; otherwise marks the saved image for removal.
export function removeRowImage(rows, rowKey) {
  return rows.map((row) => {
    if (row.rowKey !== rowKey) return row;
    if (row.imageFile) return { ...row, imageFile: null, imagePreview: null };
    return { ...row, imageRemoved: Boolean(row.imageUrl) };
  });
}

export function rowPreviewUrl(row) {
  if (row.imagePreview) return row.imagePreview;
  return row.imageRemoved ? null : row.imageUrl;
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

// Sends each row's pending image change after the product itself is saved.
export async function syncVariantImages({
  productId,
  rows,
  savedVariants,
  upload,
  remove,
}) {
  let product = null;
  const failed = [];

  for (const row of rows) {
    if (!row.imageFile && !row.imageRemoved) continue;
    const saved = findSavedVariant(row, savedVariants);
    try {
      if (!saved) throw new Error("The saved variant could not be found.");
      const response = row.imageFile
        ? await upload(productId, saved.id, row.imageFile)
        : await remove(productId, saved.id);
      product = response.data.product;
    } catch (error) {
      failed.push({ row, variantId: saved?.id ?? null, error });
    }
  }

  return { product, failed };
}

// Keeps unsent image changes on rows rebuilt from the server's response.
export function restorePendingImages(serverRows, failed) {
  return serverRows.map((row) => {
    const pending = failed.find((item) => item.variantId === row.id)?.row;
    return pending
      ? {
          ...row,
          imageFile: pending.imageFile,
          imagePreview: pending.imagePreview,
          imageRemoved: pending.imageRemoved,
        }
      : row;
  });
}
