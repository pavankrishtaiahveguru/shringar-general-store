"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { PolicyBlocks, PolicyPreview } from "@/components/returns/PolicyDocument";
import PolicyHistory from "@/components/returns/PolicyHistory";
import { ApiError, apiRequest } from "@/lib/apiClient";
import {
  ADMIN_TARGET_HOURS,
  CLAIM_WINDOW_HOURS,
  describePolicyChanges,
  isValidDate,
  parseMarkdown,
  validatePolicyDraft,
} from "@/lib/policyContent";
import { formatDate } from "@/lib/returnExchange";

const outline =
  "inline-flex min-h-11 items-center justify-center border border-[#21130D] px-4 text-[11px] font-bold tracking-[0.12em] text-[#21130D] hover:bg-[#F5EBDD] disabled:opacity-50";
const solid =
  "inline-flex min-h-11 items-center justify-center bg-[#21130D] px-4 text-[11px] font-bold tracking-[0.12em] text-[#FCF8F2] hover:bg-[#C99524] hover:text-[#21130D] disabled:opacity-50";
const control =
  "min-h-11 w-full border bg-white px-3 text-sm text-[#21130D] outline-none focus:border-[#C99524]";

const toForm = (row) => ({
  policy_text: row?.policy_text || "",
  return_window_days: row?.return_window_days ?? "",
  exchange_window_days: row?.exchange_window_days ?? "",
  excluded_notes: row?.excluded_notes || "",
});

function errorText(error, fallback) {
  return error instanceof ApiError && error.message ? error.message : fallback;
}

function Card({ number, title, badge, children }) {
  return (
    <section className="border border-[#E5D8C8] bg-white p-5" aria-labelledby={`policy-card-${number}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 id={`policy-card-${number}`} className="font-heading text-lg text-[#21130D]">
          {number}. {title}
        </h3>
        {badge && (
          <span className="border border-[#E5D8C8] bg-[#F5EBDD] px-2 py-1 text-[9px] font-bold tracking-[0.14em] text-[#6B5A4E]">
            {badge}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

function Rules({ items }) {
  return (
    <ul className="space-y-2 text-sm leading-6 text-[#6B5A4E]">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#C99524]" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function FieldBlock({ id, label, help, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">
        {label}
      </label>
      {children}
      {help && !error && (
        <p id={`${id}-help`} className="mt-1.5 text-xs leading-5 text-[#8A7A6D]">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-semibold text-[#9B2C2C]">
          {error}
        </p>
      )}
    </div>
  );
}

const ariaFor = (id, error, help) => ({
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : help ? `${id}-help` : undefined,
});

function ConfirmPublish({ open, onCancel, onConfirm, busy, changes, nextVersion, current }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);
  if (!open) return null;
  const nothing = Boolean(current) && changes.length === 0;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#21130D]/60 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-title"
        aria-describedby="publish-desc"
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto border border-[#E5D8C8] bg-[#FCF8F2] p-5 sm:p-6"
      >
        <h2 id="publish-title" className="font-heading text-2xl text-[#21130D]">
          Publish version {nextVersion}?
        </h2>
        <p id="publish-desc" className="mt-2 text-sm leading-6 text-[#6B5A4E]">
          This makes the policy visible to customers immediately. Requests already submitted keep the policy version they were submitted under, and the current version stays in the history.
        </p>
        <h3 className="mt-4 text-[10px] font-bold tracking-[0.16em] text-[#9A6F12]">
          {current ? `CHANGES FROM PUBLISHED VERSION ${current.version}` : "FIRST PUBLISHED POLICY"}
        </h3>
        {changes.length > 0 ? (
          <ul className="mt-2 space-y-2 text-sm leading-6 text-[#21130D]">
            {changes.map((change) => (
              <li key={change} className="border-l-2 border-[#C99524] bg-white px-3 py-2">{change}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-[#6B5A4E]">
            {nothing ? "There are no customer-facing changes compared with the published version, so there is nothing to publish." : "Customers will see this policy for the first time."}
          </p>
        )}
        <p className="mt-4 text-xs leading-5 text-[#8A7A6D]">
          Fixed rules do not change: wrong or damaged claims are reported within {CLAIM_WINDOW_HOURS} hours of delivery, every request needs manual approval, and the transport payer follows the request category.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" className={outline} onClick={onCancel} disabled={busy}>CANCEL</button>
          <button type="button" className={solid} onClick={onConfirm} disabled={busy || nothing}>
            {busy ? "PUBLISHING…" : `CONFIRM AND PUBLISH VERSION ${nextVersion}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PolicyEditor() {
  const [loaded, setLoaded] = useState(false);
  const [published, setPublished] = useState(null);
  const [latest, setLatest] = useState(null);
  const [draft, setDraft] = useState(null);
  const [baseline, setBaseline] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    apiRequest("admin/returns/policy", { cache: "no-store" })
      .then((response) => {
        const { latest: last, published: live } = response.data;
        // An unpublished draft newer than the live version is what the admin was
        // working on; otherwise start from the published policy.
        const draftIsNewer = last && !last.is_published && (!live || last.version > live.version);
        const source = draftIsNewer ? last : live || last;
        setPublished(live);
        setLatest(last);
        setDraft(toForm(source));
        setBaseline(toForm(source));
        setLoaded(true);
      })
      .catch(() => toast.error("Unable to load the policy."));
  }, []);

  const changes = useMemo(() => (draft ? describePolicyChanges(published, draft) : []), [published, draft]);

  if (!loaded || !draft) return <p className="mt-6 text-sm text-[#6B5A4E]">Loading…</p>;

  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  const hasUnpublishedDraft = Boolean(latest && !latest.is_published && (!published || latest.version > published.version));
  const nextVersion = (latest?.version ?? 0) + 1;
  // Legacy values are carried through unchanged; they never affect refunds.
  const legacy = latest || published || {};
  const set = (patch) => {
    setDraft({ ...draft, ...patch });
    // a field's error disappears as soon as the admin edits that field
    setErrors((previous) => Object.fromEntries(Object.entries(previous).filter(([key]) => !(key in patch))));
  };

  const payload = (publish) => ({
    is_published: publish,
    policy_text: draft.policy_text,
    return_window_days: draft.return_window_days === "" ? null : Number(draft.return_window_days),
    exchange_window_days: draft.exchange_window_days === "" ? null : Number(draft.exchange_window_days),
    refund_includes_shipping: legacy.refund_includes_shipping ?? null,
    reverse_shipping_payer: legacy.reverse_shipping_payer ?? null,
    exchange_price_difference_mode: legacy.exchange_price_difference_mode ?? null,
    excluded_notes: draft.excluded_notes,
  });

  const send = async (publish) => {
    setBusy(true);
    try {
      const response = await apiRequest("admin/returns/policy", { method: "POST", body: payload(publish) });
      const saved = response.data.policy;
      setLatest(saved);
      if (publish) setPublished(saved);
      setBaseline(draft);
      toast.success(publish ? `Version ${saved.version} published.` : `Draft saved as version ${saved.version}. It is not visible to customers.`);
      return true;
    } catch (error) {
      toast.error(errorText(error, "Unable to save the policy."));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveDraft = () => {
    const found = validatePolicyDraft(draft);
    setErrors(found);
    if (Object.keys(found).length) return;
    send(false);
  };

  const askPublish = () => {
    const found = validatePolicyDraft(draft, { forPublish: true });
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error("Fix the highlighted fields before publishing.");
      return;
    }
    setConfirmOpen(true);
  };

  const confirmPublish = async () => {
    const ok = await send(true);
    if (ok) setConfirmOpen(false);
  };

  const reset = (row) => {
    setDraft(toForm(row));
    setErrors({});
  };

  const statusChips = (
    <div className="flex flex-wrap items-center gap-2" aria-label="Policy status">
      {published ? (
        <span className="border border-[#BFD8C4] bg-[#EEF7EF] px-3 py-1.5 text-[11px] font-bold tracking-[0.08em] text-[#1F5F2B]">
          PUBLISHED · VERSION {published.version}
          {isValidDate(published.published_at) ? ` · ${formatDate(published.published_at)}` : ""}
        </span>
      ) : (
        <span className="border border-[#E8C9C9] bg-[#FBEFEF] px-3 py-1.5 text-[11px] font-bold tracking-[0.08em] text-[#9B2C2C]">
          NOTHING PUBLISHED — CUSTOMERS CANNOT SUBMIT REQUESTS
        </span>
      )}
      {hasUnpublishedDraft && (
        <span className="border border-[#E8D7A8] bg-[#FBF5E3] px-3 py-1.5 text-[11px] font-bold tracking-[0.08em] text-[#8A6A12]">
          SAVED DRAFT · VERSION {latest.version} · NOT LIVE
        </span>
      )}
      {dirty && (
        <span className="border border-[#D8D2CA] bg-white px-3 py-1.5 text-[11px] font-bold tracking-[0.08em] text-[#6B5A4E]">
          UNSAVED CHANGES
        </span>
      )}
    </div>
  );

  const previewPolicy = {
    ...draft,
    return_window_days: draft.return_window_days === "" ? null : Number(draft.return_window_days) || null,
    exchange_window_days: draft.exchange_window_days === "" ? null : Number(draft.exchange_window_days) || null,
    version: nextVersion,
  };
  const returnWindow = draft.return_window_days === "" ? "not set" : `${draft.return_window_days} days`;
  const exchangeWindow = draft.exchange_window_days === "" ? "not set" : `${draft.exchange_window_days} days`;

  return (
    <div className="mt-5 space-y-5">
      <div className="border border-[#E5D8C8] bg-white p-5">
        {statusChips}
        <p className="mt-3 max-w-3xl text-sm leading-6 text-[#6B5A4E]">
          Saving a draft never changes what customers see. Publishing creates a new version and keeps every earlier version; each request stores the version it was submitted under.
        </p>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <Card number={1} title="General policy">
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldBlock id="policy-return-window" label="RETURN WINDOW (DAYS AFTER DELIVERY)" help="Whole days, 1–365. Used for customer-initiated returns." error={errors.return_window_days}>
                <input id="policy-return-window" type="number" inputMode="numeric" min="1" max="365" step="1" value={draft.return_window_days} onChange={(e) => set({ return_window_days: e.target.value })} className={`${control} ${errors.return_window_days ? "border-[#9B2C2C]" : "border-[#E5D8C8]"}`} {...ariaFor("policy-return-window", errors.return_window_days, true)} />
              </FieldBlock>
              <FieldBlock id="policy-exchange-window" label="EXCHANGE WINDOW (DAYS AFTER DELIVERY)" help="Whole days, 1–365. Used for exchange requests." error={errors.exchange_window_days}>
                <input id="policy-exchange-window" type="number" inputMode="numeric" min="1" max="365" step="1" value={draft.exchange_window_days} onChange={(e) => set({ exchange_window_days: e.target.value })} className={`${control} ${errors.exchange_window_days ? "border-[#9B2C2C]" : "border-[#E5D8C8]"}`} {...ariaFor("policy-exchange-window", errors.exchange_window_days, true)} />
              </FieldBlock>
            </div>
            <div className="mt-4">
              <FieldBlock id="policy-text" label="POLICY INTRODUCTION AND GENERAL TERMS" help={`Shown on the public Return Policy page. Use ### headings such as “Return Eligibility”, “Exchange Policy”, “Refund Policy”, “Return Shipping” or “How to Request a Return or Exchange” to place text in the matching section; use “- ” for bullets and “1. ” for steps. ${draft.policy_text.length}/10000`} error={errors.policy_text}>
                <textarea id="policy-text" rows={14} maxLength={10000} value={draft.policy_text} onChange={(e) => set({ policy_text: e.target.value })} className={`min-h-48 w-full resize-y border bg-white px-3 py-3 text-sm leading-6 text-[#21130D] outline-none focus:border-[#C99524] ${errors.policy_text ? "border-[#9B2C2C]" : "border-[#E5D8C8]"}`} {...ariaFor("policy-text", errors.policy_text, true)} />
              </FieldBlock>
            </div>
          </Card>

          <Card number={2} title="Wrong or damaged products" badge="FIXED BY THE SYSTEM">
            <Rules items={[
              `Customers can submit within ${CLAIM_WINDOW_HOURS} hours after the actual recorded delivery time.`,
              "Every claim needs manual admin approval; admins can still approve or reject a claim that was submitted in time after the window has closed.",
              "Shringar General Store pays the applicable return transportation.",
              "No customer-paid return transportation is deducted from the refund.",
            ]} />
          </Card>

          <Card number={3} title="Customer-initiated returns" badge="FIXED BY THE SYSTEM">
            <Rules items={[
              `Return window: ${returnWindow} after delivery (set in section 1).`,
              `Manual admin approval. The ${ADMIN_TARGET_HOURS}-hour decision target is only a target: requests are never approved or rejected automatically.`,
              "The customer pays the actual applicable return courier charge.",
              "The refund is calculated only after an admin records the actual transport charge from the courier's bill. No default or estimated fee is ever shown or assumed.",
            ]} />
          </Card>

          <Card number={4} title="Exchanges" badge="FIXED BY THE SYSTEM">
            <Rules items={[
              `Exchange window: ${exchangeWindow} after delivery (set in section 1).`,
              "Subject to product availability and manual approval.",
              "The returned product must be received and inspected first.",
              "The replacement is the same product, same variant and same quantity. An exchange is a replacement, not a refund.",
            ]} />
          </Card>

          <Card number={5} title="Refund information" badge="FIXED BY THE SYSTEM">
            <Rules items={[
              "Eligible refunds are processed after approval and the required return and inspection steps.",
              "Customer-initiated returns: the recorded customer-paid return transportation is deducted from the refund.",
              "Wrong or damaged claims: no transport deduction.",
              "Original outbound delivery charges are not refunded.",
              "Refunds go to the original payment method where supported; bank and provider processing times may vary.",
            ]} />
          </Card>

          <Card number={6} title="Exclusions">
            <FieldBlock id="policy-exclusions" label="NON-RETURNABLE ITEMS AND EXCLUSIONS" help={`One item per line starting with “- ” so customers see readable bullets. ${draft.excluded_notes.length}/5000`} error={errors.excluded_notes}>
              <textarea id="policy-exclusions" rows={7} maxLength={5000} value={draft.excluded_notes} onChange={(e) => set({ excluded_notes: e.target.value })} className={`min-h-32 w-full resize-y border bg-white px-3 py-3 text-sm leading-6 text-[#21130D] outline-none focus:border-[#C99524] ${errors.excluded_notes ? "border-[#9B2C2C]" : "border-[#E5D8C8]"}`} {...ariaFor("policy-exclusions", errors.excluded_notes, true)} />
            </FieldBlock>
            {draft.excluded_notes.trim() && (
              <div className="mt-3 border-t border-[#E5D8C8] pt-3">
                <p className="mb-2 text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">HOW CUSTOMERS SEE IT</p>
                <PolicyBlocks blocks={parseMarkdown(draft.excluded_notes)} />
              </div>
            )}
          </Card>

          <details className="border border-[#E5D8C8] bg-white p-5">
            <summary className="cursor-pointer text-sm font-semibold text-[#21130D]">
              Legacy fields (not used by any calculation)
            </summary>
            <p className="mt-3 text-sm leading-6 text-[#6B5A4E]">
              These older fields are kept only so existing policy versions stay intact. They do <strong>not</strong> control who pays return transportation or what is refunded: the payer is decided by the request category, and outbound delivery charges are never refunded.
            </p>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div className="border border-[#E5D8C8] bg-[#FCF8F2] p-3">
                <dt className="text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">REVERSE SHIPPING PAYER (LEGACY)</dt>
                <dd className="mt-1 text-[#21130D]">{legacy.reverse_shipping_payer || "Not set"} — read only</dd>
              </div>
              <div className="border border-[#E5D8C8] bg-[#FCF8F2] p-3">
                <dt className="text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">REFUND INCLUDES SHIPPING (LEGACY)</dt>
                <dd className="mt-1 text-[#21130D]">{legacy.refund_includes_shipping === true ? "Yes" : legacy.refund_includes_shipping === false ? "No" : "Not set"} — read only</dd>
              </div>
            </dl>
          </details>

          <div className="sticky bottom-0 z-10 -mx-1 flex flex-col gap-2 border border-[#E5D8C8] bg-[#FCF8F2]/95 p-3 backdrop-blur sm:flex-row sm:flex-wrap sm:items-center">
            <button type="button" className={outline} disabled={busy} onClick={saveDraft}>SAVE DRAFT</button>
            <button type="button" className={solid} disabled={busy} onClick={askPublish}>PUBLISH NEW VERSION</button>
            <button type="button" className={outline} disabled={busy || !dirty} onClick={() => reset(hasUnpublishedDraft ? latest : published || latest)}>DISCARD CHANGES</button>
            {published && <button type="button" className={outline} disabled={busy} onClick={() => reset(published)}>RESET TO PUBLISHED</button>}
          </div>
        </div>

        <aside className="min-w-0 border border-[#E5D8C8] bg-[#FCF8F2] p-5 xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)] xl:overflow-y-auto" aria-label="Customer preview">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-lg text-[#21130D]">Customer preview</h3>
            <span className="text-[10px] font-bold tracking-[0.14em] text-[#9A6F12]">DRAFT — NOT LIVE</span>
          </div>
          <PolicyPreview policy={previewPolicy} />
        </aside>
      </div>

      <PolicyHistory refreshKey={`${latest?.id ?? "none"}-${published?.id ?? "none"}`} />

      <ConfirmPublish
        open={confirmOpen}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={confirmPublish}
        busy={busy}
        changes={changes}
        nextVersion={nextVersion}
        current={published}
      />
    </div>
  );
}
