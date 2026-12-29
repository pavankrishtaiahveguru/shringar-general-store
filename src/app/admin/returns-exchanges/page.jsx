"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import AdminModal from "@/components/admin/common/AdminModal";
import { Field, Input, Select, Textarea, Toggle } from "@/components/admin/common/AdminFormControls";
import PolicyEditor from "@/components/returns/PolicyEditor";
import RequestStatusBadge from "@/components/returns/RequestStatusBadge";
import { ApiError, apiRequest, API_ORIGIN } from "@/lib/apiClient";
import {
  APPROVAL_LABELS,
  CATEGORY_LABELS,
  COURIER_LABELS,
  ISSUE_LABELS,
  REASON_LABELS,
  REFUND_STAGE_LABELS,
  STATUS_LABELS,
  TONE_CLASSES,
  approvalTone,
  formatDateTime,
  formatDuration,
  formatMoney,
} from "@/lib/returnExchange";

const button =
  "inline-flex min-h-10 items-center justify-center border border-[#21130D] px-4 text-[11px] font-bold tracking-[0.12em] text-[#21130D] hover:bg-[#F5EBDD] disabled:opacity-50";
const solid =
  "inline-flex min-h-10 items-center justify-center bg-[#21130D] px-4 text-[11px] font-bold tracking-[0.12em] text-[#FCF8F2] hover:bg-[#C99524] hover:text-[#21130D] disabled:opacity-50";

const STAT_CARDS = [
  ["total", "Total"],
  ["pending", "Pending approval"],
  ["overdue", "Overdue (24h SLA)"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
  ["pickup_pending", "Pickup pending"],
  ["received", "Received"],
  ["inspection_pending", "Inspection pending"],
  ["refund_processing", "Refund processing"],
  ["refund_completed", "Refund completed"],
  ["exchange_replacement_pending", "Replacement pending"],
  ["exchange_completed", "Exchange completed"],
];

function mediaUrl(value) {
  return API_ORIGIN && value.startsWith("/uploads/") ? new URL(value, API_ORIGIN).toString() : value;
}

function errorText(error, fallback) {
  return error instanceof ApiError && error.message ? error.message : fallback;
}

const TABS = [
  ["WRONG_DAMAGED", "Wrong / damaged claims"],
  ["CUSTOMER_RETURN", "Customer returns"],
  ["EXCHANGE", "Exchange requests"],
  ["POLICY", "Policy"],
];

function ApprovalPill({ row }) {
  const state = row.approval_state;
  if (!state) return null;
  const overdue = state === "OVERDUE";
  return (
    <span className={`inline-block border px-2 py-0.5 text-[10px] font-bold tracking-[0.1em] ${overdue ? TONE_CLASSES.danger : TONE_CLASSES[approvalTone(state)]}`}>
      {(APPROVAL_LABELS[state] || state).toUpperCase()}
    </span>
  );
}

// Time left in the admin review SLA, or how long it has been overdue.
function slaText(row) {
  if (row.approval_overdue_seconds !== null && row.approval_overdue_seconds !== undefined) return `Overdue by ${formatDuration(row.approval_overdue_seconds)}`;
  if (row.approval_remaining_seconds !== null && row.approval_remaining_seconds !== undefined) return `${formatDuration(row.approval_remaining_seconds)} left`;
  return "—";
}

export default function AdminReturnsExchangesPage() {
  const [tab, setTab] = useState("WRONG_DAMAGED");
  const [filters, setFilters] = useState({ status: "", courier: "", from: "", to: "", search: "", overdue: "" });
  const [page, setPage] = useState(1);
  const [list, setList] = useState({ loading: true, requests: [], total: 0, stats: null, error: "" });
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    if (tab === "POLICY") return;
    const query = new URLSearchParams({ category: tab, page: String(page), limit: "20" });
    Object.entries(filters).forEach(([key, value]) => value && query.set(key, value));
    try {
      const response = await apiRequest(`admin/returns?${query}`, { cache: "no-store" });
      setList({ loading: false, ...response.data, error: "" });
    } catch (error) {
      setList((current) => ({ ...current, loading: false, error: errorText(error, "Unable to load requests.") }));
    }
  }, [tab, filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-[calc(100dvh-6rem)] w-full min-w-0 sm:min-h-[calc(100dvh-7rem)] lg:min-h-[calc(100dvh-8rem)]">
      <AdminBreadcrumbs title="Returns & Exchanges" />
      <h1 className="font-heading text-3xl text-[#21130D]">Returns & Exchanges</h1>

      <div role="tablist" className="mt-5 flex flex-wrap gap-2">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => {
              setTab(id);
              setPage(1);
              setSelected(null);
            }}
            className={`min-h-10 border px-4 text-xs font-bold tracking-[0.1em] ${tab === id ? "border-[#21130D] bg-[#21130D] text-[#FCF8F2]" : "border-[#E5D8C8] bg-white text-[#21130D]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "POLICY" ? (
        <PolicyEditor />
      ) : (
        <>
          {list.stats && (
            <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {STAT_CARDS.map(([key, label]) => (
                <div key={key} className="flex min-w-0 flex-col justify-between border border-[#E5D8C8] bg-white p-3">
                  <dt className="text-[10px] font-bold tracking-[0.1em] text-[#9A8B7E]">{label.toUpperCase()}</dt>
                  <dd className="mt-1 font-heading text-2xl text-[#21130D]">{list.stats[key]}</dd>
                </div>
              ))}
            </dl>
          )}

          <form className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3 [&>*]:min-w-0" onSubmit={(event) => event.preventDefault()}>
            <Input
              aria-label="Search"
              placeholder="Reference, order, customer, phone"
              value={filters.search}
              onChange={(event) => { setPage(1); setFilters({ ...filters, search: event.target.value }); }}
            />
            <Select aria-label="Status" value={filters.status} onChange={(event) => { setPage(1); setFilters({ ...filters, status: event.target.value }); }}>
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
            <Select aria-label="Courier" value={filters.courier} onChange={(event) => { setPage(1); setFilters({ ...filters, courier: event.target.value }); }}>
              <option value="">All couriers</option>
              {Object.entries(COURIER_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
            <Input type="date" aria-label="From date" value={filters.from} onChange={(event) => { setPage(1); setFilters({ ...filters, from: event.target.value }); }} />
            <Input type="date" aria-label="To date" value={filters.to} onChange={(event) => { setPage(1); setFilters({ ...filters, to: event.target.value }); }} />
            {tab === "CUSTOMER_RETURN" && (
              <Toggle
                checked={filters.overdue === "true"}
                onChange={(checked) => { setPage(1); setFilters({ ...filters, overdue: checked ? "true" : "" }); }}
                label="Overdue only"
              />
            )}
          </form>

          {list.error && <p role="alert" className="mt-4 text-sm text-[#9A5147]">{list.error}</p>}
          <div className="mt-4 border border-[#E5D8C8] bg-white">
            <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <thead className="bg-[#F5EBDD] text-[10px] font-bold tracking-[0.1em] text-[#6B5A4E]">
                <tr>
                  {["REQUEST ID", "ORDER", "CUSTOMER", "PRODUCTS", "SUBMITTED", "CUSTOMER DEADLINE", "ADMIN DEADLINE", "STATUS", "TIME", ""].map((head) => (
                    <th key={head} className={`px-2.5 py-3 ${head ? "" : "sticky right-0 bg-[#F5EBDD]"}`}>{head || <span className="sr-only">Actions</span>}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.loading ? (
                  <tr><td colSpan={10} className="px-3 py-6 text-center text-[#6B5A4E]">Loading…</td></tr>
                ) : list.requests.length === 0 ? (
                  <tr><td colSpan={10} className="px-3 py-6 text-center text-[#6B5A4E]">No requests found.</td></tr>
                ) : (
                  list.requests.map((row) => (
                    <tr key={row.id} className="border-t border-[#E5D8C8] align-top">
                      <td className="px-2.5 py-3 font-semibold whitespace-nowrap">{row.reference}<span className="block text-[10px] font-normal text-[#9A8B7E]">{ISSUE_LABELS[row.issue_type] || CATEGORY_LABELS[row.category]}</span></td>
                      <td className="whitespace-nowrap px-2.5 py-3">{row.order_number}</td>
                      <td className="w-52 min-w-40 max-w-52 px-2.5 py-3 text-xs">{row.customer_name}<span className="block">{row.customer_phone}</span><span className="block break-words [overflow-wrap:anywhere]">{row.customer_email}</span></td>
                      <td className="min-w-36 px-2.5 py-3 text-xs">{row.products.join(", ")}</td>
                      <td className="px-2.5 py-3 text-xs">{formatDateTime(row.requested_at)}</td>
                      <td className="px-2.5 py-3 text-xs">{row.customer_submission_deadline ? formatDateTime(row.customer_submission_deadline) : "—"}</td>
                      <td className="px-2.5 py-3 text-xs">{row.admin_approval_deadline ? formatDateTime(row.admin_approval_deadline) : "—"}</td>
                      <td className="space-y-1 px-2.5 py-3"><RequestStatusBadge status={row.status} /><br /><ApprovalPill row={row} /></td>
                      <td className={`px-2.5 py-3 text-xs ${row.approval_state === "OVERDUE" ? "font-bold text-[#9A5147]" : ""}`}>{slaText(row)}</td>
                      <td className="sticky right-0 bg-white px-2.5 py-3"><button className={button} onClick={() => setSelected(row.id)}>VIEW</button></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B5A4E]">
            <span>{list.total} request(s)</span>
            <span className="flex gap-2">
              <button className={button} disabled={page <= 1} onClick={() => setPage(page - 1)}>PREVIOUS</button>
              <button className={button} disabled={page * 20 >= list.total} onClick={() => setPage(page + 1)}>NEXT</button>
            </span>
          </div>
          {selected && <Detail key={selected} id={selected} onClose={() => setSelected(null)} onChanged={load} />}
        </>
      )}
    </div>
  );
}

function Detail({ id, onClose, onChanged }) {
  const [request, setRequest] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [shipment, setShipment] = useState({ carrier: "RAPIDO", tracking_number: "", instructions: "" });
  const [confirmRefund, setConfirmRefund] = useState(false);
  const [transportRupees, setTransportRupees] = useState("");
  const [transportReason, setTransportReason] = useState("");
  const [correction, setCorrection] = useState({ rupees: "", reason: "" });
  const actionsRef = useRef(null);

  const load = useCallback(async () => {
    try {
      let response = await apiRequest(`admin/returns/${id}`, { cache: "no-store" });
      if (["REPLACEMENT_PROCESSING", "REPLACEMENT_DISPATCH_FAILED"].includes(response.data.request.status)) {
        response = await apiRequest(`admin/returns/${id}/replacement/sync`, { method: "POST", body: {} });
      }
      setRequest(response.data.request);
      setError("");
    } catch (err) {
      setError(errorText(err, "Unable to load this request."));
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const act = async (path, body, success, method = "POST") => {
    setBusy(true);
    try {
      const response = await apiRequest(`admin/returns/${id}/${path}`, { method, body: body || {} });
      setRequest(response.data.request);
      setNote("");
      setConfirmRefund(false);
      toast.success(success);
      onChanged();
    } catch (err) {
      toast.error(errorText(err, "That action failed."));
      load();
    } finally {
      setBusy(false);
    }
  };

  if (error || !request) {
    return (
      <AdminModal large open title="Request details" onClose={onClose}>
        {error
          ? <p role="alert" className="p-5 text-sm text-[#9A5147]">{error}</p>
          : <p className="p-5 text-sm text-[#6B5A4E]">Loading…</p>}
      </AdminModal>
    );
  }

  const status = request.status;
  const next = request.allowed_next || [];
  const calc = request.refund_calculation;
  const calcReady = calc?.status === "COMPUTED";
  const isReturn = request.request_type === "RETURN";
  const claim = request.request_category === "WRONG_DAMAGED";
  const money = (paise) => (paise === null || paise === undefined ? "—" : formatMoney(paise / 100));
  const noteValue = note.trim();

  return (
    <AdminModal
      large
      open
      onClose={onClose}
      title={request.reference}
      description={`Order ${request.order_number} · ${CATEGORY_LABELS[request.request_category] || (request.request_type === "EXCHANGE" ? "Exchange" : "Return")}${request.issue_type ? ` · ${ISSUE_LABELS[request.issue_type]}` : ""}`}
      headerExtra={<div className="mt-2 flex flex-wrap items-center gap-2"><RequestStatusBadge status={status} /><ApprovalPill row={request} /></div>}
    >
      <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,23rem)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <div className="min-w-0 break-words p-4 sm:p-6 lg:overflow-y-auto">
      <dl className="grid gap-x-6 gap-y-2 border border-[#E5D8C8] bg-white p-3 text-xs sm:grid-cols-2 xl:grid-cols-3">
        <div><dt className="font-bold tracking-[0.1em] text-[#6B5A4E]">SUBMITTED</dt><dd>{formatDateTime(request.requested_at)}</dd></div>
        <div><dt className="font-bold tracking-[0.1em] text-[#6B5A4E]">CUSTOMER SUBMISSION DEADLINE</dt><dd>{request.customer_submission_deadline ? formatDateTime(request.customer_submission_deadline) : "None set"}{request.customer_window_remaining_seconds === 0 && request.customer_submission_deadline ? " (closed to new customer requests)" : ""}</dd></div>
        <div><dt className="font-bold tracking-[0.1em] text-[#6B5A4E]">ADMIN APPROVAL DEADLINE</dt><dd>{request.admin_approval_deadline ? formatDateTime(request.admin_approval_deadline) : "No SLA for this request type"}</dd></div>
        <div><dt className="font-bold tracking-[0.1em] text-[#6B5A4E]">REVIEW TIME</dt><dd className={request.approval_state === "OVERDUE" ? "font-bold text-[#9A5147]" : ""}>{slaText(request)}</dd></div>
        <div><dt className="font-bold tracking-[0.1em] text-[#6B5A4E]">DECISION</dt><dd>{request.admin_decision_at ? formatDateTime(request.admin_decision_at) : "Not decided yet"}</dd></div>
        <div><dt className="font-bold tracking-[0.1em] text-[#6B5A4E]">DECISION REASON</dt><dd className="break-words">{request.admin_decision_reason || "—"}</dd></div>
      </dl>
      {status === "REQUESTED" && (
        <p className="mt-3 text-xs text-[#6B5A4E]">
          You can approve or reject this request at any time, including after the customer&apos;s submission window or the 24-hour review target. Nothing is decided automatically.
        </p>
      )}
      {request.email_unavailable && (
        <p role="alert" className="mt-3 rounded-control border border-[#E6D5A9] bg-[#FBF5E6] p-3 text-xs text-[#6B5A4E]">
          No verified customer email is on file for this order, so email updates could not be sent. Contact the customer by phone.
        </p>
      )}

      <div className="mt-5 space-y-3 text-sm">
          <h3 className="text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">CUSTOMER & PAYMENT</h3>
          <p>{request.customer_name} · {request.customer_phone}{request.customer_email ? ` · ${request.customer_email}` : ""}</p>
          <p>Payment status: {request.payment_status}</p>
          <h3 className="pt-2 text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">ITEMS</h3>
          <ul className="space-y-3">
            {request.items.map((item) => (
              <li key={item.id} className="flex gap-3 border border-[#E5D8C8] p-2">
                {item.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={mediaUrl(item.image_url)} alt="" className="h-16 w-16 shrink-0 object-cover" />
                ) : (
                  <div className="h-16 w-16 shrink-0 bg-[#F5EBDD]" aria-hidden="true" />
                )}
                <div className="min-w-0 text-xs">
                  <p className="text-sm font-semibold">{item.product_name}</p>
                  <p>Variant/size: {item.variant_name || "—"}</p>
                  <p>Ordered quantity: {item.ordered_quantity} · {request.request_type === "EXCHANGE" ? "Exchange" : "Return"} quantity: {item.quantity} · {formatMoney(item.unit_price)} each</p>
                  {request.request_type === "EXCHANGE" && <p className="text-[#8B681B]">Replaced with the same product, variant and quantity.</p>}
                </div>
              </li>
            ))}
          </ul>
          <p>Reason: {REASON_LABELS[request.reason_code] || request.reason_code}</p>
          {request.comments && <p className="break-words">{claim ? "Issue description" : "Comments"}: {request.comments}</p>}
          <p className="text-xs text-[#9A8B7E]">Customer photos: not collected (no private upload store yet).</p>
          {isReturn && calc && (
            <div className="space-y-1 border border-[#E5D8C8] p-3 text-xs">
              <h3 className="text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">REFUND BREAKDOWN</h3>
              <p>Original item price: {money(calc.original_item_paise)}</p>
              <p>Allocated discount: {money(calc.allocated_discount_paise)}</p>
              <p>Refundable item amount: {money(calc.refundable_item_paise)}</p>
              <p>Return transport paid by: {calc.transport_payer === "STORE" ? "SGS (approved claim)" : "Customer (deducted from the refund)"}</p>
              {request.transport_charge_paise !== null && <p>Recorded return transport charge: {money(request.transport_charge_paise)}{request.transport_charge_recorded_at ? ` · recorded ${formatDateTime(request.transport_charge_recorded_at)}` : ""}{request.transport_charge_reason ? ` · ${request.transport_charge_reason}` : ""}</p>}
              <p>Customer transport deduction: {calc.status === "COMPUTED" ? money(calc.customer_transport_deduction_paise) : "—"}</p>
              <p className="font-bold">Final refund: {calc.status === "COMPUTED" ? money(calc.final_refund_paise) : "Not calculated"}</p>
              {calc.status !== "COMPUTED" && <p className="text-[#9A5147]">{calc.reason}</p>}
              <p className="text-[#9A8B7E]">Refund status: {REFUND_STAGE_LABELS[request.refund_stage] || "Not started"}</p>
            </div>
          )}
          <h3 className="pt-2 text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">POLICY AT REQUEST TIME</h3>
          <p className="text-xs">
            Version {request.policy_snapshot?.version ?? "?"}
            {request.policy_snapshot?.return_window_days ? ` · return window ${request.policy_snapshot.return_window_days}d` : " · no return window set"}
            {request.policy_snapshot?.exchange_window_days ? ` · exchange window ${request.policy_snapshot.exchange_window_days}d` : ""}
          </p>
          {request.return_shipment && (
            <p className="text-xs">Return shipment: {COURIER_LABELS[request.return_shipment.carrier]} {request.return_shipment.tracking_number || ""} · {request.return_shipment.status}</p>
          )}
          {request.refunds.length > 0 && (
            <ul className="text-xs">
              {request.refunds.map((refund) => (
                <li key={refund.id} className="[overflow-wrap:anywhere]">Refund {formatMoney(refund.amount_paise / 100)} · {refund.status}{refund.razorpay_refund_id ? ` · ${refund.razorpay_refund_id}` : ""}{refund.failure_reason ? ` · ${refund.failure_reason}` : ""}</li>
              ))}
            </ul>
          )}
          {request.replacement_order_number && <p className="text-xs">Replacement order: {request.replacement_order_number} · delivery status {request.replacement_shipping_status} (tracked separately from the original order)</p>}
        </div>

      {request.notifications?.length > 0 && (
        <>
          <h3 className="mt-6 text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">EMAILS</h3>
          <ul className="mt-2 space-y-1 text-xs">
            {request.notifications.map((mail, index) => (
              <li key={`${mail.template_key}-${index}`}>
                {mail.template_key.replace(/_/g, " ").toLowerCase()} · {mail.recipient_type.toLowerCase()} · {mail.status.toLowerCase()}{mail.skip_reason ? ` (${mail.skip_reason.replace(/_/g, " ").toLowerCase()})` : ""}
              </li>
            ))}
          </ul>
        </>
      )}

      <h3 className="mt-6 text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">HISTORY</h3>
      <ol className="mt-2 space-y-2 border-l border-[#E5D8C8] pl-4 text-xs">
        {request.history.map((event) => (
          <li key={event.id}>
            <span className="font-semibold">{event.event_type.replace(/_/g, " ")}</span>
            {event.to_status ? ` → ${STATUS_LABELS[event.to_status] || event.to_status}` : ""} · {event.actor_type}{event.note ? ` · ${event.note}` : ""}
            <span className="block text-[#9A8B7E]">{formatDateTime(event.created_at)}</span>
          </li>
        ))}
      </ol>
        </div>

        <div ref={actionsRef} className="min-w-0 space-y-4 break-words rounded-none! border-t border-[#E5D8C8] bg-white p-4 sm:p-6 lg:overflow-y-auto lg:border-l lg:border-t-0">
          <h3 className="text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">ACTIONS</h3>
          {next.length === 0 && <p className="text-sm text-[#6B5A4E]">No further actions. This request is closed.</p>}
          <Field label="Note (shown to the customer where relevant)">
            <Textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} />
          </Field>

          {status === "REQUESTED" && (
            <p className="text-xs text-[#6B5A4E]">Review the items, quantities and the customer&apos;s description in the request details before deciding. A reason is required to reject.</p>
          )}
          {status === "REQUESTED" && (
            <div className="flex flex-wrap gap-2">
              <button className={solid} disabled={busy} onClick={() => act("approve", { note: noteValue || undefined }, "Request approved.")}>APPROVE</button>
              <button className={button} disabled={busy || noteValue.length < 3} onClick={() => act("reject", { reason: noteValue }, "Request rejected.")}>REJECT (REASON REQUIRED)</button>
            </div>
          )}

          {["APPROVED", "RETURN_PICKUP_FAILED"].includes(status) && (
            <div className="space-y-3 border border-[#E5D8C8] p-3">
              <p className="text-xs text-[#8B681B]">Return pickup is recorded manually. No Delhivery or DTDC reverse-pickup API is connected, so book any pickup with the courier yourself and record it here.</p>
              <Field label="Courier"><Select value={shipment.carrier} onChange={(event) => setShipment({ ...shipment, carrier: event.target.value })}>
                {Object.entries(COURIER_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </Select></Field>
              <Field label="Tracking number (optional)"><Input value={shipment.tracking_number} maxLength={80} onChange={(event) => setShipment({ ...shipment, tracking_number: event.target.value })} /></Field>
              <Field label="Instructions for the customer"><Textarea value={shipment.instructions} maxLength={500} onChange={(event) => setShipment({ ...shipment, instructions: event.target.value })} /></Field>
              <button className={solid} disabled={busy} onClick={() => act("shipment", { carrier: shipment.carrier, tracking_number: shipment.tracking_number || undefined, instructions: shipment.instructions || undefined }, "Return shipment recorded.")}>RECORD RETURN SHIPMENT</button>
            </div>
          )}

          {["RETURN_PICKUP_PENDING", "RETURN_IN_TRANSIT"].includes(status) && (
            <div className="flex flex-wrap gap-2">
              <button className={button} disabled={busy || noteValue.length < 3} onClick={() => act("pickup-failed", { note: noteValue }, "Pickup failure recorded.")}>PICKUP FAILED (NOTE REQUIRED)</button>
              {status === "RETURN_PICKUP_PENDING" && <button className={button} disabled={busy} onClick={() => act("shipment", { status: "PICKED_UP", note: noteValue || undefined }, "Marked picked up.", "PATCH")}>MARK PICKED UP</button>}
              {status === "RETURN_IN_TRANSIT" && <button className={button} disabled={busy} onClick={() => act("shipment", { status: "IN_TRANSIT", note: noteValue || undefined }, "Update recorded.", "PATCH")}>ADD IN-TRANSIT UPDATE</button>}
            </div>
          )}

          {["APPROVED", "RETURN_PICKUP_PENDING", "RETURN_IN_TRANSIT", "RETURN_PICKUP_FAILED"].includes(status) && (
            <button className={solid} disabled={busy} onClick={() => act("receive", { note: noteValue || undefined }, "Receipt confirmed.")}>CONFIRM ITEMS RECEIVED</button>
          )}

          {status === "INSPECTION_PENDING" && (
            <div className="flex flex-wrap gap-2">
              <button className={solid} disabled={busy} onClick={() => act("inspection", { outcome: "APPROVED", notes: noteValue || undefined }, "Inspection approved.")}>INSPECTION PASSED</button>
              <button className={button} disabled={busy} onClick={() => act("inspection", { outcome: "REJECTED", notes: noteValue || undefined }, "Inspection rejected.")}>INSPECTION FAILED</button>
            </div>
          )}

          {isReturn && ["APPROVED", "RETURN_PICKUP_PENDING", "RETURN_PICKUP_FAILED", "RETURN_IN_TRANSIT", "RETURN_RECEIVED", "INSPECTION_PENDING", "INSPECTION_APPROVED", "REFUND_PENDING"].includes(status) && (
            <div className="space-y-2 border border-[#E5D8C8] p-3">
              {request.transport_charge_paise !== null ? (
                <div className="space-y-2">
                  <p className="text-xs text-[#6B5A4E]">Current return transport charge: <strong>{money(request.transport_charge_paise)}</strong>. Only this latest amount is used in the refund.</p>
                  {request.transport_charge_history?.length > 0 && (
                    <ol aria-label="Transport charge history" className="space-y-1 border-l border-[#E5D8C8] pl-3 text-xs">
                      {request.transport_charge_history.map((entry) => (
                        <li key={entry.sequence}>
                          <span className="font-semibold">{entry.kind === "RECORDED" ? "Recorded" : "Corrected"} {entry.kind === "CORRECTED" ? `${money(entry.previous_amount_paise)} → ` : ""}{money(entry.amount_paise)}</span>
                          {entry.reason ? ` · ${entry.reason}` : ""}
                          <span className="block text-[#9A8B7E]">{formatDateTime(entry.created_at)} · admin {String(entry.admin_id || "").slice(0, 8)}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                  {request.transport_charge_correctable ? (
                    <div className="space-y-2 border-t border-[#E5D8C8] pt-2">
                      <Field label="Corrected charge (₹)"><Input inputMode="decimal" value={correction.rupees} onChange={(event) => setCorrection({ ...correction, rupees: event.target.value })} /></Field>
                      <Field label="Reason for the correction (required)"><Input value={correction.reason} maxLength={500} onChange={(event) => setCorrection({ ...correction, reason: event.target.value })} /></Field>
                      <button
                        className={button}
                        disabled={busy || !correction.rupees.trim() || correction.reason.trim().length < 3}
                        onClick={() => {
                          const rupees = Number(correction.rupees);
                          if (!Number.isFinite(rupees) || rupees < 0) { toast.error("Enter a valid charge."); return; }
                          act("transport-charge/correct", { amount_paise: Math.round(rupees * 100), expected_paise: request.transport_charge_paise, reason: correction.reason.trim() }, "Transport charge corrected.");
                          setCorrection({ rupees: "", reason: "" });
                        }}
                      >
                        CORRECT TRANSPORT CHARGE
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-[#9A8B7E]">{claim ? "Paid by SGS: not corrected here." : "The charge can no longer be corrected because the refund has started."}</p>
                  )}
                </div>
              ) : (
                <>
                  <p className="text-xs text-[#6B5A4E]">
                    {claim
                      ? "Approved claim: SGS pays the return transport and nothing is deducted from the customer. You may record the courier charge SGS paid, for your records."
                      : "Enter the actual return courier charge from the courier's bill. It is deducted from the refund once, and the refund cannot start until it is recorded. A charge of ₹0 needs a reason."}
                  </p>
                  <Field label="Return transport charge (₹)"><Input inputMode="decimal" value={transportRupees} onChange={(event) => setTransportRupees(event.target.value)} /></Field>
                  <Field label="Reason (required for ₹0)"><Input value={transportReason} maxLength={500} onChange={(event) => setTransportReason(event.target.value)} /></Field>
                  <button
                    className={button}
                    disabled={busy || !transportRupees.trim()}
                    onClick={() => {
                      const rupees = Number(transportRupees);
                      if (!Number.isFinite(rupees) || rupees < 0) { toast.error("Enter a valid charge."); return; }
                      if (!claim && rupees === 0 && transportReason.trim().length < 3) { toast.error("Give a reason to record ₹0."); return; }
                      act("transport-charge", { amount_paise: Math.round(rupees * 100), reason: transportReason.trim() || undefined }, "Transport charge recorded.");
                      setTransportRupees("");
                      setTransportReason("");
                    }}
                  >
                    RECORD TRANSPORT CHARGE
                  </button>
                </>
              )}
            </div>
          )}

          {status === "REFUND_PENDING" && (
            <div className="space-y-3 border border-[#E5D8C8] p-3">
              {calcReady ? (
                <p className="text-xs text-[#6B5A4E]">Refunds go to the original Razorpay payment. The amount is calculated from the order and cannot be changed: <strong>{money(calc.final_refund_paise)}</strong>.</p>
              ) : (
                <p className="text-xs text-[#9A5147]">The refund cannot start yet. {calc?.reason || ""} Record the return transport charge above first.</p>
              )}
              <Toggle checked={confirmRefund} onChange={setConfirmRefund} label={calcReady ? `I confirm a refund of ${money(calc.final_refund_paise)}` : "Refund amount not available"} />
              <button
                className={solid}
                disabled={busy || !calcReady || !confirmRefund || calc.final_refund_paise <= 0}
                onClick={() => act("refund", { confirm: true }, "Refund submitted to Razorpay.")}
              >
                INITIATE RAZORPAY REFUND
              </button>
            </div>
          )}

          {status === "REFUND_PROCESSING" && (
            <div>
              <p className="mb-2 text-xs text-[#6B5A4E]">The request becomes Refunded only after Razorpay confirms.</p>
              <button className={solid} disabled={busy} onClick={() => act("refund/reconcile", {}, "Checked with Razorpay.")}>CHECK REFUND STATUS WITH RAZORPAY</button>
            </div>
          )}

          {status === "EXCHANGE_REPLACEMENT_PENDING" && (
            <div>
              <p className="mb-2 text-xs text-[#6B5A4E]">Creates a linked replacement order for the same product, variant and quantity as the items shown. Stock is checked and deducted once. No payment is taken and nothing is refunded. If the exact variant is out of stock, the exchange stays pending and nothing is substituted.</p>
              <button className={solid} disabled={busy} onClick={() => act("replacement", {}, "Replacement order created.")}>CREATE REPLACEMENT ORDER</button>
            </div>
          )}
          {["REPLACEMENT_PROCESSING", "REPLACEMENT_SHIPPED", "REPLACEMENT_DISPATCH_FAILED"].includes(status) && (
            <div className="space-y-2 border border-[#E5D8C8] p-3">
              <p className="text-xs text-[#6B5A4E]">Dispatch the replacement from Admin → Orders ({request.replacement_order_number}) using the normal Delhivery, DTDC or Rapido workflow, then refresh here.</p>
              <div className="flex flex-wrap gap-2">
                <button className={button} disabled={busy} onClick={() => act("replacement/sync", {}, "Refreshed from the replacement order.")}>REFRESH FROM REPLACEMENT ORDER</button>
                {status !== "REPLACEMENT_DISPATCH_FAILED" && <button className={button} disabled={busy || noteValue.length < 3} onClick={() => act("replacement/dispatch-failed", { note: noteValue }, "Dispatch failure recorded.")}>DISPATCH FAILED (NOTE REQUIRED)</button>}
                {status === "REPLACEMENT_DISPATCH_FAILED" && <button className={button} disabled={busy} onClick={() => act("replacement/retry-dispatch", { note: noteValue || undefined }, "Dispatch retry recorded.")}>RETRY DISPATCH</button>}
                <button className={solid} disabled={busy || request.replacement_shipping_status !== "DELIVERED"} onClick={() => act("complete-exchange", {}, "Exchange completed.")}>MARK EXCHANGE COMPLETED</button>
              </div>
              {request.replacement_shipping_status !== "DELIVERED" && <p className="text-[11px] text-[#9A8B7E]">Completion unlocks after the replacement order is delivered.</p>}
            </div>
          )}

          {next.includes("CLOSED") && (
            <button className={button} disabled={busy} onClick={() => act("close", { note: noteValue || undefined }, "Request closed.")}>CLOSE REQUEST</button>
          )}
        </div>
      </div>
      <div className="border-t border-[#E5D8C8] p-3 lg:hidden">
        <button type="button" className={`${button} w-full`} onClick={() => actionsRef.current?.scrollIntoView({ block: "start" })}>GO TO ACTIONS</button>
      </div>
    </AdminModal>
  );
}
