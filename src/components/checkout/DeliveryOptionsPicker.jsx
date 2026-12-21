"use client";

import { groupDeliveryServices } from "@/lib/deliveryGroups";

// Presentation only. Quotes, availability, prices and selection state all come
// from the checkout page, which gets them from the server-verified quote.
//
// Sizes follow the design reference proportionally: every measurement is a
// share of the card width (cqw), so the layout looks the same on a 360px or a
// 430px phone. max() keeps text readable if a container is very narrow.

const DISPLAY = {
  DELHIVERY_SURFACE: { name: "Delhivery Surface" },
  DTDC_STANDARD: { name: "DTDC Standard" },
  RAPIDO_LOCAL: { name: "Rapido Delivery", note: "Est. Within 24 Hours (Local Kamareddy)" },
};

const SANS = "var(--font-body), system-ui, sans-serif";
const T = {
  group: { fontSize: "max(15px, 4.3cqw)", lineHeight: 1.25, fontFamily: SANS },
  name: { fontSize: "max(14px, 4cqw)", lineHeight: 1.25 },
  note: { fontSize: "max(12px, 3.5cqw)", lineHeight: 1.3 },
  reason: { fontSize: "max(11px, 3cqw)", lineHeight: 1.3 },
  price: { fontSize: "max(15px, 4.4cqw)", lineHeight: 1.2 },
  badge: {
    fontSize: "max(11px, 3.3cqw)",
    lineHeight: 1.2,
    padding: "max(3px, 1cqw) max(7px, 2.1cqw)",
  },
  radio: { width: "max(24px, 5.6cqw)", height: "max(24px, 5.6cqw)" },
};

function Badge({ tone, children }) {
  const styles = {
    ok: "bg-[#DDF3E3] text-[#2F7F49]",
    off: "bg-[#F6E4E0] text-[#A65346]",
    wait: "bg-[#F1EBE2] text-[#7A6A5C]",
  };
  return (
    <span
      style={T.badge}
      className={`inline-block whitespace-nowrap rounded-[0.5rem] font-medium ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

function Radio({ checked, disabled, onChange, label, value }) {
  return (
    <span className="relative mt-[0.15em] inline-flex shrink-0" style={T.radio}>
      <input
        type="radio"
        name="delivery-service"
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        aria-label={label}
        className="peer absolute inset-0 h-full w-full cursor-[inherit] appearance-none rounded-full border-[1.5px] border-[#DCCDB4] bg-[#FFFDF8] outline-none transition-colors checked:border-[#B98B2E] checked:bg-[#B98B2E] focus-visible:ring-2 focus-visible:ring-[#C99524]/50 focus-visible:ring-offset-2"
      />
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 m-auto h-[56%] w-[56%] text-white opacity-0 transition-opacity peer-checked:opacity-100"
      >
        <path
          d="M4.5 10.5l3.5 3.5 7.5-8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default function DeliveryOptionsPicker({
  services,
  quote,
  loadingQuote,
  quoteError,
  selected,
  disabled,
  onSelect,
  formatPrice,
  fallbackReason,
  hasPincode,
}) {
  const groups = groupDeliveryServices(services);
  return (
    <div
      className="font-sans text-[#2A1A10]"
      style={{ containerType: "inline-size" }}
    >
      <div className="space-y-[max(12px,3.7cqw)]">
        {groups.map((group) => {
          const groupSelected = group.items.some((item) => item.service === selected);
          return (
            <section
              key={group.id}
              aria-labelledby={`delivery-group-${group.id}`}
              className={`rounded-[max(14px,3.3cqw)] border transition-colors ${
                groupSelected
                  ? "border-[#CDA24C] bg-[#FBF1DD]"
                  : "border-[#E6D6B8] bg-[#FFFCF5]"
              }`}
              style={{ padding: "max(12px,3.4cqw) max(12px,4.1cqw) max(8px,2cqw)" }}
            >
              <h3
                id={`delivery-group-${group.id}`}
                style={T.group}
                className="flex items-center gap-[0.5em] font-semibold text-[#A8782A]"
              >
                <span aria-hidden="true">{group.icon}</span>
                {group.title}
              </h3>
              <div className="mt-[max(4px,1cqw)]">
                {group.items.map((service) => {
                  const option = quote?.deliveryOptions?.find(
                    (entry) => entry.service === service.service,
                  );
                  const available = Boolean(option?.available);
                  const isSelected = selected === service.service;
                  const display = DISPLAY[service.service] || {
                    name: `${service.carrier_name} ${service.service_name}`,
                  };
                  const reason =
                    option?.reason ||
                    (quoteError
                      ? fallbackReason[service.service]
                      : !quote
                        ? hasPincode
                          ? "Checking availability..."
                          : "Enter a delivery pincode to check."
                        : "This service is unavailable for this delivery.");
                  const estimate =
                    available && typeof option?.estimated_delivery === "string"
                      ? option.estimated_delivery
                      : null;
                  const interactive = available && !disabled;
                  const subline = [
                    display.note,
                    estimate ? `Est. ${estimate.replace(/^Est\.?\s*/i, "")}` : null,
                  ].filter(Boolean);
                  return (
                    <label
                      key={service.service}
                      className={`flex items-start rounded-[max(10px,2.4cqw)] transition-colors ${
                        interactive ? "cursor-pointer" : "cursor-not-allowed"
                      } ${!interactive ? "opacity-80" : ""} ${
                        isSelected ? "bg-[#F6E6C4]/60" : interactive ? "hover:bg-[#F6E6C4]/35" : ""
                      }`}
                      style={{
                        gap: "max(10px,2.6cqw)",
                        padding: "max(8px,2cqw) 0",
                        minHeight: "max(48px,13cqw)",
                      }}
                    >
                      <Radio
                        value={service.service}
                        label={`${service.carrier_name}, ${service.service_name}`}
                        checked={isSelected}
                        disabled={!interactive}
                        onChange={() => interactive && onSelect(service.service)}
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          style={T.name}
                          className="block break-words font-semibold text-[#2A1A10]"
                        >
                          {display.name}
                        </span>
                        {subline.length > 0 && (
                          <span style={T.note} className="mt-[0.25em] block text-[#7A6A5C]">
                            {subline.join(" · ")}
                          </span>
                        )}
                        {!available && !loadingQuote && reason && (
                          <span
                            style={T.reason}
                            title={reason}
                            className="mt-[0.25em] line-clamp-2 text-[#8A6256]"
                          >
                            {reason}
                          </span>
                        )}
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-[max(4px,1cqw)] text-right">
                        <span
                          style={T.price}
                          className="font-bold tabular-nums text-[#2A1A10]"
                        >
                          {available
                            ? formatPrice(option.amount)
                            : loadingQuote
                              ? "…"
                              : "—"}
                        </span>
                        {loadingQuote ? (
                          <Badge tone="wait">Checking</Badge>
                        ) : available ? (
                          <Badge tone="ok">Available</Badge>
                        ) : quoteError ? (
                          <Badge tone="wait">Not verified</Badge>
                        ) : quote ? (
                          <Badge tone="off">Unavailable</Badge>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
