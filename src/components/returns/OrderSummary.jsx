import Image from "next/image";
import { deliveryText, eligibilityRows, formatDateTime } from "@/lib/returnExchange";
import { Notice } from "@/components/returns/formParts";

const rupees = (value) =>
  Number.isFinite(Number(value)) ? `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "";

function Thumb({ item }) {
  return (
    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-control border border-[#E5D8C8] bg-[#F5EBDD]">
      {item.image_url ? (
        <Image src={item.image_url} alt="" fill sizes="64px" unoptimized className="object-cover" />
      ) : (
        <span aria-hidden="true" className="flex h-full w-full items-center justify-center font-heading text-lg text-[#C99524]">
          {(item.product_name || "?").slice(0, 1)}
        </span>
      )}
    </div>
  );
}

// Read-only picture of the order found: items, delivery and which request
// options are open. Every verdict comes from the server's eligibility.
export default function OrderSummary({ view, onReset }) {
  const rows = eligibilityRows(view);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-sans text-[10px] font-bold tracking-[0.3em] text-[#C99524]">ORDER FOUND</p>
          <p className="mt-1 font-heading text-2xl">{view.order.order_number}</p>
          <p className="mt-1 font-sans text-xs text-[#6B5A4E]">
            {deliveryText(view.order)}
            {view.order.created_at ? ` · Placed ${formatDateTime(view.order.created_at)}` : ""}
          </p>
        </div>
        <button type="button" onClick={onReset} className="min-h-11 font-sans text-xs font-semibold text-[#C99524] underline underline-offset-4">
          Use a different order
        </button>
      </div>

      <ul aria-label="Items in this order" className="divide-y divide-[#E5D8C8] rounded-control border border-[#E5D8C8] bg-[#FCF8F2]">
        {view.items.map((item) => (
          <li key={item.order_item_id} className="flex items-center gap-4 p-3">
            <Thumb item={item} />
            <div className="min-w-0 flex-1 font-sans">
              <p className="break-words text-sm font-semibold text-[#21130D]">{item.product_name}</p>
              {item.variant_name && <p className="text-xs text-[#6B5A4E]">{item.variant_name}</p>}
              <p className="mt-1 text-xs text-[#6B5A4E]">
                Qty {item.quantity}
                {rupees(item.unit_price) && ` · ${rupees(item.unit_price)} each`}
              </p>
            </div>
            {item.eligible_quantity < 1 && (
              <span className="shrink-0 rounded-full border border-[#E6D5A9] bg-[#FBF5E6] px-3 py-1 font-sans text-[10px] font-bold tracking-[0.12em] text-[#6B5A4E]">
                REQUEST EXISTS
              </span>
            )}
          </li>
        ))}
      </ul>

      <div className="space-y-2" aria-label="Request windows">
        {rows.map((row) => (
          <Notice key={row.key} tone={row.open ? "success" : "info"}>
            <strong>{row.title}: </strong>{row.open ? "Open. " : "Not available. "}{row.text}
          </Notice>
        ))}
      </div>
    </div>
  );
}
