const STAGES = [
  { status: "ORDER_PLACED", title: "Order Placed" },
  { status: "CONFIRMED", title: "Confirmed" },
  { status: "PROCESSING", title: "Processing" },
  { status: "SHIPPED", title: "Shipped", carrierControlled: true },
  { status: "OUT_FOR_DELIVERY", title: "Out for Delivery", carrierControlled: true },
  { status: "DELIVERED", title: "Delivered", carrierControlled: true },
];

function formatStatus(value) {
  return String(value || "Update")
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatTimestamp(value) {
  if (!value) return "Timestamp unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Timestamp unavailable"
    : new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function normalizeTimelineEvent(event, index) {
  return {
    id: `timeline-${event.id ?? `${event.status || "event"}-${event.event_timestamp || index}-${index}`}`,
    status: String(event.status || "").toUpperCase(),
    title: formatStatus(event.status),
    description: event.description,
    source: event.source,
    location: null,
    timestamp: event.event_timestamp,
    isException: false,
  };
}

function normalizeTrackingEvent(event, index, provider = "DELHIVERY") {
  return {
    id: `tracking-${event.id ?? `${event.delhivery_status || "event"}-${event.event_timestamp || index}-${index}`}`,
    status: String(event.normalized_status || "").toUpperCase(),
    title: formatStatus(event.delhivery_status || event.normalized_status),
    description: event.customer_message || event.delhivery_status,
    source: provider,
    location: event.location,
    timestamp: event.event_timestamp,
    isException: Boolean(event.is_exception),
  };
}

function makeEvents(timeline, trackingEvents, provider = "DELHIVERY") {
  const deduplicated = new Map();
  timeline.map(normalizeTimelineEvent).forEach((event) => {
    const key = `${event.source}|${event.status}|${event.timestamp}`;
    deduplicated.set(key, event);
  });
  trackingEvents.map((event, index) => normalizeTrackingEvent(event, index, provider)).forEach((event) => {
    const key = `${event.source}|${event.status}|${event.timestamp}`;
    deduplicated.set(key, event);
  });
  return [...deduplicated.values()].sort(
    (left, right) => new Date(left.timestamp) - new Date(right.timestamp),
  );
}

function safeTrackingUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function OrderTimeline({
  timeline = [],
  trackingEvents = [],
  shipment,
  currentStatus,
  orderId,
}) {
  const provider = String(shipment?.provider || "DELHIVERY").toUpperCase();
  const events = makeEvents(timeline, trackingEvents, provider);
  const normalizedCurrentStatus = String(currentStatus || "").toUpperCase();
  const exceptionEvents = events.filter((event) => event.isException);
  const recordedEvents = events.filter((event) => !event.isException);
  const trackingUrl = safeTrackingUrl(shipment?.tracking_url);
  // Without a carrier shipment (Rapido Local), delivery progress is recorded
  // manually by an admin, so those entries are the source of truth. Orders with a
  // carrier shipment still accept only that carrier's events for these stages.
  const carrierSources = new Set(shipment ? [provider] : [provider, "ADMIN"]);
  const stages = STAGES.map((stage) => {
    const stageEvents = events.filter((event) => (
      event.status === stage.status &&
      (!stage.carrierControlled || carrierSources.has(event.source))
    ));
    const event = stageEvents.at(-1) || null;
    const isCurrent =
      normalizedCurrentStatus === stage.status &&
      (!stage.carrierControlled || Boolean(event));
    return {
      ...stage,
      event,
      isCurrent,
      isComplete: Boolean(event) && !isCurrent,
    };
  });

  return (
    <section className="mt-5 border border-[#E5D8C8] bg-white p-4 sm:p-5">
      <h3 className="font-heading text-lg text-[#21130D]">Order timeline</h3>
      {shipment?.latest_status && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B5A4E]">
          <span>
            Latest carrier update: {shipment.latest_status}
            {shipment.latest_location ? ` · ${shipment.latest_location}` : ""}
          </span>
          {shipment.latest_event_timestamp && (
            <time dateTime={shipment.latest_event_timestamp}>
              {formatTimestamp(shipment.latest_event_timestamp)}
            </time>
          )}
          {shipment?.awb && (
            <p className="mt-3 text-xs text-[#6B5A4E]">
              {shipment.service_name || shipment.carrier_service || shipment.provider}
              {" · "}AWB {shipment.awb}
            </p>
          )}
          {trackingUrl && (
            <a
              href={trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#8B681B] underline"
            >
              Track shipment
            </a>
          )}
          {provider === "DTDC" && shipment?.label_file_path && orderId && (
            <button
              type="button"
              onClick={() =>
                downloadDtdcCustomerLabel({
                  orderId,
                  orderNumber: shipment.awb,
                }).catch((error) =>
                  window.alert(error.message || "Unable to download the DTDC label."),
                )
              }
              className="text-xs font-semibold text-[#8B681B] underline"
            >
              Download shipping label
            </button>
          )}
        </div>
      )}

      <ol aria-label="Order progress" className="mt-5 space-y-4">
        {stages.map((stage, index) => {
          const state = stage.isCurrent
            ? "Current"
            : stage.isComplete
              ? "Complete"
              : "Pending";
          const markerClass = stage.isCurrent
            ? "border-[#C99524] bg-[#C99524] text-white"
            : stage.isComplete
              ? "border-[#8B681B] bg-[#F5EBDD] text-[#6B4E10]"
              : "border-[#D9C9B8] bg-[#FCF8F2] text-[#9A8B7E]";
          return (
            <li
              key={stage.status}
              className="grid grid-cols-[28px_minmax(0,1fr)] gap-3"
            >
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-bold ${markerClass}`}
              >
                {stage.isComplete ? "✓" : index + 1}
              </span>
              <div className="min-w-0 border-b border-[#F0E7DC] pb-3 last:border-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#21130D]">
                    {stage.title}
                  </p>
                  <span
                    className={`text-[9px] font-bold uppercase tracking-[0.12em] ${
                      stage.isCurrent
                        ? "text-[#8B681B]"
                        : stage.isComplete
                          ? "text-[#6B5A4E]"
                          : "text-[#9A8B7E]"
                    }`}
                  >
                    {state}
                  </span>
                </div>
                {stage.event && (
                  <>
                    {stage.event.description && (
                      <p className="mt-1 text-xs leading-5 text-[#6B5A4E]">
                        {stage.event.description}
                      </p>
                    )}
                    <p className="mt-1 text-[10px] text-[#9A8B7E]">
                      {formatTimestamp(stage.event.timestamp)}
                      {stage.event.source
                        ? ` · ${formatStatus(stage.event.source)}`
                        : ""}
                    </p>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {exceptionEvents.length > 0 && (
        <section
          aria-label="Shipping exceptions"
          className="mt-5 border border-[#E6C7C2] bg-[#FBF0EE] p-4"
        >
          <h4 className="text-xs font-bold text-[#9A5147]">
            Shipping exceptions
          </h4>
          <ul className="mt-3 space-y-3">
            {exceptionEvents.map((event) => (
              <li key={event.id}>
                <p className="text-xs font-semibold text-[#7F3E35]">
                  {event.title}
                </p>
                {event.description && (
                  <p className="mt-1 text-xs leading-5 text-[#6B5A4E]">
                    {event.description}
                  </p>
                )}
                <p className="mt-1 text-[10px] text-[#9A8B7E]">
                  {formatTimestamp(event.timestamp)}
                  {event.location ? ` · ${event.location}` : ""}
                  {event.source ? ` · ${formatStatus(event.source)}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {shipment?.latest_exception_message && exceptionEvents.length === 0 && (
        <p className="mt-4 border-l-2 border-[#C99524] pl-3 text-xs leading-5 text-[#6B5A4E]">
          Latest carrier exception: {shipment.latest_exception_message}
        </p>
      )}

      {recordedEvents.length > 0 ? (
        <details className="mt-5 border-t border-[#E5D8C8] pt-4">
          <summary className="cursor-pointer text-xs font-semibold text-[#6B5A4E]">
            All recorded updates ({recordedEvents.length})
          </summary>
          <ol className="mt-4 space-y-3">
            {recordedEvents.map((event) => (
              <li
                key={event.id}
                className="border-l-2 border-[#E5D8C8] pl-3"
              >
                <p className="text-xs font-semibold text-[#21130D]">
                  {event.title}
                </p>
                {event.description && (
                  <p className="mt-1 text-xs leading-5 text-[#6B5A4E]">
                    {event.description}
                  </p>
                )}
                <p className="mt-1 text-[10px] text-[#9A8B7E]">
                  {formatTimestamp(event.timestamp)}
                  {event.location ? ` · ${event.location}` : ""}
                  {event.source ? ` · ${formatStatus(event.source)}` : ""}
                </p>
              </li>
            ))}
          </ol>
        </details>
      ) : (
        <p className="mt-4 text-xs text-[#6B5A4E]">No recorded order updates yet.</p>
      )}
    </section>
  );
}
import { downloadDtdcCustomerLabel } from "@/lib/apiClient";
