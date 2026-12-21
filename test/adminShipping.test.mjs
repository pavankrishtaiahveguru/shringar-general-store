import test from "node:test";
import assert from "node:assert/strict";
import {
  getShippingStatus,
  validateDimensions,
  validateVariantWeight,
  dimensionPayload,
} from "../src/lib/admin/shipping.js";

test("products without a weight are flagged; dimensions are advisory", () => {
  assert.deepEqual(
    getShippingStatus({ weight: null, weight_unit: null }),
    { weightLabel: null, missingWeight: true, missingDimensions: true, ready: false },
  );
  const ready = getShippingStatus({
    weight: 250, weight_unit: "g",
    package_length_cm: 10, package_width_cm: 5, package_height_cm: 2,
  });
  assert.equal(ready.weightLabel, "250 g");
  assert.equal(ready.missingDimensions, false);
  assert.equal(getShippingStatus({ weight: 0.5, weight_unit: "kg" }).ready, true);
  assert.equal(getShippingStatus({ weight: -1, weight_unit: "g" }).missingWeight, true);
});

test("dimensions are all-or-none and positive", () => {
  assert.equal(validateDimensions(["", "", ""]), "");
  assert.equal(validateDimensions(["10", "", "5"]).length > 0, true);
  assert.equal(validateDimensions(["10", "0", "5"]).length > 0, true);
  assert.equal(validateDimensions(["10", "8", "5"]), "");
});

test("variant weight needs a positive value and a unit; blank means inherit", () => {
  assert.equal(validateVariantWeight("", "g"), "");
  assert.equal(validateVariantWeight("150", "g"), "");
  assert.notEqual(validateVariantWeight("-1", "g"), "");
  assert.notEqual(validateVariantWeight("150", ""), "");
});

test("blank form values become null in the payload", () => {
  assert.deepEqual(
    dimensionPayload({ a: "", b: "4.5" }, [["a", "x"], ["b", "y"]]),
    { x: null, y: 4.5 },
  );
});
