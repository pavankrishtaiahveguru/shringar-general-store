// Customer-facing order tracking. Exactly six stages are ever shown; courier
// events such as "In Transit" fold into Shipped, and exceptional outcomes are
// separate notices, never stages. Pure functions: no I/O.

export const TRACKING_STAGES = Object.freeze([
  { status: "ORDER_PLACED", title: "Order Placed", emoji: "🛍️", carrierControlled: false },
  { status: "CONFIRMED", title: "Order Confirmed", emoji: "✅", carrierControlled: false },
  { status: "PROCESSING", title: "Processing", emoji: "📦", carrierControlled: false },
  { status: "SHIPPED", title: "Shipped", emoji: "🚚", carrierControlled: true },
  { status: "OUT_FOR_DELIVERY", title: "Out for Delivery", emoji: "🛵", carrierControlled: true },
  { status: "DELIVERED", title: "Delivered", emoji: "🎉", carrierControlled: true },
]);

const RANK = Object.fromEntries(TRACKING_STAGES.map((stage, index) => [stage.status, index]));

// A not-yet-confirmed order ("PENDING") is still at the first stage.
function stageRank(status) {
  const key = String(status || "").toUpperCase();
  if (key === "PENDING") return 0;
  return RANK[key] ?? null;
}

function eventText(event) {
  return String(event?.delhivery_status || "").trim().toLowerCase();
}

// Same carrier wording the backend treats as exceptions: Delhivery's
// "Undelivered" and DTDC's "Not Delivered" are failed attempts, never Delivered.
export function isDeliveryFailedEvent(event) {
  const text = eventText(event);
  return (
    /\b(not|non|un)[\s-]*deliver/.test(text) ||
    ["delivery attempted", "ndr"].includes(text) ||
    /attempt/.test(text)
  );
}

// "complete": the parcel is back with the sender. "pending": on its way back.
export function returnState(event) {
  const text = eventText(event);
  const type = String(event?.delhivery_status_type || "").toUpperCase();
  if (type === "DL" && text === "rto") return "complete";
  if (/returned to origin|rto delivered/.test(text)) return "complete";
  if (type === "RT" || /\brto\b|return/.test(text)) return "pending";
  return null;
}

function sourceOf(entry) {
  return String(entry?.source || "").toUpperCase();
}

// Highest stage that is actually confirmed. Confirmation/processing come from
// the store; Shipped, Out for Delivery and Delivered need evidence from the
// carrier (or, with no carrier shipment, a recorded store/admin update).
function confirmedRank({ shippingStatus, timeline, trackingEvents, shipment }) {
  const claimed = stageRank(shippingStatus);
  if (claimed === null) return null;
  const provider = String(shipment?.provider || "").toUpperCase();
  // With a carrier shipment only that carrier's records count. Without one
  // (Rapido Local) the store's own manual delivery updates are the source.
  const carrierSources = new Set(shipment ? [provider] : ["ADMIN"]);
  const carrierEvidence = new Set();
  for (const entry of timeline || []) {
    if (carrierSources.has(sourceOf(entry))) {
      carrierEvidence.add(String(entry.status || "").toUpperCase());
    }
  }
  for (const event of trackingEvents || []) {
    if (!event?.is_exception && event?.normalized_status) {
      carrierEvidence.add(String(event.normalized_status).toUpperCase());
    }
  }
  for (let rank = claimed; rank >= 0; rank -= 1) {
    const stage = TRACKING_STAGES[rank];
    if (!stage.carrierControlled || carrierEvidence.has(stage.status)) return rank;
  }
  return 0;
}

export function deriveTracking(order = {}) {
  const {
    shippingStatus,
    paymentStatus,
    timeline = [],
    trackingEvents = [],
    shipment = null,
  } = order;
  const status = String(shippingStatus || "").toUpperCase();
  const payment = String(paymentStatus || "").toUpperCase();
  const notices = [];

  const cancelled = status === "CANCELLED";
  const returned = status === "RETURNED";
  const paymentFailed = payment === "FAILED" || payment === "EXPIRED";
  if (paymentFailed) {
    notices.push({
      code: "PAYMENT_FAILED",
      label: "Payment Failed",
      message: "Your payment was not completed, so this order was not confirmed.",
      tone: "error",
    });
  }
  if (cancelled) {
    notices.push({
      code: "ORDER_CANCELLED",
      label: "Order Cancelled",
      message: "This order has been cancelled.",
      tone: "error",
    });
  }
  if (returned) {
    notices.push({
      code: "RETURNED_TO_ORIGIN",
      label: "Returned to Origin",
      message: "The shipment was returned to the store and was not delivered.",
      tone: "error",
    });
  }
  if (payment === "REFUNDED" || payment === "PARTIALLY_REFUNDED") {
    notices.push({
      code: "REFUNDED",
      label: payment === "REFUNDED" ? "Refunded" : "Partially Refunded",
      message:
        payment === "REFUNDED"
          ? "The payment for this order has been refunded."
          : "Part of the payment for this order has been refunded.",
      tone: "info",
    });
  }
  const beforeShipping = (stageRank(status) ?? 0) < 3;
  if (shipment?.creation_status === "FAILED" && !cancelled && beforeShipping) {
    notices.push({
      code: "SHIPMENT_BOOKING_FAILED",
      label: "Shipment Booking Failed",
      message: "We could not book the courier for this order yet. The store will retry.",
      tone: "warn",
    });
  }
  // A booking that is being made, or whose outcome is still being confirmed,
  // is not a failure, and having no AWB yet is not a tracking error.
  if (
    ["IN_PROGRESS", "UNKNOWN"].includes(shipment?.creation_status) &&
    !cancelled &&
    beforeShipping
  ) {
    notices.push({
      code: "SHIPMENT_BOOKING_IN_PROGRESS",
      label: "Shipment Booking In Progress",
      message: "We are arranging the courier for your order. Tracking details will appear once it is booked.",
      tone: "info",
    });
  }

  // A shipment with an AWB that is already past Processing but has produced no
  // carrier update at all.
  const rank = confirmedRank({ shippingStatus, timeline, trackingEvents, shipment });
  // Booked but silent for a day: tracking is not reaching us. Before that, a
  // missing first scan is normal and is not reported as an error.
  const bookedAt = new Date(shipment?.shipment_created_at || "").getTime();
  const bookedLongAgo =
    Number.isFinite(bookedAt) && (order.now ?? Date.now()) - bookedAt > 24 * 60 * 60 * 1000;
  const noCarrierData =
    !shipment?.latest_status && (trackingEvents || []).length === 0;
  if (
    shipment?.creation_status === "CREATED" &&
    shipment?.awb &&
    noCarrierData &&
    !cancelled &&
    !returned &&
    rank !== null &&
    rank < 5 &&
    (rank >= 3 || bookedLongAgo)
  ) {
    notices.push({
      code: "TRACKING_UNAVAILABLE",
      label: "Tracking Unavailable",
      message: "Courier tracking updates are not available yet. Please check again later.",
      tone: "warn",
    });
  }

  // The latest carrier event decides whether a delivery attempt failed or the
  // parcel is being (or has been) returned.
  const latestCarrierEvent = [...(trackingEvents || [])]
    .filter((event) => event?.event_timestamp)
    .sort((a, b) => new Date(b.event_timestamp) - new Date(a.event_timestamp))[0];
  const returning = latestCarrierEvent ? returnState(latestCarrierEvent) : null;
  const returnedByCarrier = returning === "complete" && !returned;
  if (returning && status !== "DELIVERED" && !returned && !cancelled) {
    notices.push(
      returning === "complete"
        ? {
            code: "RETURNED_TO_ORIGIN",
            label: "Returned to Origin",
            message: "The shipment was returned to the store and was not delivered.",
            tone: "error",
          }
        : {
            code: "RETURNING_TO_ORIGIN",
            label: "Returning to Origin",
            message: "The courier is returning this shipment to the store.",
            tone: "warn",
          },
    );
  }
  // Rapido Local has no courier events: a failed attempt is an admin-recorded
  // note on the timeline, shown only until a later update supersedes it.
  const latestNote = [...(timeline || [])]
    .sort((a, b) => new Date(b.event_timestamp) - new Date(a.event_timestamp))[0];
  const rapidoFailed =
    !shipment && latestNote?.event_type === "DELIVERY_FAILED" && status === "OUT_FOR_DELIVERY";
  if (rapidoFailed && !cancelled) {
    notices.push({
      code: "DELIVERY_FAILED",
      label: "Delivery Failed",
      message: "The delivery attempt was unsuccessful. The store will arrange another attempt.",
      tone: "warn",
    });
  }
  if (
    latestCarrierEvent &&
    !returning &&
    isDeliveryFailedEvent(latestCarrierEvent) &&
    status !== "DELIVERED" &&
    !returned &&
    !cancelled
  ) {
    notices.push({
      code: "DELIVERY_FAILED",
      label: "Delivery Failed",
      message:
        latestCarrierEvent.customer_message ||
        "The courier could not complete delivery. Another attempt may be made.",
      tone: "warn",
    });
  }

  // Cancelled, unpaid, failed-payment and returned orders never show a
  // delivery timeline: no stage there would be true.
  const hideStages = cancelled || returned || returnedByCarrier || paymentFailed;
  const currentRank = rank;
  const stages = TRACKING_STAGES.map((stage, index) => ({
    ...stage,
    state:
      hideStages || currentRank === null
        ? "upcoming"
        : index < currentRank
          ? "complete"
          : index === currentRank
            ? status === "DELIVERED" && index === 5
              ? "complete"
              : "current"
            : "upcoming",
  }));
  const current = hideStages || currentRank === null ? null : TRACKING_STAGES[currentRank];
  const headline = hideStages
    ? notices[0]?.label || "Order update"
    : current
      ? current.title
      : "Order update";

  return {
    stages,
    showStages: !hideStages && currentRank !== null,
    currentStage: current?.status || null,
    currentEmoji: current?.emoji || null,
    headline,
    notices,
  };
}

// Short label for order lists, where no carrier events are loaded. It trusts
// the stored status, which the server only advances for carrier milestones
// from carrier data.
export function orderStatusLabel(shippingStatus, paymentStatus) {
  const status = String(shippingStatus || "").toUpperCase();
  const payment = String(paymentStatus || "").toUpperCase();
  if (payment === "FAILED" || payment === "EXPIRED") return "Payment Failed";
  if (status === "CANCELLED") return "Order Cancelled";
  if (status === "RETURNED") return "Returned to Origin";
  const rank = stageRank(status);
  return rank === null ? "Order Placed" : TRACKING_STAGES[rank].title;
}
