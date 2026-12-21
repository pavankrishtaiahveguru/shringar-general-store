// Shipping information helpers for the admin product screens.

const toNumberOrNull = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export function formatShippingWeight(weight, unit) {
  const number = toNumberOrNull(weight);
  if (number === null || number <= 0 || !["g", "kg"].includes(unit)) return null;
  return `${Number(number.toFixed(3))} ${unit}`;
}

// What the product table shows. A product cannot be quoted without a weight;
// dimensions are optional and only needed for volumetric weight.
export function getShippingStatus(product) {
  const weightLabel = formatShippingWeight(product?.weight, product?.weight_unit);
  const hasDimensions = [
    product?.package_length_cm,
    product?.package_width_cm,
    product?.package_height_cm,
  ].every((value) => toNumberOrNull(value) !== null && toNumberOrNull(value) > 0);
  return {
    weightLabel,
    missingWeight: weightLabel === null,
    missingDimensions: !hasDimensions,
    ready: weightLabel !== null,
  };
}

// Form text -> API value. Blank means "not set" and is sent as null.
export function dimensionPayload(form, keys) {
  const result = {};
  for (const [formKey, apiKey] of keys) {
    result[apiKey] = toNumberOrNull(form[formKey]);
  }
  return result;
}

// Client-side check mirroring the server rules: all three dimensions or none,
// each positive.
export function validateDimensions(values) {
  const entries = values.map(toNumberOrNull);
  const filled = entries.filter((value) => value !== null);
  if (filled.length === 0) return "";
  if (filled.length < 3) {
    return "Enter length, width and height together, or leave all three blank.";
  }
  if (filled.some((value) => value <= 0)) {
    return "Package dimensions must be greater than zero.";
  }
  return "";
}

export function validateVariantWeight(weight, unit) {
  const number = toNumberOrNull(weight);
  if (number === null) return "";
  if (number <= 0) return "Shipping weight must be greater than zero.";
  if (!["g", "kg"].includes(unit)) return "Select a weight unit.";
  return "";
}
