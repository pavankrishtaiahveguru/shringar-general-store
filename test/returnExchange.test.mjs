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

import {
  APPROVAL_LABELS,
  approvalTone,
  claimWindowText,
  exchangeProgress,
  formatDateTime,
  formatDuration,
  formatSubmittedDate,
  formatSubmittedTime,
  refundStageTone,
  validateClaimForm,
  validateExchangeForm,
  validateLookup,
  validateReturnForm,
} from "../src/lib/returnExchange.js";

test("durations read naturally and never go negative", () => {
  assert.equal(formatDuration(90000), "1 day 1 hour");
  assert.equal(formatDuration(2 * 86400), "2 days");
  assert.equal(formatDuration(3 * 3600 + 600), "3 hours 10 minutes");
  assert.equal(formatDuration(45), "1 minute");
  assert.equal(formatDuration(-5), "0 minutes");
});

test("request times are shown in Indian time from the stored UTC instant", () => {
  assert.equal(formatDateTime("2027-01-01T10:00:00Z"), "1 Jan 2027, 3:30 pm IST");
  assert.equal(formatSubmittedDate("2027-01-01T20:00:00Z"), "2 January 2027");
  assert.equal(formatSubmittedTime("2027-01-01T20:00:00Z"), "1:30 am IST");
  assert.equal(formatDateTime(null), "");
  assert.equal(formatDateTime("not a date"), "");
});

test("wrong/damaged window text comes from the server, not the browser clock", () => {
  assert.match(claimWindowText({ open: true, remaining_seconds: 7200 }), /2 hours/);
  assert.match(claimWindowText({ open: false, reason: "WINDOW_EXPIRED" }), /has ended/);
  assert.match(claimWindowText({ open: false, reason: "NO_DELIVERY_TIMESTAMP" }), /contact support/);
  assert.equal(claimWindowText(null), "");
});

test("separate forms validate their own fields", () => {
  assert.deepEqual(validateLookup({ orderNumber: "SGS-100001", contact: "9876543210" }), {});
  assert.ok(validateLookup({ orderNumber: "x", contact: "y" }).orderNumber);
  assert.deepEqual(validateClaimForm({ itemId: "a", issueType: "WRONG_ITEM", description: "It is the wrong colour." }), {});
  assert.deepEqual(Object.keys(validateClaimForm({ itemId: "", issueType: "MISSING_ITEM", description: "short" })).sort(), ["description", "issueType", "itemId"]);
  assert.deepEqual(validateReturnForm({ itemId: "a", reason: "CHANGED_MIND" }), {});
  assert.ok(validateReturnForm({ itemId: "a", reason: "DAMAGED" }).reason, "damage is reported through the claim form");
  assert.deepEqual(validateExchangeForm({ itemId: "a", reason: "SIZE_OR_FIT" }), {});
  assert.ok(validateExchangeForm({ itemId: "", reason: "" }).itemId);
});

test("approval and refund states map to labels and tones; overdue is still waiting", () => {
  assert.equal(APPROVAL_LABELS.OVERDUE, "Overdue");
  assert.equal(approvalTone("OVERDUE"), "pending");
  assert.equal(approvalTone("PENDING_APPROVAL"), "pending");
  assert.equal(approvalTone("APPROVED"), "success");
  assert.equal(approvalTone("REJECTED"), "danger");
  assert.equal(refundStageTone("COMPLETED"), "success");
  assert.equal(refundStageTone("FAILED"), "danger");
  assert.equal(refundStageTone("PROCESSING"), "active");
});

test("exchange progress advances with the request and is hidden for rejections", () => {
  const done = (status) => exchangeProgress(status).filter((step) => step.done).length;
  assert.equal(done("REQUESTED"), 1);
  assert.equal(done("RETURN_RECEIVED"), 3);
  assert.equal(done("REPLACEMENT_SHIPPED"), 5);
  assert.equal(done("EXCHANGE_COMPLETED"), 6);
  assert.equal(exchangeProgress("REJECTED"), null);
});

import {
  buildRequestSummary,
  contactKind,
  deliveryText,
  eligibilityRows,
  emailNotice,
  modeRules,
  ISSUE_TYPES,
} from "../src/lib/returnExchange.js";

const view = (eligibility, extra = {}) => ({
  order: { order_number: "SGS-1", shipping_status: "DELIVERED", delivered_at: "2026-12-24T06:30:00Z" },
  policy: { return_window_days: 7, exchange_window_days: 7 },
  eligibility,
  ...extra,
});

test("issue types use the customer-facing names", () => {
  assert.deepEqual(ISSUE_TYPES.map((i) => i.label), ["Wrong product", "Damaged product", "Defective product"]);
});

test("claim, return and exchange validation covers quantity and Other", () => {
  assert.ok(validateClaimForm({ itemId: "1", issueType: "WRONG_ITEM", description: "a long enough text", quantity: 3, maxQuantity: 2 }).quantity);
  assert.deepEqual(validateClaimForm({ itemId: "1", issueType: "WRONG_ITEM", description: "a long enough text", quantity: 2, maxQuantity: 2 }), {});
  assert.ok(validateReturnForm({ itemId: "1", reason: "OTHER", description: "short" }).description);
  assert.deepEqual(validateReturnForm({ itemId: "1", reason: "CHANGED_MIND", description: "" }), {});
  assert.ok(validateReturnForm({ itemId: "1", reason: "CHANGED_MIND", quantity: 0, maxQuantity: 1 }).quantity);
  assert.ok(validateExchangeForm({ itemId: "", reason: "" }).itemId);
});

test("eligibilityRows explains open and closed options without inventing limits", () => {
  const rows = eligibilityRows(view({
    eligible: true, allowed_types: ["RETURN"], claim: { open: false, reason: "WINDOW_EXPIRED" },
    return_deadline: "2026-12-28T06:30:00Z", exchange_deadline: null, server_time: "2026-12-24T06:30:00Z",
  }));
  const by = Object.fromEntries(rows.map((r) => [r.key, r]));
  assert.equal(by.claim.open, false);
  assert.equal(by.return.open, true);
  assert.match(by.return.text, /4 days left/);
  assert.equal(by.exchange.open, false);
  const noLimit = eligibilityRows(view({ eligible: true, allowed_types: ["RETURN", "EXCHANGE"], claim: { open: false }, return_deadline: null, exchange_deadline: null }));
  assert.match(noLimit.find((r) => r.key === "return").text, /No fixed day limit/);
  const closed = eligibilityRows(view({ eligible: false, message: "Not delivered yet." }));
  assert.deepEqual(closed.map((r) => [r.open, r.text]), [[false, "Not delivered yet."]]);
});

test("open claim row shows the 48-hour deadline and time left", () => {
  const [claim] = eligibilityRows(view({ eligible: true, allowed_types: [], claim: { open: true, deadline: "2026-12-26T06:30:00Z", remaining_seconds: 7200 } }));
  assert.equal(claim.open, true);
  assert.match(claim.text, /48 hours/);
  assert.match(claim.text, /2 hours? left/);
});

test("deliveryText shows delivered time in IST", () => {
  assert.match(deliveryText({ shipping_status: "DELIVERED", delivered_at: "2026-12-24T06:30:00Z" }), /Delivered on 24 Dec 2026, 12:00 pm IST/);
  assert.equal(deliveryText({ shipping_status: "SHIPPED" }), "Shipped");
});

test("modeRules never state an invented charge and reflect the policy window", () => {
  const v = view({ eligible: true });
  assert.ok(modeRules("claim", v).some((r) => /covers the applicable return transportation/.test(r)));
  const ret = modeRules("return", v).join(" ");
  assert.match(ret, /within 7 days/);
  assert.match(ret, /deducted from your eligible refund/);
  assert.doesNotMatch(ret, /₹|Rs\.?\s?\d/);
  const ex = modeRules("exchange", v).join(" ");
  assert.match(ex, /same product, the same variant and the same quantity/);
  assert.match(ex, /stock/);
  assert.match(ex, /received and inspected/);
});

test("emailNotice is definite only for an email lookup", () => {
  assert.equal(contactKind("a@b.co"), "email");
  assert.equal(contactKind("9876543210"), "phone");
  assert.match(emailNotice("a@b.co"), /will email .* a@b\.co/);
  assert.match(emailNotice("9876543210"), /If a registered email is available/);
});

test("buildRequestSummary lists what will be submitted", () => {
  const item = { product_name: "Gold Bangle", variant_name: "2.6" };
  const rows = Object.fromEntries(buildRequestSummary({ mode: "exchange", view: view({}), item, form: { quantity: 2, reason: "SIZE_OR_FIT", description: " tight " } }));
  assert.equal(rows.Product, "Gold Bangle — 2.6");
  assert.equal(rows["Exchange quantity"], "2");
  assert.equal(rows.Description, "tight");
  assert.match(rows.Replacement, /Same product and variant/);
  const claim = Object.fromEntries(buildRequestSummary({ mode: "claim", view: view({}), item, form: { quantity: 1, issueType: "DAMAGED_ITEM", description: "broken clasp" } }));
  assert.equal(claim.Issue, "Damaged product");
});
