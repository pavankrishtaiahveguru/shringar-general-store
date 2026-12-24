"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError, apiRequest } from "@/lib/apiClient";
import {
  APPROVAL_LABELS,
  CATEGORY_LABELS,
  COURIER_LABELS,
  ISSUE_LABELS,
  REASON_LABELS,
  REFUND_STAGE_LABELS,
  TONE_CLASSES,
  approvalTone,
  exchangeProgress,
  formatDateTime,
  formatMoney,
  formatSubmittedDate,
  formatSubmittedTime,
  refundStageTone,
} from "@/lib/returnExchange";
import RequestStatusBadge from "@/components/returns/RequestStatusBadge";

function Pill({ tone, children }) {
  return (
    <span className={`inline-block border px-3 py-1 font-sans text-[10px] font-bold tracking-[0.12em] ${TONE_CLASSES[tone]}`}>
      {String(children).toUpperCase()}
    </span>
  );
}

function Detail({ label, children }) {
  if (!children) return null;
  return (
    <div className="flex flex-wrap justify-between gap-2 border-t border-[#E5D8C8] py-2 first:border-t-0">
      <dt>{label}</dt>
      <dd className="text-right font-semibold text-[#21130D]">{children}</dd>
    </div>
  );
}

function RefundBreakdown({ breakdown, claim }) {
  if (!breakdown) return null;
  if (!breakdown.calculated) {
    return <p className="rounded-control border border-[#E6D5A9] bg-[#FBF5E6] p-3">{breakdown.note}</p>;
  }
  const rows = [["Item price", formatMoney(breakdown.original_item_amount)]];
  if (breakdown.allocated_discount > 0) rows.push(["Discount allocated", `- ${formatMoney(breakdown.allocated_discount)}`]);
  rows.push(["Refundable item amount", formatMoney(breakdown.refundable_item_amount)]);
  if (claim) {
    if (breakdown.sgs_transport_amount) rows.push(["Transport paid by SGS", formatMoney(breakdown.sgs_transport_amount)]);
    rows.push(["Customer transport deduction", formatMoney(0)]);
  } else {
    rows.push(["Applicable return transport", `- ${formatMoney(breakdown.customer_transport_deduction)}`]);
  }
  return (
    <table className="w-full border border-[#E5D8C8] text-left">
      <caption className="sr-only">Refund breakdown</caption>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label} className="border-t border-[#E5D8C8] first:border-t-0">
            <th scope="row" className="px-3 py-2 font-normal">{label}</th>
            <td className="px-3 py-2 text-right">{value}</td>
          </tr>
        ))}
        <tr className="border-t border-[#E5D8C8] bg-[#FCF8F2] font-bold text-[#21130D]">
          <th scope="row" className="px-3 py-2">Final refund amount</th>
          <td className="px-3 py-2 text-right">{formatMoney(breakdown.final_refund_amount)}</td>
        </tr>
      </tbody>
    </table>
  );
}

function Request({ request }) {
  const [open, setOpen] = useState(false);
  const claim = request.category === "WRONG_DAMAGED";
  const progress = request.type === "EXCHANGE" ? exchangeProgress(request.status) : null;
  const approval = request.approval_state;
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
            {CATEGORY_LABELS[request.category] || (request.type === "EXCHANGE" ? "Exchange" : "Return")} · Order {request.order_number} · {formatSubmittedDate(request.requested_at)}
          </span>
        </span>
        <span className="flex flex-wrap gap-2">
          {approval === "PENDING_APPROVAL" || approval === "OVERDUE" || approval === "REJECTED" ? (
            <Pill tone={approvalTone(approval)}>{approval === "OVERDUE" ? APPROVAL_LABELS.PENDING_APPROVAL : APPROVAL_LABELS[approval]}</Pill>
          ) : (
            <RequestStatusBadge status={request.status} />
          )}
        </span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-[#E5D8C8] p-4 font-sans text-xs text-[#6B5A4E]">
          <dl>
            <Detail label="Request number">{request.reference}</Detail>
            <Detail label="Order number">{request.order_number}</Detail>
            <Detail label="Request type">{CATEGORY_LABELS[request.category] || (request.type === "EXCHANGE" ? "Exchange" : "Return")}</Detail>
            <Detail label="Issue">{ISSUE_LABELS[request.issue_type]}</Detail>
            <Detail label="Request submitted date">{formatSubmittedDate(request.requested_at)}</Detail>
            <Detail label="Request submitted time">{formatSubmittedTime(request.requested_at)}</Detail>
            <Detail label="Current status">
              {approval === "APPROVED" ? <RequestStatusBadge status={request.status} /> : APPROVAL_LABELS[approval === "OVERDUE" ? "PENDING_APPROVAL" : approval]}
            </Detail>
            <Detail label="Decision expected by">{approval === "PENDING_APPROVAL" || approval === "OVERDUE" ? formatDateTime(request.admin_approval_deadline) : null}</Detail>
            <Detail label="Admin decision">{request.decision_at ? `${approval === "REJECTED" ? "Rejected" : "Approved"} on ${formatDateTime(request.decision_at)}` : null}</Detail>
          </dl>
          {approval === "OVERDUE" && (
            <p className="rounded-control border border-[#E6D5A9] bg-[#FBF5E6] p-3">
              Your request is still waiting for review. It has not been approved or rejected; we will email you as soon as a decision is made.
            </p>
          )}
          <ul className="space-y-1">
            {request.items.map((item) => (
              <li key={item.id}>
                {item.product_name}{item.variant_name ? ` · ${item.variant_name}` : ""} × {item.quantity}
              </li>
            ))}
          </ul>
          <p>{claim ? "Issue description" : "Reason"}: {claim ? request.comments || "—" : REASON_LABELS[request.reason_code] || request.reason_code}</p>
          {!claim && request.comments && <p>Your note: {request.comments}</p>}
          {request.rejection_reason && <p className="text-[#9A5147]">Reason for rejection: {request.rejection_reason}</p>}
          {request.customer_message && !request.rejection_reason && <p>Message from the store: {request.customer_message}</p>}
          {claim && approval === "APPROVED" && (
            <p className="rounded-control border border-[#C6D9C6] bg-[#EFF6EE] p-3 text-[#456B43]">
              Shringar General Store covers the applicable return transportation charges for this approved claim.
            </p>
          )}
          {request.return_shipment && (
            <p>
              Return shipment: {COURIER_LABELS[request.return_shipment.carrier] || request.return_shipment.carrier}
              {request.return_shipment.tracking_number ? ` · ${request.return_shipment.tracking_number}` : ""} · {request.return_shipment.status.replace(/_/g, " ").toLowerCase()}
              {request.return_shipment.instructions ? ` — ${request.return_shipment.instructions}` : ""}
            </p>
          )}
          <RefundBreakdown breakdown={request.refund_breakdown} claim={claim} />
          {request.refund_stage && (
            <p className="flex flex-wrap items-center gap-2">
              Refund status: <Pill tone={refundStageTone(request.refund_stage)}>{REFUND_STAGE_LABELS[request.refund_stage]}</Pill>
              {request.refund_stage === "COMPLETED" && request.refund && <span>{formatMoney(request.refund.refunded_amount)} refunded</span>}
              {request.refund_stage === "FAILED" && <span>Our team will retry. No action is needed.</span>}
            </p>
          )}
          {progress && (
            <ol aria-label="Exchange progress" className="space-y-1">
              {progress.map((step) => (
                <li key={step.key} className={step.done ? "font-semibold text-[#456B43]" : "text-[#9A8B7E]"}>
                  {step.done ? "✓" : "○"} {step.label}
                </li>
              ))}
            </ol>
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
                <span className="block text-[#9A8B7E]">{formatDateTime(event.created_at)}</span>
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
