"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FiArrowRight, FiHash, FiMail } from "react-icons/fi";
import { apiRequest } from "@/lib/apiClient";
import OtpVerification from "@/components/auth/OtpVerification";

const ORDER_NUMBER = /^SGS-\d{1,12}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE = /^(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;

function Field({ id, label, icon: Icon, error, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-sans text-[9px] font-bold tracking-[0.2em] text-[#6B5A4E]">
        {label}
      </label>
      <div className="relative">
        <Icon aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8B7E]" />
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-12 w-full rounded-control border bg-white pl-11 pr-3.5 font-sans text-sm text-[#21130D] outline-none transition-colors placeholder:text-[#B5A79B] focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30 ${error ? "border-[#A65346]" : "border-[#E5D8C8]"}`}
          {...props}
        />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 font-sans text-[11px] leading-5 text-[#A65346]">
          {error}
        </p>
      )}
    </div>
  );
}

// Order number + contact, then a one-time code. Nothing about the order is shown
// until the code is verified.
export default function TrackOrderLookup({ showMyOrders = false }) {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [myOrders, setMyOrders] = useState([]);
  const sending = useRef(false);

  // The order email links here with ?order=SGS-… to save typing.
  useEffect(() => {
    const number = new URLSearchParams(window.location.search).get("order")?.toUpperCase();
    if (number && ORDER_NUMBER.test(number)) {
      queueMicrotask(() => setOrderNumber(number));
    }
  }, []);

  // A signed-in customer can simply pick their order. Signed out: nothing shown.
  useEffect(() => {
    if (!showMyOrders) return undefined;
    let active = true;
    apiRequest("customer/orders")
      .then((response) => {
        if (active) setMyOrders((response.data?.orders || []).slice(0, 5));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [showMyOrders]);

  const body = () => ({ order_number: orderNumber.trim().toUpperCase(), contact: contact.trim() });

  const sendCode = async () => {
    await apiRequest("track/request-otp", { method: "POST", body: body() });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (sending.current) return;
    const value = body();
    const next = {};
    if (!ORDER_NUMBER.test(value.order_number)) next.order = "Enter the order number from your email, for example SGS-100139.";
    if (!EMAIL.test(value.contact) && !MOBILE.test(value.contact)) next.contact = "Enter the email address or mobile number used for the order.";
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;
    sending.current = true;
    setIsSending(true);
    try {
      await sendCode();
      setCodeSent(true);
    } catch (error) {
      setFormError(error.message || "Unable to send a code right now. Please try again.");
    } finally {
      sending.current = false;
      setIsSending(false);
    }
  };

  const verify = async (code) => {
    try {
      const response = await apiRequest("track/verify-otp", { method: "POST", body: { ...body(), otp: code } });
      router.push(`/track-order/${response.data.order_id}`);
      // Reload the details when already on that order's address.
      window.dispatchEvent(new Event("sgs:order-verified"));
      return true;
    } catch (error) {
      toast.error(error.message || "Unable to verify the code.");
      return false;
    }
  };

  const resend = async () => {
    try {
      await sendCode();
      toast.success("If the details match, a new code is on its way.");
      return true;
    } catch (error) {
      toast.error(error.message || "Unable to resend the code.");
      return false;
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-feature border border-[#E5D8C8] bg-white p-5 shadow-[0_12px_36px_rgba(74,46,24,0.06)] sm:p-8">
        {codeSent ? (
          <>
            <p role="status" className="mb-5 border-l-2 border-[#C99524] pl-3 font-sans text-xs leading-5 text-[#6B5A4E]">
              If these details match an order, we have emailed a 6-digit code to the address on it. It expires in 10 minutes.
            </p>
            <OtpVerification
              email={contact.trim()}
              heading="Verify your order"
              description="Enter the 6-digit code from your email."
              contactLabel="ORDER CONTACT"
              actionLabel="VIEW MY ORDER"
              onVerify={verify}
              onResend={resend}
              onChangeEmail={() => setCodeSent(false)}
            />
          </>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-5">
            <Field id="track-order-number" label="ORDER ID" icon={FiHash} error={errors.order} value={orderNumber} onChange={(event) => setOrderNumber(event.target.value)} placeholder="SGS-100139" autoCapitalize="characters" autoComplete="off" />
            <Field id="track-contact" label="EMAIL OR MOBILE NUMBER" icon={FiMail} error={errors.contact} value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Used when ordering" autoComplete="email" />
            {formError && <p role="alert" className="font-sans text-xs text-[#A65346]">{formError}</p>}
            <button type="submit" disabled={isSending} aria-busy={isSending} className="group inline-flex min-h-12 w-full items-center justify-between gap-3 rounded-action bg-[#21130D] px-5 font-sans text-[10px] font-bold tracking-[0.18em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] disabled:cursor-wait disabled:opacity-65">
              {isSending ? "SENDING CODE..." : "CONTINUE"}
              <FiArrowRight aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </button>
            <p className="font-sans text-[11px] leading-5 text-[#9A8B7E]">
              The code is sent to the email on the order. Guest orders placed without an email can only be viewed in the browser used to place them.
            </p>
          </form>
        )}
      </div>

      {myOrders.length > 0 && !codeSent && (
        <section aria-label="Your recent orders" className="rounded-feature border border-[#E5D8C8] bg-white p-5 sm:p-8">
          <h2 className="font-heading text-2xl text-[#21130D]">Your recent orders</h2>
          <ul className="mt-3 divide-y divide-[#E5D8C8]">
            {myOrders.map((order) => (
              <li key={order.id}>
                <Link href={`/track-order/${order.id}`} className="flex min-h-12 items-center justify-between gap-3 py-3 font-sans text-sm font-semibold text-[#21130D] hover:text-[#C99524]">
                  {order.order_number}
                  <span className="flex items-center gap-2 text-[10px] tracking-[0.14em]">TRACK <FiArrowRight aria-hidden="true" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
