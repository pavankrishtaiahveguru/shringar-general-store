import { downloadDtdcCustomerLabel } from "@/lib/apiClient";
import { deriveTracking } from "@/lib/orderTracking";

function formatStatus(value) {
  return String(value || "Update")
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatSource(value) {
  const key = String(value || "").toUpperCase();
  return { DTDC: "DTDC", DELHIVERY: "Delhivery", ADMIN: "Store", SYSTEM: "System" }[key] || formatStatus(value);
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
    title: event.event_type === "DELIVERY_FAILED" ? "Delivery Failed" : formatStatus(event.status),
    eventType: event.event_type || null,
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

const NOTICE_STYLES = {
  error: "border-[#E6C7C2] bg-[#FBF0EE] text-[#7F3E35]",
  warn: "border-[#E8D9A8] bg-[#FBF6E6] text-[#7A5C10]",
  info: "border-[#D5DDE6] bg-[#F1F5F9] text-[#3F5468]",
};

const PROVIDER_NAMES = { DELHIVERY: "Delhivery", DTDC: "DTDC", RAPIDO: "Rapido" };

export default function OrderTimeline({
  timeline = [],
  trackingEvents = [],
  shipment,
  currentStatus,
  paymentStatus,
  carrier,
  serviceName,
  orderId,
}) {
  const provider = String(shipment?.provider || "DELHIVERY").toUpperCase();
  const events = makeEvents(timeline, trackingEvents, provider);
  const exceptionEvents = events.filter((event) => event.isException);
  const recordedEvents = events.filter((event) => !event.isException);
  const trackingUrl = safeTrackingUrl(shipment?.tracking_url);
  const tracking = deriveTracking({
    shippingStatus: currentStatus,
    paymentStatus,
    timeline,
    trackingEvents,
    shipment,
  });
  const carrierSources = new Set(shipment ? [provider] : [provider, "ADMIN"]);
  const stages = tracking.stages.map((stage) => {
    const stageEvents = events.filter((event) => (
      event.status === stage.status &&
      !event.eventType &&
      (!stage.carrierControlled || carrierSources.has(event.source))
    ));
    return {
      ...stage,
      event: stage.state === "upcoming" ? null : stageEvents.at(-1) || null,
      isCurrent: stage.state === "current",
      isComplete: stage.state === "complete",
    };
  });
  // "Delhivery Surface", "DTDC Standard", "Rapido · Local Kamareddy Delivery".
  const carrierLabel =
    PROVIDER_NAMES[String(carrier || (shipment ? provider : "")).toUpperCase()] || null;
  const serviceLabel = shipment?.service_name || serviceName || null;
  const courierName =
    carrierLabel && serviceLabel
      ? serviceLabel.toLowerCase().includes(carrierLabel.toLowerCase())
        ? serviceLabel
        : `${carrierLabel} · ${serviceLabel}`
      : carrierLabel || serviceLabel;
  const awb = shipment?.awb || null;

  return (
    <section className="mt-5 border border-[#E5D8C8] bg-white p-4 sm:p-5">
      <h3 className="font-heading text-lg text-[#21130D]">Order timeline</h3>
      <div className="mt-3 bg-[#FCF8F2] p-3" aria-live="polite">
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#9A8B7E]">
          Current status
        </p>
        <p className="mt-1 text-base font-semibold text-[#21130D]" data-testid="current-status">
          {tracking.currentEmoji && (
            <span aria-hidden="true" className="mr-2 text-[15px] leading-none">{tracking.currentEmoji}</span>
          )}
          {tracking.headline}
        </p>
        {(courierName || awb || trackingUrl) && (
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B5A4E]">
            {courierName && <span>Courier: {courierName}</span>}
            {awb && <span>AWB {awb}</span>}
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
            {provider === "DTDC" && (shipment?.has_label || shipment?.label_file_path) && orderId && (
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
          </p>
        )}
      </div>
      {tracking.notices.length > 0 && (
        <ul aria-label="Order alerts" className="mt-3 space-y-2">
          {tracking.notices.map((notice) => (
            <li
              key={notice.code}
              className={`border px-3 py-2 text-xs leading-5 ${NOTICE_STYLES[notice.tone] || NOTICE_STYLES.info}`}
            >
              <span className="font-semibold">{notice.label}</span>
              <span className="block">{notice.message}</span>
            </li>
          ))}
        </ul>
      )}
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
        </div>
      )}

      {tracking.showStages && (
      <ol aria-label="Order progress" className="mt-5 space-y-4">
        {stages.map((stage) => {
          const state = stage.isCurrent
            ? "Current"
            : stage.isComplete
              ? "Complete"
              : "Pending";
          const markerClass = stage.isCurrent
            ? "border-[#C99524] bg-[#C99524] shadow-[0_0_0_3px_rgba(201,149,36,0.25)]"
            : stage.isComplete
              ? "border-[#8B681B] bg-[#F5EBDD]"
              : "border-[#D9C9B8] bg-[#FCF8F2] opacity-60 grayscale";
          return (
            <li
              key={stage.status}
              className="grid grid-cols-[28px_minmax(0,1fr)] gap-3"
              aria-current={stage.isCurrent ? "step" : undefined}
            >
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 items-center justify-center rounded-full border text-[13px] leading-none ${markerClass}`}
              >
                {stage.emoji}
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
                        ? ` · ${formatSource(stage.event.source)}`
                        : ""}
                    </p>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      )}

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
                  {event.source ? ` · ${formatSource(event.source)}` : ""}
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
                  {event.source ? ` · ${formatSource(event.source)}` : ""}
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
