import test from "node:test";
import assert from "node:assert/strict";
import { deriveTracking, TRACKING_STAGES } from "../src/lib/orderTracking.js";

const hist = (status, source = "SYSTEM") => ({ status, source, event_timestamp: "2026-12-01T10:00:00Z" });
const scan = (normalized_status, extra = {}) => ({
  normalized_status,
  delhivery_status: extra.label || "In Transit",
  is_exception: false,
  event_timestamp: extra.at || "2026-12-02T10:00:00Z",
  ...extra,
});
const states = (t) => t.stages.map((s) => s.state);
const codes = (t) => t.notices.map((n) => n.code);

test("exactly six stages in the required order", () => {
  assert.deepEqual(TRACKING_STAGES.map((s) => s.title), [
    "Order Placed", "Order Confirmed", "Processing", "Shipped", "Out for Delivery", "Delivered",
  ]);
  assert.equal(deriveTracking({ shippingStatus: "PENDING" }).stages.length, 6);
});

test("a placed or pending order is at stage one and nothing later is complete", () => {
  for (const shippingStatus of ["PENDING", "ORDER_PLACED"]) {
    const t = deriveTracking({ shippingStatus, paymentStatus: "PENDING", timeline: [hist("ORDER_PLACED")] });
    assert.deepEqual(states(t), ["current", "upcoming", "upcoming", "upcoming", "upcoming", "upcoming"]);
    assert.equal(t.headline, "Order Placed");
  }
});

test("confirmed and processing are store stages", () => {
  const t = deriveTracking({ shippingStatus: "PROCESSING", paymentStatus: "PAID", timeline: [hist("PROCESSING", "ADMIN")] });
  assert.deepEqual(states(t), ["complete", "complete", "current", "upcoming", "upcoming", "upcoming"]);
  assert.equal(t.headline, "Processing");
});

test("In Transit folds into Shipped without an extra stage", () => {
  const shipment = { provider: "DELHIVERY", awb: "A1", creation_status: "CREATED", latest_status: "In Transit" };
  const t = deriveTracking({
    shippingStatus: "SHIPPED", paymentStatus: "PAID", shipment,
    timeline: [hist("SHIPPED", "DELHIVERY")], trackingEvents: [scan("SHIPPED")],
  });
  assert.equal(t.stages.length, 6);
  assert.equal(t.currentStage, "SHIPPED");
  assert.deepEqual(states(t), ["complete", "complete", "complete", "current", "upcoming", "upcoming"]);
});

test("Shipped without carrier evidence is not accepted", () => {
  const t = deriveTracking({
    shippingStatus: "SHIPPED", paymentStatus: "PAID",
    shipment: { provider: "DELHIVERY", creation_status: "CREATED" },
    timeline: [hist("SHIPPED", "ADMIN")],
  });
  assert.equal(t.currentStage, "PROCESSING");
});

test("Out for Delivery and Delivered appear only with carrier confirmation", () => {
  const shipment = { provider: "DTDC", awb: "D1", creation_status: "CREATED", latest_status: "x" };
  const claimedOnly = deriveTracking({
    shippingStatus: "DELIVERED", paymentStatus: "PAID", shipment, timeline: [hist("SHIPPED", "DTDC")],
    trackingEvents: [scan("SHIPPED")],
  });
  assert.equal(claimedOnly.currentStage, "SHIPPED");
  const out = deriveTracking({
    shippingStatus: "OUT_FOR_DELIVERY", paymentStatus: "PAID", shipment,
    timeline: [hist("SHIPPED", "DTDC"), hist("OUT_FOR_DELIVERY", "DTDC")],
    trackingEvents: [scan("SHIPPED"), scan("OUT_FOR_DELIVERY")],
  });
  assert.deepEqual(states(out), ["complete", "complete", "complete", "complete", "current", "upcoming"]);
  const done = deriveTracking({
    shippingStatus: "DELIVERED", paymentStatus: "PAID", shipment,
    timeline: [hist("DELIVERED", "DTDC")], trackingEvents: [scan("DELIVERED")],
  });
  assert.deepEqual(states(done), Array(6).fill("complete"));
  assert.equal(done.headline, "Delivered");
});

test("Rapido Local uses the store's recorded manual updates", () => {
  const t = deriveTracking({
    shippingStatus: "OUT_FOR_DELIVERY", paymentStatus: "PAID", shipment: null,
    timeline: [hist("OUT_FOR_DELIVERY", "ADMIN")],
  });
  assert.equal(t.currentStage, "OUT_FOR_DELIVERY");
  const unrecorded = deriveTracking({ shippingStatus: "DELIVERED", paymentStatus: "PAID", shipment: null, timeline: [] });
  assert.equal(unrecorded.currentStage, "PROCESSING");
});

test("cancelled, payment-failed and returned orders show a notice and no timeline", () => {
  const cancelled = deriveTracking({ shippingStatus: "CANCELLED", paymentStatus: "PAID" });
  assert.equal(cancelled.showStages, false);
  assert.deepEqual(codes(cancelled), ["ORDER_CANCELLED"]);
  assert.ok(states(cancelled).every((s) => s === "upcoming"));
  const failed = deriveTracking({ shippingStatus: "PENDING", paymentStatus: "FAILED" });
  assert.equal(failed.showStages, false);
  assert.equal(failed.headline, "Payment Failed");
  const returned = deriveTracking({ shippingStatus: "RETURNED", paymentStatus: "PAID" });
  assert.deepEqual(codes(returned), ["RETURNED_TO_ORIGIN"]);
  assert.equal(returned.showStages, false);
});

test("refunds, booking failures, tracking gaps and failed deliveries are notices, not stages", () => {
  assert.deepEqual(
    codes(deriveTracking({ shippingStatus: "CANCELLED", paymentStatus: "REFUNDED" })),
    ["ORDER_CANCELLED", "REFUNDED"],
  );
  const refunded = deriveTracking({ shippingStatus: "DELIVERED", paymentStatus: "REFUNDED", shipment: null, timeline: [hist("DELIVERED", "ADMIN")] });
  assert.equal(refunded.showStages, true);
  assert.deepEqual(codes(refunded), ["REFUNDED"]);

  const booking = deriveTracking({
    shippingStatus: "PROCESSING", paymentStatus: "PAID", shipment: { provider: "DELHIVERY", creation_status: "FAILED" },
  });
  assert.deepEqual(codes(booking), ["SHIPMENT_BOOKING_FAILED"]);
  assert.equal(booking.currentStage, "PROCESSING");

  const noTracking = deriveTracking({
    shippingStatus: "SHIPPED", paymentStatus: "PAID",
    shipment: { provider: "DTDC", awb: "D9", creation_status: "CREATED" },
    timeline: [hist("SHIPPED", "DTDC")],
  });
  assert.deepEqual(codes(noTracking), ["TRACKING_UNAVAILABLE"]);

  const ndr = deriveTracking({
    shippingStatus: "OUT_FOR_DELIVERY", paymentStatus: "PAID",
    shipment: { provider: "DELHIVERY", awb: "A", creation_status: "CREATED", latest_status: "Undelivered" },
    timeline: [hist("OUT_FOR_DELIVERY", "DELHIVERY")],
    trackingEvents: [
      scan("OUT_FOR_DELIVERY", { at: "2026-12-03T08:00:00Z" }),
      scan(null, { label: "Undelivered", is_exception: true, customer_message: "Delhivery could not complete delivery.", at: "2026-12-03T12:00:00Z" }),
    ],
  });
  assert.deepEqual(codes(ndr), ["DELIVERY_FAILED"]);
  assert.equal(ndr.currentStage, "OUT_FOR_DELIVERY");
  assert.equal(ndr.stages.length, 6);
});

test("a delivery attempt that later succeeds is not reported as failed", () => {
  const t = deriveTracking({
    shippingStatus: "DELIVERED", paymentStatus: "PAID",
    shipment: { provider: "DELHIVERY", awb: "A", creation_status: "CREATED", latest_status: "Delivered" },
    timeline: [hist("DELIVERED", "DELHIVERY")],
    trackingEvents: [
      scan(null, { label: "Undelivered", is_exception: true, at: "2026-12-03T08:00:00Z" }),
      scan("DELIVERED", { label: "Delivered", at: "2026-12-04T08:00:00Z" }),
    ],
  });
  assert.deepEqual(codes(t), []);
});

import { orderStatusLabel } from "../src/lib/orderTracking.js";

test("list labels use only the six stage names or an exceptional label", () => {
  assert.equal(orderStatusLabel("PENDING", "PENDING"), "Order Placed");
  assert.equal(orderStatusLabel("CONFIRMED", "PAID"), "Order Confirmed");
  assert.equal(orderStatusLabel("OUT_FOR_DELIVERY", "PAID"), "Out for Delivery");
  assert.equal(orderStatusLabel("DELIVERED", "PAID"), "Delivered");
  assert.equal(orderStatusLabel("CANCELLED", "PAID"), "Order Cancelled");
  assert.equal(orderStatusLabel("PENDING", "FAILED"), "Payment Failed");
  assert.equal(orderStatusLabel("RETURNED", "PAID"), "Returned to Origin");
});

const dtdcShipment = { provider: "DTDC", awb: "D1", creation_status: "CREATED", latest_status: "x" };

test("booking in progress or unconfirmed is not a failure and has no tracking error", () => {
  for (const creation_status of ["IN_PROGRESS", "UNKNOWN"]) {
    const t = deriveTracking({
      shippingStatus: "PROCESSING", paymentStatus: "PAID",
      shipment: { provider: "DELHIVERY", creation_status, awb: null },
    });
    assert.deepEqual(codes(t), ["SHIPMENT_BOOKING_IN_PROGRESS"]);
    assert.equal(t.currentStage, "PROCESSING");
  }
  // Booked, AWB present, no scan yet and still Processing: no notice at all.
  const booked = deriveTracking({
    shippingStatus: "PROCESSING", paymentStatus: "PAID",
    shipment: { provider: "DELHIVERY", creation_status: "CREATED", awb: "A1" },
  });
  assert.deepEqual(codes(booked), []);
  // A failure is only reported for a failed booking.
  assert.deepEqual(
    codes(deriveTracking({ shippingStatus: "PROCESSING", paymentStatus: "PAID", shipment: { provider: "DTDC", creation_status: "FAILED" } })),
    ["SHIPMENT_BOOKING_FAILED"],
  );
});

test("DTDC Not Delivered is a delivery failure, never Delivered", () => {
  const t = deriveTracking({
    shippingStatus: "OUT_FOR_DELIVERY", paymentStatus: "PAID", shipment: dtdcShipment,
    timeline: [hist("OUT_FOR_DELIVERY", "DTDC")],
    trackingEvents: [
      scan("OUT_FOR_DELIVERY", { label: "Out For Delivery", at: "2026-12-03T08:00:00Z" }),
      scan(null, { label: "Not Delivered", is_exception: true, at: "2026-12-03T12:00:00Z" }),
    ],
  });
  assert.deepEqual(codes(t), ["DELIVERY_FAILED"]);
  assert.equal(t.currentStage, "OUT_FOR_DELIVERY");
});

test("returns show a notice: in progress keeps the timeline, completed hides it", () => {
  const shipment = { provider: "DELHIVERY", awb: "A", creation_status: "CREATED", latest_status: "RTO" };
  const base = { shippingStatus: "SHIPPED", paymentStatus: "PAID", shipment, timeline: [hist("SHIPPED", "DELHIVERY")] };
  const rto = deriveTracking({
    ...base,
    trackingEvents: [scan("SHIPPED"), scan(null, { label: "RTO", delhivery_status_type: "RT", is_exception: true, at: "2026-12-05T10:00:00Z" })],
  });
  assert.deepEqual(codes(rto), ["RETURNING_TO_ORIGIN"]);
  assert.equal(rto.showStages, true);
  assert.equal(rto.currentStage, "SHIPPED");
  const back = deriveTracking({
    ...base,
    trackingEvents: [scan("SHIPPED"), scan(null, { label: "RTO", delhivery_status_type: "DL", is_exception: true, at: "2026-12-09T10:00:00Z" })],
  });
  assert.deepEqual(codes(back), ["RETURNED_TO_ORIGIN"]);
  assert.equal(back.showStages, false);
});

test("Rapido: a recorded failed attempt is a notice until a later update supersedes it", () => {
  const failedAt = { status: "OUT_FOR_DELIVERY", source: "ADMIN", event_type: "DELIVERY_FAILED", event_timestamp: "2026-12-02T12:00:00Z" };
  const out = { status: "OUT_FOR_DELIVERY", source: "ADMIN", event_timestamp: "2026-12-02T09:00:00Z" };
  const t = deriveTracking({ shippingStatus: "OUT_FOR_DELIVERY", paymentStatus: "PAID", shipment: null, timeline: [out, failedAt] });
  assert.deepEqual(codes(t), ["DELIVERY_FAILED"]);
  assert.equal(t.currentStage, "OUT_FOR_DELIVERY");
  assert.equal(t.stages.length, 6);
  const delivered = deriveTracking({
    shippingStatus: "DELIVERED", paymentStatus: "PAID", shipment: null,
    timeline: [out, failedAt, { status: "DELIVERED", source: "ADMIN", event_timestamp: "2026-12-02T15:00:00Z" }],
  });
  assert.deepEqual(codes(delivered), []);
  assert.equal(delivered.currentStage, "DELIVERED");
});

test("payment alone never proves shipment: a paid order with no carrier evidence stays at Processing", () => {
  const t = deriveTracking({
    shippingStatus: "DELIVERED", paymentStatus: "PAID",
    shipment: { provider: "DELHIVERY", awb: "A", creation_status: "CREATED" }, timeline: [],
  });
  assert.equal(t.currentStage, "PROCESSING");
});

test("an older carrier event cannot downgrade the stage", () => {
  const shipment = { provider: "DELHIVERY", awb: "A", creation_status: "CREATED", latest_status: "Dispatched" };
  const t = deriveTracking({
    shippingStatus: "OUT_FOR_DELIVERY", paymentStatus: "PAID", shipment,
    timeline: [hist("SHIPPED", "DELHIVERY"), hist("OUT_FOR_DELIVERY", "DELHIVERY")],
    trackingEvents: [scan("OUT_FOR_DELIVERY", { at: "2026-12-03T10:00:00Z" }), scan("SHIPPED", { at: "2026-12-02T10:00:00Z" })],
  });
  assert.equal(t.currentStage, "OUT_FOR_DELIVERY");
});

test("a booked shipment with no scans is only 'Tracking Unavailable' after a day of silence", () => {
  const shipment = { provider: "DTDC", awb: "D5", creation_status: "CREATED", shipment_created_at: "2026-12-01T10:00:00Z" };
  const base = { shippingStatus: "PROCESSING", paymentStatus: "PAID", shipment };
  assert.deepEqual(codes(deriveTracking({ ...base, now: Date.parse("2026-12-01T20:00:00Z") })), []);
  assert.deepEqual(codes(deriveTracking({ ...base, now: Date.parse("2026-12-03T10:00:00Z") })), ["TRACKING_UNAVAILABLE"]);
  const t = deriveTracking({ ...base, now: Date.parse("2026-12-03T10:00:00Z") });
  assert.equal(t.currentStage, "PROCESSING");
  assert.equal(t.stages.length, 6);
});

test("each of the six stages carries its fixed emoji and the headline text is unchanged", async () => {
  const { TRACKING_STAGES } = await import("../src/lib/orderTracking.js");
  assert.deepEqual(
    TRACKING_STAGES.map((s) => [s.status, s.emoji, s.title]),
    [
      ["ORDER_PLACED", "🛍️", "Order Placed"],
      ["CONFIRMED", "✅", "Order Confirmed"],
      ["PROCESSING", "📦", "Processing"],
      ["SHIPPED", "🚚", "Shipped"],
      ["OUT_FOR_DELIVERY", "🛵", "Out for Delivery"],
      ["DELIVERED", "🎉", "Delivered"],
    ],
  );
  const t = deriveTracking({ shippingStatus: "PROCESSING", paymentStatus: "PAID", timeline: [hist("PROCESSING", "ADMIN")] });
  assert.equal(t.headline, "Processing");
  assert.equal(t.currentEmoji, "📦");
  const failed = deriveTracking({ shippingStatus: "PENDING", paymentStatus: "FAILED" });
  assert.equal(failed.currentEmoji, null);
  assert.equal(failed.headline, "Payment Failed");
});
