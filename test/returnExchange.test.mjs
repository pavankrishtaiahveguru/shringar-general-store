import assert from "node:assert/strict";
import test from "node:test";
import {
  validateRequestForm,
  statusLabel,
  statusTone,
  formatMoney,
} from "../src/lib/returnExchange.js";

test("every backend status has a customer label and tone", () => {
  for (const status of [
    "REQUESTED","APPROVED","REJECTED","RETURN_PICKUP_PENDING","RETURN_IN_TRANSIT","RETURN_RECEIVED",
    "INSPECTION_PENDING","INSPECTION_APPROVED","INSPECTION_REJECTED","REFUND_PENDING",
    "REFUND_PROCESSING","REFUNDED","EXCHANGE_REPLACEMENT_PENDING","EXCHANGE_COMPLETED","CLOSED",
    "RETURN_PICKUP_FAILED","REPLACEMENT_PROCESSING","REPLACEMENT_SHIPPED","REPLACEMENT_DISPATCH_FAILED",
  ]) {
    assert.notEqual(statusLabel(status), "In progress", status);
    assert.ok(statusTone(status));
  }
  assert.equal(statusLabel("SOMETHING_NEW"), "In progress");
  assert.equal(statusTone("REJECTED"), "danger");
  assert.equal(statusTone("REFUNDED"), "success");
  assert.equal(statusTone("REPLACEMENT_DISPATCH_FAILED"), "danger");
  assert.equal(statusTone("RETURN_PICKUP_FAILED"), "danger");
});

test("request form validation", () => {
  assert.deepEqual(validateRequestForm({ orderNumber: "SGS-100001", contact: "9876543210", type: "RETURN" }), {});
  assert.deepEqual(validateRequestForm({ orderNumber: "100001", contact: "a@b.co", type: "EXCHANGE" }), {});
  assert.deepEqual(validateRequestForm({ orderNumber: "+91 98765-43210", contact: "x", type: "" }), {
    orderNumber: "Enter a valid order number, e.g. SGS-100001.",
    contact: "Enter the phone number or email used for the order.",
    type: "Select Return or Exchange.",
  });
  assert.ok(validateRequestForm({ orderNumber: "SGS-100001", contact: "bad@", type: "RETURN" }).contact);
});

test("money formatting is safe for bad values", () => {
  assert.equal(formatMoney("abc"), "");
  assert.match(formatMoney(500), /500/);
});
