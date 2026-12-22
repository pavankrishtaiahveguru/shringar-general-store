"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import { Field, Input, Select, Textarea, Toggle } from "@/components/admin/common/AdminFormControls";
import RequestStatusBadge from "@/components/returns/RequestStatusBadge";
import { ApiError, apiRequest, API_ORIGIN } from "@/lib/apiClient";
import {
  COURIER_LABELS,
  REASON_LABELS,
  STATUS_LABELS,
  formatDate,
  formatMoney,
} from "@/lib/returnExchange";

const button =
  "inline-flex min-h-10 items-center justify-center border border-[#21130D] px-4 text-[11px] font-bold tracking-[0.12em] text-[#21130D] hover:bg-[#F5EBDD] disabled:opacity-50";
const solid =
  "inline-flex min-h-10 items-center justify-center bg-[#21130D] px-4 text-[11px] font-bold tracking-[0.12em] text-[#FCF8F2] hover:bg-[#C99524] hover:text-[#21130D] disabled:opacity-50";

const STAT_CARDS = [
  ["total", "Total"],
  ["pending", "Pending"],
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

export default function AdminReturnsExchangesPage() {
  const [tab, setTab] = useState("RETURN");
  const [filters, setFilters] = useState({ status: "", courier: "", from: "", to: "", search: "" });
  const [page, setPage] = useState(1);
  const [list, setList] = useState({ loading: true, requests: [], total: 0, stats: null, error: "" });
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    if (tab === "POLICY") return;
    const query = new URLSearchParams({ type: tab, page: String(page), limit: "20" });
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
    <div className="min-w-0">
      <AdminBreadcrumbs title="Returns & Exchanges" />
      <h1 className="font-heading text-3xl text-[#21130D]">Returns & Exchanges</h1>

      <div role="tablist" className="mt-5 flex flex-wrap gap-2">
        {[["RETURN", "Return orders"], ["EXCHANGE", "Exchange orders"], ["POLICY", "Policy"]].map(([id, label]) => (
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
                <div key={key} className="border border-[#E5D8C8] bg-white p-3">
                  <dt className="text-[10px] font-bold tracking-[0.1em] text-[#9A8B7E]">{label.toUpperCase()}</dt>
                  <dd className="mt-1 font-heading text-2xl text-[#21130D]">{list.stats[key]}</dd>
                </div>
              ))}
            </dl>
          )}

          <form className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(event) => event.preventDefault()}>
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
          </form>

          {list.error && <p role="alert" className="mt-4 text-sm text-[#9A5147]">{list.error}</p>}
          <div className="mt-4 overflow-x-auto border border-[#E5D8C8] bg-white">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-[#F5EBDD] text-[10px] font-bold tracking-[0.1em] text-[#6B5A4E]">
                <tr>
                  {["REFERENCE", "ORDER", "CUSTOMER", "PHONE", "TYPE", "PRODUCTS", "DATE", "STATUS", "COURIER", ""].map((head) => (
                    <th key={head} className="px-3 py-3">{head}</th>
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
                    <tr key={row.id} className="border-t border-[#E5D8C8]">
                      <td className="px-3 py-3 font-semibold">{row.reference}</td>
                      <td className="px-3 py-3">{row.order_number}</td>
                      <td className="px-3 py-3">{row.customer_name}</td>
                      <td className="px-3 py-3">{row.customer_phone}</td>
                      <td className="px-3 py-3">{row.type === "EXCHANGE" ? "Exchange" : "Return"}</td>
                      <td className="px-3 py-3 text-xs">{row.products.join(", ")}</td>
                      <td className="px-3 py-3">{formatDate(row.requested_at)}</td>
                      <td className="px-3 py-3"><RequestStatusBadge status={row.status} /></td>
                      <td className="px-3 py-3">{row.courier ? COURIER_LABELS[row.courier] : "—"}</td>
                      <td className="px-3 py-3"><button className={button} onClick={() => setSelected(row.id)}>VIEW</button></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-[#6B5A4E]">
            <span>{list.total} request(s)</span>
            <span className="flex gap-2">
              <button className={button} disabled={page <= 1} onClick={() => setPage(page - 1)}>PREVIOUS</button>
              <button className={button} disabled={page * 20 >= list.total} onClick={() => setPage(page + 1)}>NEXT</button>
            </span>
          </div>
          {selected && <Detail id={selected} onClose={() => setSelected(null)} onChanged={load} />}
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
  const [refundRupees, setRefundRupees] = useState("");
  const [confirmRefund, setConfirmRefund] = useState(false);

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

  if (error) return <p role="alert" className="mt-6 text-sm text-[#9A5147]">{error}</p>;
  if (!request) return <p className="mt-6 text-sm text-[#6B5A4E]">Loading…</p>;

  const status = request.status;
  const next = request.allowed_next || [];
  const defaultRefund = request.items.reduce((sum, item) => sum + Number(item.unit_price) * item.quantity, 0);
  const noteValue = note.trim();

  return (
    <section aria-label="Request detail" className="mt-6 border border-[#E5D8C8] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-2xl">{request.reference}</h2>
          <p className="text-xs text-[#6B5A4E]">Order {request.order_number} · {request.request_type === "EXCHANGE" ? "Exchange" : "Return"} · {formatDate(request.requested_at)}</p>
        </div>
        <div className="flex items-center gap-3"><RequestStatusBadge status={status} /><button className={button} onClick={onClose}>CLOSE PANEL</button></div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="space-y-3 text-sm">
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
          {request.comments && <p className="break-words">Comments: {request.comments}</p>}
          <p className="text-xs text-[#9A8B7E]">Customer photos: not collected (no private upload store yet).</p>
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
                <li key={refund.id}>Refund {formatMoney(refund.amount_paise / 100)} · {refund.status}{refund.razorpay_refund_id ? ` · ${refund.razorpay_refund_id}` : ""}{refund.failure_reason ? ` · ${refund.failure_reason}` : ""}</li>
              ))}
            </ul>
          )}
          {request.replacement_order_number && <p className="text-xs">Replacement order: {request.replacement_order_number} · delivery status {request.replacement_shipping_status} (tracked separately from the original order)</p>}
        </div>

        <div className="space-y-4">
          <h3 className="text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">ACTIONS</h3>
          {next.length === 0 && <p className="text-sm text-[#6B5A4E]">No further actions. This request is closed.</p>}
          <Field label="Note (shown to the customer where relevant)">
            <Textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} />
          </Field>

          {status === "REQUESTED" && (
            <p className="text-xs text-[#6B5A4E]">The customer used the quick form, so every eligible unit of the order is attached. Review the items and quantities on the left before approving.</p>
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

          {status === "REFUND_PENDING" && (
            <div className="space-y-3 border border-[#E5D8C8] p-3">
              <p className="text-xs text-[#6B5A4E]">Refunds go to the original Razorpay payment. Items total {formatMoney(defaultRefund)}. Shipping is not refunded unless you enter it below. Leave blank to refund the items total.</p>
              <Field label="Refund amount (₹, optional)"><Input inputMode="decimal" value={refundRupees} onChange={(event) => setRefundRupees(event.target.value)} /></Field>
              <Toggle checked={confirmRefund} onChange={setConfirmRefund} label="I confirm this refund amount" />
              <button
                className={solid}
                disabled={busy || !confirmRefund}
                onClick={() => {
                  const rupees = refundRupees.trim() ? Number(refundRupees) : null;
                  if (rupees !== null && (!Number.isFinite(rupees) || rupees <= 0)) { toast.error("Enter a valid refund amount."); return; }
                  act("refund", { confirm: true, ...(rupees !== null ? { amount_paise: Math.round(rupees * 100) } : {}) }, "Refund submitted to Razorpay.");
                }}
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

      <h3 className="mt-6 text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">HISTORY</h3>
      <ol className="mt-2 space-y-2 border-l border-[#E5D8C8] pl-4 text-xs">
        {request.history.map((event) => (
          <li key={event.id}>
            <span className="font-semibold">{event.event_type.replace(/_/g, " ")}</span>
            {event.to_status ? ` → ${STATUS_LABELS[event.to_status] || event.to_status}` : ""} · {event.actor_type}{event.note ? ` · ${event.note}` : ""}
            <span className="block text-[#9A8B7E]">{new Date(event.created_at).toLocaleString("en-IN")}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function PolicyEditor() {
  const [draft, setDraft] = useState(null);
  const [published, setPublished] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest("admin/returns/policy", { cache: "no-store" })
      .then((response) => {
        const latest = response.data.latest;
        setPublished(response.data.published);
        setDraft({
          policy_text: latest?.policy_text || "",
          return_window_days: latest?.return_window_days ?? "",
          exchange_window_days: latest?.exchange_window_days ?? "",
          refund_includes_shipping: latest?.refund_includes_shipping ?? "",
          reverse_shipping_payer: latest?.reverse_shipping_payer || "",
          excluded_notes: latest?.excluded_notes || "",
        });
      })
      .catch(() => toast.error("Unable to load the policy."));
  }, []);

  if (!draft) return <p className="mt-6 text-sm text-[#6B5A4E]">Loading…</p>;

  const set = (patch) => setDraft({ ...draft, ...patch });
  const save = async (publish) => {
    setBusy(true);
    try {
      const num = (v) => (v === "" ? null : Number(v));
      const response = await apiRequest("admin/returns/policy", {
        method: "POST",
        body: {
          is_published: publish,
          policy_text: draft.policy_text,
          return_window_days: num(draft.return_window_days),
          exchange_window_days: num(draft.exchange_window_days),
          refund_includes_shipping: draft.refund_includes_shipping === "" ? null : draft.refund_includes_shipping === "true",
          reverse_shipping_payer: draft.reverse_shipping_payer || null,
          exchange_price_difference_mode: null,
          excluded_notes: draft.excluded_notes,
        },
      });
      if (publish) setPublished(response.data.policy);
      toast.success(publish ? "Policy published." : "Draft saved (not visible to customers).");
    } catch (error) {
      toast.error(errorText(error, "Unable to save the policy."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-5 max-w-3xl space-y-4 border border-[#E5D8C8] bg-white p-5">
      <p className="text-sm text-[#6B5A4E]">
        {published ? `Published version ${published.version}.` : "No policy is published, so customers cannot submit requests yet."} Every field below is a business decision; leave anything undecided blank. Each saved version is kept, and each request stores the version it was submitted under.
      </p>
      <Field label="Policy text (shown on the Return Policy page)"><Textarea value={draft.policy_text} onChange={(event) => set({ policy_text: event.target.value })} maxLength={10000} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Return window (days after delivery)"><Input type="number" min="1" max="365" value={draft.return_window_days} onChange={(event) => set({ return_window_days: event.target.value })} /></Field>
        <Field label="Exchange window (days after delivery)"><Input type="number" min="1" max="365" value={draft.exchange_window_days} onChange={(event) => set({ exchange_window_days: event.target.value })} /></Field>
        <Field label="Refund includes original shipping?"><Select value={String(draft.refund_includes_shipping)} onChange={(event) => set({ refund_includes_shipping: event.target.value })}><option value="">Not decided</option><option value="true">Yes</option><option value="false">No</option></Select></Field>
        <Field label="Who pays return shipping?"><Select value={draft.reverse_shipping_payer} onChange={(event) => set({ reverse_shipping_payer: event.target.value })}><option value="">Not decided</option><option value="CUSTOMER">Customer</option><option value="STORE">Store</option></Select></Field>
      </div>
      <Field label="Exclusions / non-returnable items"><Textarea value={draft.excluded_notes} onChange={(event) => set({ excluded_notes: event.target.value })} maxLength={5000} /></Field>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={busy} onClick={() => save(false)}>SAVE DRAFT</button>
        <button className={solid} disabled={busy} onClick={() => save(true)}>PUBLISH NEW VERSION</button>
      </div>
    </section>
  );
}
