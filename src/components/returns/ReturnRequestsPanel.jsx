"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, apiRequest } from "@/lib/apiClient";
import { REASON_LABELS, COURIER_LABELS, formatDate, formatMoney } from "@/lib/returnExchange";
import RequestStatusBadge from "@/components/returns/RequestStatusBadge";

function Request({ request }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="rounded-control border border-[#E5D8C8] bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left"
      >
        <span>
          <span className="block font-sans text-sm font-bold">{request.reference}</span>
          <span className="block font-sans text-xs text-[#6B5A4E]">
            {request.type === "EXCHANGE" ? "Exchange" : "Return"} · Order {request.order_number} · {formatDate(request.requested_at)}
          </span>
        </span>
        <RequestStatusBadge status={request.status} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-[#E5D8C8] p-4 font-sans text-xs text-[#6B5A4E]">
          <ul className="space-y-1">
            {request.items.map((item) => (
              <li key={item.id}>
                {item.product_name}{item.variant_name ? ` · ${item.variant_name}` : ""} × {item.quantity}
                
              </li>
            ))}
          </ul>
          <p>Reason: {REASON_LABELS[request.reason_code] || request.reason_code}</p>
          {request.rejection_reason && <p className="text-[#9A5147]">Reason for rejection: {request.rejection_reason}</p>}
          {request.customer_message && <p>Message from the store: {request.customer_message}</p>}
          {request.return_shipment && (
            <p>
              Return shipment: {COURIER_LABELS[request.return_shipment.carrier] || request.return_shipment.carrier}
              {request.return_shipment.tracking_number ? ` · ${request.return_shipment.tracking_number}` : ""} · {request.return_shipment.status.replace(/_/g, " ").toLowerCase()}
              {request.return_shipment.instructions ? ` — ${request.return_shipment.instructions}` : ""}
            </p>
          )}
          {request.refund && (
            <p>
              Refund: {request.refund.status === "PROCESSED" ? `${formatMoney(request.refund.refunded_amount)} refunded` : "in progress"}
            </p>
          )}
          {request.replacement_order && (
            <p>
              Replacement order {request.replacement_order.order_number} · {request.replacement_order.shipping_status.replace(/_/g, " ").toLowerCase()}. Track it under My Orders.
            </p>
          )}
          <ol className="space-y-2 border-l border-[#E5D8C8] pl-4">
            {request.history.map((event, index) => (
              <li key={`${event.created_at}-${index}`}>
                <span className="font-semibold text-[#21130D]">{event.note || event.event_type.replace(/_/g, " ").toLowerCase()}</span>
                <span className="block text-[#9A8B7E]">{formatDate(event.created_at)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </li>
  );
}

export default function ReturnRequestsPanel({ isGuest }) {
  const [state, setState] = useState({ loading: !isGuest, requests: [], error: "" });

  useEffect(() => {
    if (isGuest) return undefined;
    let active = true;
    apiRequest("customer/returns", { cache: "no-store" })
      .then((response) => active && setState({ loading: false, requests: response.data.requests, error: "" }))
      .catch((error) =>
        active &&
        setState({
          loading: false,
          requests: [],
          error: error instanceof ApiError && error.status < 500 ? error.message : "Unable to load your requests right now.",
        }),
      );
    return () => {
      active = false;
    };
  }, [isGuest]);

  return (
    <section className="rounded-card border border-[#E5D8C8] bg-[#FCF8F2] p-5 shadow-[0_8px_24px_rgba(74,46,24,0.04)] sm:p-7 lg:p-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-[#E5D8C8] pb-5">
        <div>
          <p className="mb-2 font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">RETURNS & EXCHANGES</p>
          <h2 className="font-heading text-2xl leading-tight sm:text-3xl">Your requests</h2>
        </div>
        <Link href="/return-exchange" className="inline-flex min-h-11 items-center border border-[#21130D] px-5 font-sans text-[11px] font-bold tracking-[0.14em] hover:bg-[#F5EBDD]">
          NEW REQUEST
        </Link>
      </div>
      {isGuest ? (
        <p className="font-sans text-sm text-[#6B5A4E]">
          Guest requests aren&apos;t listed here. Use your order number on the{" "}
          <Link href="/return-exchange" className="font-semibold text-[#C99524] underline underline-offset-4">return page</Link>{" "}
          and keep your request reference.
        </p>
      ) : state.loading ? (
        <p aria-busy="true" className="font-sans text-sm text-[#6B5A4E]">Loading…</p>
      ) : state.error ? (
        <p role="alert" className="font-sans text-sm text-[#9A5147]">{state.error}</p>
      ) : state.requests.length === 0 ? (
        <p className="font-sans text-sm text-[#6B5A4E]">You haven&apos;t requested any returns or exchanges.</p>
      ) : (
        <ul className="space-y-3">
          {state.requests.map((request) => (
            <Request key={request.id} request={request} />
          ))}
        </ul>
      )}
    </section>
  );
}
