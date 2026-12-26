// The seven steps shown on the Track Order page, derived from the same data and
// rules as the account timeline (lib/orderTracking.js). Pure functions.
import { deriveTracking } from "./orderTracking.js";

export const PROGRESS_STEPS = Object.freeze([
  { key: "CONFIRMED", title: "Order confirmed" },
  { key: "PAID", title: "Payment confirmed" },
  { key: "PROCESSING", title: "Processing" },
  { key: "SHIPPED", title: "Shipped" },
  { key: "IN_TRANSIT", title: "In transit" },
  { key: "OUT_FOR_DELIVERY", title: "Out for delivery" },
  { key: "DELIVERED", title: "Delivered" },
]);

const STAGE_ORDER = ["ORDER_PLACED", "CONFIRMED", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"];
const PAID = ["PAID", "PARTIALLY_REFUNDED", "REFUNDED"];

export function deriveProgress(order) {
  const events = order.tracking_events || [];
  const timeline = order.timeline || [];
  const tracking = deriveTracking({
    shippingStatus: order.shipping_status,
    paymentStatus: order.payment_status,
    timeline,
    trackingEvents: events,
    shipment: order.shipment,
  });
  // -1 when the stages are hidden (cancelled, returned, payment failed).
  const rank = tracking.showStages ? STAGE_ORDER.indexOf(tracking.currentStage) : -1;
  const inTransit = events.find(
    (event) => !event.is_exception && /in[\s-]?transit/i.test(event.delhivery_status || ""),
  );
  const at = (status) =>
    timeline.find((entry) => entry.status === status && !entry.event_type)?.event_timestamp || null;
  const done = {
    CONFIRMED: rank >= 1,
    PAID: rank >= 0 && PAID.includes(order.payment_status),
    PROCESSING: rank >= 2,
    SHIPPED: rank >= 3,
    IN_TRANSIT: rank >= 4 || (rank >= 3 && Boolean(inTransit)),
    OUT_FOR_DELIVERY: rank >= 4,
    DELIVERED: rank >= 5,
  };
  const current = PROGRESS_STEPS.reduce((last, step, index) => (done[step.key] ? index : last), -1);
  return {
    headline: tracking.headline,
    notices: tracking.notices,
    showSteps: tracking.showStages,
    steps: PROGRESS_STEPS.map((step, index) => ({
      ...step,
      state: !done[step.key] ? "upcoming" : index === current && step.key !== "DELIVERED" ? "current" : "complete",
      timestamp: !done[step.key]
        ? null
        : step.key === "IN_TRANSIT"
          ? inTransit?.event_timestamp || null
          : step.key === "PAID"
            ? null
            : at(step.key),
    })),
  };
}
