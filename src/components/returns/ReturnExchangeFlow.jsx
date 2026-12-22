"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ApiError, apiRequest } from "@/lib/apiClient";
import { REQUEST_TYPES, validateRequestForm } from "@/lib/returnExchange";

const inputClass =
  "w-full border bg-white px-4 py-3 font-sans text-sm text-[#21130D] outline-none transition-colors focus:border-[#C99524] rounded-control";
const primaryButton =
  "inline-flex min-h-12 items-center justify-center bg-[#21130D] px-8 font-sans text-xs font-bold tracking-[0.18em] text-[#FCF8F2] transition-colors hover:bg-[#C99524] hover:text-[#21130D] disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "inline-flex min-h-12 items-center justify-center border border-[#21130D] px-8 font-sans text-xs font-bold tracking-[0.18em] text-[#21130D] transition-colors hover:bg-[#F5EBDD]";

function Field({ label, error, id, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-sans text-[11px] font-bold tracking-[0.18em] text-[#6B5A4E]">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 font-sans text-xs text-[#9A5147]">
          {error}
        </p>
      )}
    </div>
  );
}

export default function ReturnExchangeFlow() {
  const params = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(params.get("order") || "");
  const [contact, setContact] = useState("");
  const [type, setType] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");
    const found = validateRequestForm({ orderNumber, contact, type });
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const response = await apiRequest("returns/submit", {
        method: "POST",
        body: { order_number: orderNumber.trim(), contact: contact.trim(), type },
      });
      setDone(response.data.request);
    } catch (error) {
      setFormError(
        error instanceof ApiError && error.status >= 400 && error.status < 500
          ? error.message
          : "We couldn't submit your request right now. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-w-0 flex-1 bg-[#F5EBDD] px-4 py-10 text-[#21130D] sm:px-8 sm:py-16">
      <div className="mx-auto w-full max-w-[640px] rounded-[28px] bg-white p-6 shadow-[0_18px_50px_rgba(74,46,24,0.10)] sm:p-10">
        {done ? (
          <section className="text-center" aria-live="polite">
            <p className="font-sans text-[10px] font-bold tracking-[0.3em] text-[#C99524]">REQUEST SUBMITTED</p>
            <h1 className="mt-3 font-heading text-3xl sm:text-4xl">{done.reference}</h1>
            <p className="mx-auto mt-5 max-w-md font-sans text-sm leading-6 text-[#6B5A4E]">
              Your Return / Exchange request has been submitted successfully. Our team will review your request and contact you within 24 hours.
            </p>
            <p className="mt-3 font-sans text-xs text-[#6B5A4E]">
              Reference number: <strong className="text-[#21130D]">{done.reference}</strong>
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/account?section=returns" className={primaryButton}>VIEW IN PROFILE</Link>
              <Link href="/" className={secondaryButton}>CONTINUE SHOPPING</Link>
            </div>
          </section>
        ) : (
          <form onSubmit={submit} noValidate>
            <h1 className="text-center font-heading text-3xl leading-tight sm:text-4xl">Return/Exchange Your Product</h1>
            <p className="mt-2 text-center font-sans text-sm text-[#6B5A4E]">Let&apos;s find your order</p>
            <div className="mt-8 space-y-5">
              <Field id="rx-order" label="ORDER NUMBER" error={errors.orderNumber}>
                <input
                  id="rx-order"
                  className={`${inputClass} ${errors.orderNumber ? "border-[#E6C7C2]" : "border-[#E5D8C8]"}`}
                  value={orderNumber}
                  onChange={(event) => setOrderNumber(event.target.value)}
                  placeholder="e.g. SGS-100001"
                  autoComplete="off"
                  maxLength={32}
                  aria-invalid={Boolean(errors.orderNumber)}
                />
              </Field>
              <Field id="rx-contact" label="REGISTERED PHONE OR EMAIL" error={errors.contact}>
                <input
                  id="rx-contact"
                  className={`${inputClass} ${errors.contact ? "border-[#E6C7C2]" : "border-[#E5D8C8]"}`}
                  value={contact}
                  onChange={(event) => setContact(event.target.value)}
                  placeholder="Phone number or email"
                  autoComplete="off"
                  maxLength={254}
                  aria-invalid={Boolean(errors.contact)}
                />
              </Field>
              <Field id="rx-type" label="REQUEST TYPE" error={errors.type}>
                <select
                  id="rx-type"
                  className={`${inputClass} ${errors.type ? "border-[#E6C7C2]" : "border-[#E5D8C8]"}`}
                  value={type}
                  onChange={(event) => setType(event.target.value)}
                  aria-invalid={Boolean(errors.type)}
                >
                  <option value="">Select request type</option>
                  {REQUEST_TYPES.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </Field>
              {formError && (
                <p role="alert" className="rounded-control border border-[#E6C7C2] bg-[#FBF0EE] p-3 font-sans text-xs text-[#9A5147]">
                  {formError}
                </p>
              )}
              <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
                {busy ? "SUBMITTING…" : "SUBMIT REQUEST"}
              </button>
              <p className="text-center font-sans text-xs text-[#6B5A4E]">
                Read our return policy{" "}
                <Link href="/return-policy" className="font-semibold text-[#C99524] underline underline-offset-4">Here</Link>
              </p>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
