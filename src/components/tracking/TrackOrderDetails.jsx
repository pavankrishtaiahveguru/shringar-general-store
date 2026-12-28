"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { FiCheck } from "react-icons/fi";
import { apiRequest } from "@/lib/apiClient";
import { useGuestSession } from "@/context/GuestSessionContext";
import { deriveProgress } from "@/lib/trackOrder";
import {
  clearTrackingAccess,
  readLinkKey,
  readTrackingAccess,
  saveLinkKey,
} from "@/lib/trackingAccess";
import TrackOrderLookup from "@/components/tracking/TrackOrderLookup";
import TrackOrderShell from "@/components/tracking/TrackOrderShell";

const CARRIERS = { DELHIVERY: "Delhivery", DTDC: "DTDC", RAPIDO: "Rapido" };
const NOTICE_STYLES = {
  error: "border-[#E6C7C2] bg-[#FBF0EE] text-[#7F3E35]",
  warn: "border-[#E8D9A8] bg-[#FBF6E6] text-[#7A5C10]",
  info: "border-[#D5DDE6] bg-[#F1F5F9] text-[#3F5468]",
};
const CARD = "rounded-feature border border-[#E5D8C8] bg-white p-5 sm:p-7";
const LABEL = "font-sans text-[9px] font-bold tracking-[0.16em] text-[#9A8B7E]";

const price = (value) =>
  Number.isFinite(Number(value))
    ? `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : "—";
const words = (value) =>
  String(value || "—").toLowerCase().split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
const when = (value, time = true) => {
  const date = new Date(value || "");
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", ...(time ? { timeStyle: "short" } : {}) }).format(date);
};
const webUrl = (value) => (/^https?:\/\//i.test(value || "") ? value : null);

function Fact({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-1 break-words font-sans text-sm font-semibold text-[#21130D]">{children}</dd>
    </div>
  );
}

export default function TrackOrderDetails({ orderId }) {
  const reduceMotion = useReducedMotion();
  const { ready, getOrderToken } = useGuestSession();
  const guestToken = ready && orderId ? getOrderToken(orderId) : null;
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState("loading");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const reload = () => setVersion((value) => value + 1);
    window.addEventListener("sgs:order-found", reload);
    return () => window.removeEventListener("sgs:order-found", reload);
  }, []);

  useEffect(() => {
    let active = true;
    const headers = {};
    // An order email link carries its secret after "#". Keep it for this tab and
    // take it out of the address bar.
    const emailed = new URLSearchParams(window.location.hash.slice(1)).get("key");
    if (emailed) {
      saveLinkKey(orderId, emailed);
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    const linkKey = readLinkKey(orderId);
    if (linkKey) headers["x-order-link-key"] = linkKey;
    const trackingToken = readTrackingAccess(orderId);
    if (trackingToken) headers["x-order-tracking-token"] = trackingToken;
    if (guestToken) headers["x-guest-order-token"] = guestToken;
    apiRequest(`track/orders/${encodeURIComponent(orderId)}`, { headers })
      .then((response) => {
        if (!active) return;
        setOrder(response.data.order);
        setStatus("ready");
      })
      .catch((error) => {
        if (!active) return;
        setOrder(null);
        setStatus(error.status === 401 ? "verify" : "error");
      });
    return () => {
      active = false;
    };
  }, [orderId, guestToken, version]);

  if (status === "verify") {
    return (
      <TrackOrderShell title="Track your order" subtitle="Enter your order ID and the email or mobile number used when ordering." width="max-w-lg">
        <TrackOrderLookup />
      </TrackOrderShell>
    );
  }
  if (status !== "ready" || !order) {
    return (
      <TrackOrderShell title="Track your order">
        <div className={CARD}>
          {status === "error" ? (
            <div className="text-center">
              <p role="alert" className="font-sans text-sm text-[#A65346]">We could not load this order right now.</p>
              <button type="button" onClick={() => { setStatus("loading"); setVersion((value) => value + 1); }} className="mt-4 min-h-11 rounded-action border border-[#D9C9B8] px-5 font-sans text-xs font-bold">
                TRY AGAIN
              </button>
            </div>
          ) : (
            <p aria-live="polite" className="py-6 text-center font-sans text-sm text-[#6B5A4E]">Loading your order...</p>
          )}
        </div>
      </TrackOrderShell>
    );
  }

  const progress = deriveProgress(order);
  const shipment = order.shipment;
  const carrier = CARRIERS[shipment?.provider || order.shipping_carrier] || null;
  const latest = order.tracking_events?.[0] || null;
  const full = order.access === "full";
  const trackingUrl = webUrl(shipment?.tracking_url);

  return (
    <TrackOrderShell title={order.order_number} subtitle={`Ordered on ${when(order.created_at, false)}`}>
      <div className="space-y-5">
        <section className={CARD} aria-live="polite">
          <p className={LABEL}>CURRENT STATUS</p>
          <p className="mt-1 font-heading text-3xl text-[#21130D]" data-testid="current-status">{progress.headline}</p>

          {progress.notices.length > 0 && (
            <ul aria-label="Order alerts" className="mt-4 space-y-2">
              {progress.notices.map((notice) => (
                <li key={notice.code} className={`border px-3 py-2 font-sans text-xs leading-5 ${NOTICE_STYLES[notice.tone] || NOTICE_STYLES.info}`}>
                  <span className="font-semibold">{notice.label}</span>
                  <span className="block">{notice.message}</span>
                </li>
              ))}
            </ul>
          )}
          {order.return_requests?.map((request) => (
            <p key={request.reference} className="mt-3 border border-[#D5DDE6] bg-[#F1F5F9] px-3 py-2 font-sans text-xs text-[#3F5468]">
              {words(request.request_type)} request {request.reference}: {words(request.status)}
            </p>
          ))}

          {progress.showSteps && (
            <ol aria-label="Order progress" className="mt-6">
              {progress.steps.map((step, index) => (
                <motion.li
                  key={step.key}
                  initial={reduceMotion ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: reduceMotion ? 0 : index * 0.05 }}
                  aria-current={step.state === "current" ? "step" : undefined}
                  data-state={step.state}
                  className="relative flex gap-4 pb-6 last:pb-0"
                >
                  {index < progress.steps.length - 1 && (
                    <span aria-hidden="true" className={`absolute left-[13px] top-7 h-full w-px ${step.state === "complete" ? "bg-[#C99524]" : "bg-[#E5D8C8]"}`} />
                  )}
                  <span aria-hidden="true" className={`z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${step.state === "complete" ? "border-[#C99524] bg-[#C99524] text-white" : step.state === "current" ? "border-[#C99524] bg-white shadow-[0_0_0_4px_rgba(201,149,36,0.2)]" : "border-[#D9C9B8] bg-[#FCF8F2]"}`}>
                    {step.state === "complete" ? <FiCheck className="h-3.5 w-3.5" /> : step.state === "current" ? <span className="h-2.5 w-2.5 rounded-full bg-[#C99524]" /> : null}
                  </span>
                  <span className="min-w-0 pt-1">
                    <span className={`block font-sans text-sm font-semibold ${step.state === "upcoming" ? "text-[#9A8B7E]" : "text-[#21130D]"}`}>
                      {step.title}
                      <span className="sr-only">: {step.state}</span>
                    </span>
                    {step.timestamp && <span className="block font-sans text-[11px] text-[#9A8B7E]">{when(step.timestamp)}</span>}
                  </span>
                </motion.li>
              ))}
            </ol>
          )}
        </section>

        <section className={CARD}>
          <h2 className="font-heading text-2xl text-[#21130D]">Shipment</h2>
          {shipment?.awb ? (
            <>
              <dl className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
                <Fact label="COURIER">{carrier || shipment.service_name || "—"}</Fact>
                <Fact label="AWB / TRACKING NUMBER">{shipment.awb}</Fact>
                <Fact label="SHIPMENT STATUS">{shipment.latest_status || "Booked"}</Fact>
                {order.expected_delivery_date && <Fact label="ESTIMATED DELIVERY">{when(order.expected_delivery_date, false)}</Fact>}
              </dl>
              {(shipment.latest_status || latest) && (
                <p className="mt-4 bg-[#F5EBDD]/70 p-3 font-sans text-xs leading-5 text-[#6B5A4E]">
                  Latest update: <strong>{shipment.latest_status || latest.delhivery_status}</strong>
                  {shipment.latest_location ? ` · ${shipment.latest_location}` : ""}
                  {shipment.latest_event_timestamp ? ` · ${when(shipment.latest_event_timestamp)}` : ""}
                </p>
              )}
              {trackingUrl && (
                <a href={trackingUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block font-sans text-xs font-bold text-[#8B681B] underline">
                  Track on the courier website
                </a>
              )}
            </>
          ) : (
            <p className="mt-3 font-sans text-sm leading-6 text-[#6B5A4E]">
              {carrier ? `Delivery by ${carrier}. ` : ""}A tracking number is not available yet. It will appear here once the courier is booked.
            </p>
          )}

          {order.tracking_events?.length > 0 && (
            <>
              <h3 className={`mt-6 ${LABEL}`}>TRACKING HISTORY</h3>
              <ol className="mt-3 space-y-3">
                {order.tracking_events.map((event) => (
                  <li key={event.id} className={`border-l-2 pl-3 ${event.is_exception ? "border-[#A65346]" : "border-[#C99524]"}`}>
                    <p className="font-sans text-sm font-semibold text-[#21130D]">{event.delhivery_status}</p>
                    {event.customer_message && <p className="font-sans text-xs text-[#7F3E35]">{event.customer_message}</p>}
                    <p className="font-sans text-[11px] text-[#9A8B7E]">
                      {when(event.event_timestamp)}
                      {event.location ? ` · ${event.location}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>

        {!full && (
          <section className={CARD}>
            <h2 className="font-heading text-2xl text-[#21130D]">Order details</h2>
            <p className="mt-3 font-sans text-sm leading-6 text-[#6B5A4E]">
              To protect your privacy, items, total and payment details are not shown here. If you
              received an order email, its &ldquo;View your order&rdquo; button shows them. Account
              holders can also{" "}
              <Link href="/login" className="cursor-pointer font-bold text-[#8B681B] underline">sign in</Link>.
            </p>
          </section>
        )}

        {full && (
          <section className={CARD}>
            <h2 className="font-heading text-2xl text-[#21130D]">Order details</h2>
            <ul className="mt-3 divide-y divide-[#E5D8C8] border-y border-[#E5D8C8]">
              {order.items.map((item, index) => (
                <li key={index} className="flex items-center gap-3 py-3">
                  {item.product_image ? (
                    <Image src={item.product_image} alt="" width={56} height={56} unoptimized className="h-14 w-14 shrink-0 rounded-control border border-[#E5D8C8] object-cover" />
                  ) : (
                    <span aria-hidden="true" className="h-14 w-14 shrink-0 rounded-control bg-[#F5EBDD]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="type-name break-words text-[#21130D]">{item.product_name}</p>
                    <p className="font-sans text-xs text-[#6B5A4E]">
                      {item.variant_name ? `${item.variant_name} · ` : ""}Qty {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 font-sans text-sm font-semibold">{price(item.line_total)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Fact label="ORDER TOTAL">{price(order.total_amount)}</Fact>
              <Fact label="PAYMENT METHOD">{order.payment_method ? (order.payment_method.toLowerCase() === "upi" ? "UPI" : words(order.payment_method)) : "Online payment"}</Fact>
              <Fact label="PAYMENT STATUS">{words(order.payment_status)}</Fact>
              <Fact label="ORDER STATUS">{progress.headline}</Fact>
              {order.contact?.email && <Fact label="EMAIL">{order.contact.email}</Fact>}
              {order.contact?.mobile && <Fact label="MOBILE">{order.contact.mobile}</Fact>}
            </dl>
          </section>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/track-order" className="flex min-h-12 flex-1 items-center justify-center rounded-action border border-[#21130D] font-sans text-[11px] font-bold tracking-[0.14em]">
            TRACK ANOTHER ORDER
          </Link>
          <Link
            href="/track-order"
            onClick={() => clearTrackingAccess(orderId)}
            className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-action font-sans text-[11px] font-bold tracking-[0.14em] text-[#6B5A4E] underline"
          >
            END SECURE VIEW
          </Link>
        </div>
      </div>
    </TrackOrderShell>
  );
}
