"use client";

import { useRef, useState } from "react";
import { ApiError, apiRequest } from "@/lib/apiClient";
import {
  EXCHANGE_REASONS,
  ISSUE_TYPES,
  RETURN_REASONS,
  buildRequestSummary,
  claimWindowText,
  formatDateTime,
  modeRules,
  validateClaimForm,
  validateExchangeForm,
  validateReturnForm,
} from "@/lib/returnExchange";
import { Field, Notice, borderFor, inputClass, primaryButton, secondaryButton } from "@/components/returns/formParts";
import OrderFinder from "@/components/returns/OrderFinder";
import RequestSubmitted from "@/components/returns/RequestSubmitted";

// One request flow for the three customer paths:
//   claim    - wrong / damaged / defective item (48-hour customer window)
//   return   - customer-initiated return (published policy, 24h admin review)
//   exchange - same product/variant replacement (published policy)
// The server decides every rule and deadline; this form only collects input.
const MODES = {
  claim: { type: "RETURN", category: "WRONG_DAMAGED", button: "SUBMIT CLAIM", validate: validateClaimForm },
  return: { type: "RETURN", category: "CUSTOMER_RETURN", button: "SUBMIT RETURN REQUEST", validate: validateReturnForm },
  exchange: { type: "EXCHANGE", category: "EXCHANGE", button: "SUBMIT EXCHANGE REQUEST", validate: validateExchangeForm },
};

function availability(mode, view) {
  const { eligibility } = view;
  if (!eligibility.eligible) return { open: false, message: eligibility.message };
  if (mode === "claim") {
    return eligibility.claim.open
      ? { open: true, message: claimWindowText(eligibility.claim), tone: "info" }
      : { open: false, message: claimWindowText(eligibility.claim) };
  }
  const type = MODES[mode].type;
  if (!eligibility.allowed_types.includes(type)) {
    return { open: false, message: "The request window for this option has closed for this order." };
  }
  const deadline = type === "EXCHANGE" ? eligibility.exchange_deadline : eligibility.return_deadline;
  return {
    open: true,
    tone: "info",
    message: deadline ? `You can submit this request until ${formatDateTime(deadline)}.` : "",
  };
}

export default function RequestForm({ mode, idPrefix, view, contact = "", onReset, onFound, initialOrder = "" }) {
  const config = MODES[mode];
  const [form, setForm] = useState(() => ({
    itemId: view?.items.find((item) => item.eligible_quantity > 0)?.order_item_id || "",
    quantity: 1,
    issueType: "",
    reason: "",
    description: "",
  }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const sending = useRef(false); // synchronous lock: state updates are too late for a fast double click
  const id = (name) => `${idPrefix}-${name}`;

  const messageFor = (error, fallback) =>
    error instanceof ApiError && error.status >= 400 && error.status < 500 ? error.message : fallback;

  if (done) return <RequestSubmitted request={done} contact={contact} />;

  // No order yet: the page-level lookup is shared; standalone use falls back to its own.
  if (!view) {
    if (onFound) return <OrderFinder idPrefix={idPrefix} initialOrder={initialOrder} onFound={onFound} />;
    return (
      <p className="rounded-control border border-dashed border-[#E5D8C8] bg-[#FCF8F2] p-4 font-sans text-sm text-[#6B5A4E]">
        Find your order above first. We will show the products you can include in this request.
      </p>
    );
  }

  const state = availability(mode, view);
  const items = view.items.filter((item) => item.eligible_quantity > 0);
  const selected = items.find((item) => item.order_item_id === form.itemId);
  const reasons = mode === "exchange" ? EXCHANGE_REASONS : RETURN_REASONS;
  const maxQuantity = selected?.eligible_quantity || 1;
  const set = (patch) => {
    setForm((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch)) delete next[key];
      if ("itemId" in patch) delete next.quantity;
      return next;
    });
  };

  const review = (event) => {
    event.preventDefault();
    setFormError("");
    const found = config.validate({ ...form, maxQuantity });
    setErrors(found);
    if (Object.keys(found).length) {
      // Move the customer to the first problem rather than leaving it off screen.
      const first = ["itemId", "quantity", "issueType", "reason", "description"].find((key) => found[key]);
      const target = { itemId: "item", quantity: "quantity", issueType: "issue", reason: "reason", description: "description" }[first];
      requestAnimationFrame(() => document.getElementById(id(target))?.focus());
      return;
    }
    setReviewing(true);
  };

  const submit = async () => {
    if (sending.current) return;
    sending.current = true;
    setFormError("");
    setBusy(true);
    try {
      const body = {
        token: view.token,
        type: config.type,
        items: [{ order_item_id: form.itemId, quantity: Number(form.quantity) || 1 }],
        comments: form.description.trim(),
      };
      if (mode === "claim") Object.assign(body, { category: "WRONG_DAMAGED", issue_type: form.issueType });
      else Object.assign(body, { category: mode === "return" ? "CUSTOMER_RETURN" : undefined, reason_code: form.reason });
      const response = await apiRequest("returns/requests", { method: "POST", body });
      setDone(response.data.request);
    } catch (error) {
      setReviewing(false);
      if (error instanceof ApiError && error.status === 401) {
        setFormError("Your session expired. Please find your order again.");
        onReset?.();
      } else if (error instanceof ApiError && error.status === 409) {
        setFormError("A request for this item already exists, or it was just submitted. Check your profile for its status.");
      } else {
        setFormError(messageFor(error, "We couldn't submit your request right now. Please try again."));
      }
      sending.current = false;
    } finally {
      setBusy(false);
    }
  };

  const productLabel = (item) => `${item.product_name}${item.variant_name ? ` — ${item.variant_name}` : ""}`;

  if (reviewing && selected) {
    const rows = buildRequestSummary({ mode, view, form, item: selected });
    return (
      <div className="space-y-5" aria-busy={busy}>
        <p className="font-sans text-[10px] font-bold tracking-[0.3em] text-[#C99524]">REVIEW YOUR REQUEST</p>
        <dl className="rounded-control border border-[#E5D8C8] bg-[#FCF8F2] p-4 font-sans text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-[#E5D8C8] py-2 first:border-t-0">
              <dt className="text-[#6B5A4E]">{label}</dt>
              <dd className="max-w-full break-words text-right font-semibold text-[#21130D]">{value}</dd>
            </div>
          ))}
        </dl>
        <ul className="list-disc space-y-1 pl-5 font-sans text-xs leading-5 text-[#6B5A4E]">
          {modeRules(mode, view).map((rule) => <li key={rule}>{rule}</li>)}
        </ul>
        {formError && <Notice tone="danger">{formError}</Notice>}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={submit} disabled={busy} className={`${primaryButton} flex-1`}>
            {busy ? "SUBMITTING…" : "CONFIRM AND SUBMIT"}
          </button>
          <button type="button" onClick={() => setReviewing(false)} disabled={busy} className={`${secondaryButton} flex-1 disabled:opacity-50`}>
            EDIT
          </button>
        </div>
      </div>
    );
  }

  const quantityLabel = mode === "claim" ? "AFFECTED QUANTITY" : mode === "return" ? "RETURN QUANTITY" : "EXCHANGE QUANTITY";
  const otherRequired = mode !== "claim" && form.reason === "OTHER";

  return (
    <form onSubmit={review} noValidate className="space-y-5">
      {state.message && <Notice tone={state.open ? state.tone : "danger"}>{state.message}</Notice>}

      {state.open && items.length === 0 && (
        <Notice tone="danger">Every item on this order already has a request. You can follow it from your profile.</Notice>
      )}

      {state.open && items.length > 0 && (
        <>
          {mode === "exchange" ? (
            <Field id={id("item")} label="PRODUCT TO EXCHANGE" error={errors.itemId} hint="You will receive the same product and variant.">
              {items.length === 1 ? (
                <p id={id("item")} tabIndex={-1} className={`${inputClass} border-[#E5D8C8] bg-[#FCF8F2]`}>{productLabel(items[0])}</p>
              ) : (
                <select id={id("item")} className={`${inputClass} ${borderFor(errors.itemId)}`} value={form.itemId}
                  onChange={(event) => set({ itemId: event.target.value, quantity: 1 })} aria-invalid={Boolean(errors.itemId)}>
                  {items.map((item) => <option key={item.order_item_id} value={item.order_item_id}>{productLabel(item)} (qty {item.quantity})</option>)}
                </select>
              )}
            </Field>
          ) : (
            <Field id={id("item")} label={mode === "claim" ? "AFFECTED PRODUCT" : "PRODUCT TO RETURN"} error={errors.itemId}>
              <select id={id("item")} className={`${inputClass} ${borderFor(errors.itemId)}`} value={form.itemId}
                onChange={(event) => set({ itemId: event.target.value, quantity: 1 })} aria-invalid={Boolean(errors.itemId)}>
                {items.map((item) => <option key={item.order_item_id} value={item.order_item_id}>{productLabel(item)} (qty {item.quantity})</option>)}
              </select>
            </Field>
          )}

          {selected && (
            <Field id={id("quantity")} label={quantityLabel} error={errors.quantity}
              hint={maxQuantity > 1 ? `Up to ${maxQuantity} of this product can be included.` : "Only 1 of this product was ordered."}>
              {maxQuantity > 1 ? (
                <select id={id("quantity")} className={`${inputClass} ${borderFor(errors.quantity)}`} value={form.quantity}
                  onChange={(event) => set({ quantity: Number(event.target.value) })} aria-invalid={Boolean(errors.quantity)}>
                  {Array.from({ length: maxQuantity }, (_, index) => index + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              ) : (
                <p id={id("quantity")} tabIndex={-1} className={`${inputClass} border-[#E5D8C8] bg-[#FCF8F2]`}>1</p>
              )}
            </Field>
          )}

          {mode === "exchange" && selected && !selected.replacement_in_stock && (
            <Notice>
              The exact same product and variant is not in stock right now. You can still request an exchange; it will stay pending until the same item is available. We never substitute a different item.
            </Notice>
          )}

          {mode === "claim" ? (
            <Field id={id("issue")} label="ISSUE TYPE" error={errors.issueType}>
              <select id={id("issue")} className={`${inputClass} ${borderFor(errors.issueType)}`} value={form.issueType}
                onChange={(event) => set({ issueType: event.target.value })} aria-invalid={Boolean(errors.issueType)}>
                <option value="">Select the issue</option>
                {ISSUE_TYPES.map((issue) => <option key={issue.value} value={issue.value}>{issue.label}</option>)}
              </select>
            </Field>
          ) : (
            <Field id={id("reason")} label={mode === "exchange" ? "EXCHANGE REASON" : "RETURN REASON"} error={errors.reason}>
              <select id={id("reason")} className={`${inputClass} ${borderFor(errors.reason)}`} value={form.reason}
                onChange={(event) => set({ reason: event.target.value })} aria-invalid={Boolean(errors.reason)}>
                <option value="">Select a reason</option>
                {reasons.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </Field>
          )}

          <Field
            id={id("description")}
            label={mode === "claim" ? "DESCRIPTION" : otherRequired ? "PLEASE EXPLAIN" : "ADDITIONAL EXPLANATION (OPTIONAL)"}
            error={errors.description}
            hint={mode === "claim" ? "Tell us what is wrong with the item you received." : otherRequired ? "Required when the reason is “Other”." : undefined}
          >
            <textarea id={id("description")} rows={4} maxLength={1000}
              className={`${inputClass} ${borderFor(errors.description)}`} value={form.description}
              onChange={(event) => set({ description: event.target.value })} aria-invalid={Boolean(errors.description)} />
          </Field>

          <ul className="list-disc space-y-1 pl-5 font-sans text-xs leading-5 text-[#6B5A4E]">
            {modeRules(mode, view).map((rule) => <li key={rule}>{rule}</li>)}
            {mode === "claim" && <li>Photo upload is not available yet. Please describe the issue clearly; our team may contact you for pictures.</li>}
          </ul>

          {formError && <Notice tone="danger">{formError}</Notice>}
          <button type="submit" className={`${primaryButton} w-full`}>REVIEW REQUEST</button>
        </>
      )}
    </form>
  );
}
