"use client";

import { useState } from "react";
import { ApiError, apiRequest } from "@/lib/apiClient";
import { validateLookup } from "@/lib/returnExchange";
import { Field, Notice, borderFor, inputClass, primaryButton } from "@/components/returns/formParts";

// The single order lookup shared by every request form on a page. The server
// answers a wrong order number and a wrong contact identically, so this never
// reveals which one was wrong.
export default function OrderFinder({ idPrefix = "find", initialOrder = "", onFound }) {
  const [lookup, setLookup] = useState({ orderNumber: initialOrder, contact: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const id = (name) => `${idPrefix}-${name}`;

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setFormError("");
    const found = validateLookup(lookup);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const response = await apiRequest("returns/lookup", {
        method: "POST",
        body: { order_number: lookup.orderNumber.trim(), contact: lookup.contact.trim() },
      });
      onFound(response.data, lookup.contact.trim());
    } catch (error) {
      setFormError(
        error instanceof ApiError && error.status >= 400 && error.status < 500
          ? error.message
          : "We couldn't look up your order right now. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5" aria-busy={busy}>
      <Field id={id("order")} label="ORDER NUMBER" error={errors.orderNumber}>
        <input
          id={id("order")}
          className={`${inputClass} ${borderFor(errors.orderNumber)}`}
          value={lookup.orderNumber}
          onChange={(event) => setLookup({ ...lookup, orderNumber: event.target.value })}
          placeholder="e.g. SGS-100001"
          autoComplete="off"
          maxLength={32}
          disabled={busy}
          aria-invalid={Boolean(errors.orderNumber)}
          aria-describedby={errors.orderNumber ? `${id("order")}-error` : undefined}
        />
      </Field>
      <Field id={id("contact")} label="REGISTERED MOBILE NUMBER OR EMAIL" error={errors.contact}>
        <input
          id={id("contact")}
          className={`${inputClass} ${borderFor(errors.contact)}`}
          value={lookup.contact}
          onChange={(event) => setLookup({ ...lookup, contact: event.target.value })}
          placeholder="Phone number or email"
          autoComplete="off"
          maxLength={254}
          disabled={busy}
          aria-invalid={Boolean(errors.contact)}
          aria-describedby={errors.contact ? `${id("contact")}-error` : undefined}
        />
      </Field>
      {formError && <Notice tone="danger">{formError}</Notice>}
      <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
        {busy ? "FINDING ORDER…" : "FIND MY ORDER"}
      </button>
    </form>
  );
}
