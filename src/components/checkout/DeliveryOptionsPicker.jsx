"use client";

import { groupDeliveryServices } from "@/lib/deliveryGroups";

// Presentation only. Quotes, availability, prices and selection state all come
// from the checkout page, which gets them from the server-verified quote.

// Customer-facing names. Only services the page passes in are ever shown.
const DISPLAY = {
  DELHIVERY_SURFACE: { name: "Delhivery Surface", brand: "Delhivery" },
  DTDC_SURFACE: { name: "DTDC Surface", brand: "DTDC" },
  DTDC_AIR: { name: "DTDC Air", brand: "DTDC" },
  RAPIDO_LOCAL: { name: "Rapido Delivery", brand: "Rapido", note: "Local Kamareddy" },
};

function Badge({ tone, children }) {
  const styles = {
    ok: "bg-[#E3F4E6] text-[#2E7D46]",
    off: "bg-[#F6E4E0] text-[#A65346]",
    wait: "bg-[#F1EBE2] text-[#6B5A4E]",
  };
  return (
    <span
      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold leading-4 ${styles[tone]}`}
    >
      {children}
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
    <div className="space-y-4 font-sans">
      {groups.map((group) => {
        const groupSelected = group.items.some((item) => item.service === selected);
        return (
          <section
            key={group.id}
            aria-labelledby={`delivery-group-${group.id}`}
            className={`rounded-[1.25rem] border p-4 transition-colors ${
              groupSelected
                ? "border-[#C99524] bg-[#FBF1DA]/60"
                : "border-[#E5D8C8] bg-[#FFFCF5]"
            }`}
          >
            <h3
              id={`delivery-group-${group.id}`}
              className="mb-2 flex items-center gap-2 text-base font-semibold text-[#8A5A12]"
            >
              <span aria-hidden="true">{group.icon}</span>
              {group.title}
            </h3>
            <div className="space-y-1">
              {group.items.map((service) => {
                const option = quote?.deliveryOptions?.find(
                  (entry) => entry.service === service.service,
                );
                const available = Boolean(option?.available);
                const isSelected = selected === service.service;
                const display = DISPLAY[service.service] || {
                  name: `${service.carrier_name} ${service.service_name}`,
                  brand: service.carrier_name,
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
                return (
                  <label
                    key={service.service}
                    className={`flex min-h-14 items-start gap-3 rounded-xl px-2 py-2.5 transition-colors ${
                      available && !disabled
                        ? "cursor-pointer hover:bg-[#F7EBCB]/50"
                        : "cursor-not-allowed opacity-70"
                    } ${isSelected ? "bg-[#F7EBCB]/70" : ""}`}
                  >
                    <input
                      type="radio"
                      name="delivery-service"
                      value={service.service}
                      checked={isSelected}
                      disabled={!available || disabled}
                      onChange={() => available && onSelect(service.service)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[#B7841A]"
                      aria-label={`${service.carrier_name}, ${service.service_name}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-[15px] font-semibold leading-5 text-[#3B2A1E]">
                        {display.name}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#6B5A4E]">
                        {display.note || ""}
                        {display.note && estimate ? " · " : ""}
                        {estimate ? `Est. ${estimate.replace(/^Est\.?\s*/i, "")}` : ""}
                      </span>
                      {!available && !loadingQuote && (
                        <span className="mt-1 block text-xs leading-4 text-[#8A6256]">
                          {reason}
                        </span>
                      )}
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1 text-right">
                      <span className="text-[15px] font-bold tabular-nums text-[#3B2A1E]">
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
  );
}
