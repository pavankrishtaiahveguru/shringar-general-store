"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiArrowRight, FiCheckCircle } from "react-icons/fi";
import { apiRequest } from "@/lib/apiClient";
import { useGuestSession } from "@/context/GuestSessionContext";
import OrderTimeline from "@/components/orders/OrderTimeline";
import DownloadInvoiceButton from "@/components/orders/DownloadInvoiceButton";

function formatPrice(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function OrderConfirmationContent({ orderId, isGuestOrder }) {
  const router = useRouter();
  const { ready: guestReady, getOrderToken } = useGuestSession();
  const guestToken = isGuestOrder && orderId ? getOrderToken(orderId) : null;
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [retryVersion, setRetryVersion] = useState(0);
  const paymentConfirmed = order?.payment_status === "PAID";
  const paymentNeedsReview = order?.payment_status === "RECONCILIATION_REQUIRED";
  const paymentRefunded = order?.payment_status === "REFUNDED";
  const paymentPartiallyRefunded = order?.payment_status === "PARTIALLY_REFUNDED";
  const latestPayment = Array.isArray(order?.payments)
    ? [...order.payments].reverse().find((payment) => payment.razorpay_payment_id)
    : null;
  const orderAddress =
    order?.shipping_address && typeof order.shipping_address === "object"
      ? order.shipping_address
      : null;

  useEffect(() => {
    if (!orderId || (isGuestOrder && !guestReady) || (isGuestOrder && !guestToken)) {
      return;
    }
    let active = true;
    apiRequest(
      isGuestOrder ? `guest/orders/${orderId}` : `customer/orders/${orderId}`,
      isGuestOrder
        ? { headers: { "x-guest-order-token": guestToken } }
        : undefined,
    )
      .then((response) => {
        if (active) setOrder(response.data?.order || null);
      })
      .catch((requestError) => {
        if (!active) return;
        if (!isGuestOrder && requestError.status === 401) {
          // Come back to this order after signing in.
          router.replace(`/login?redirect=${encodeURIComponent(`/order-confirmation/${orderId}`)}`);
          return;
        }
        setError(requestError.message || "Unable to load order details.");
      });
    return () => {
      active = false;
    };
  }, [orderId, isGuestOrder, guestReady, guestToken, retryVersion, router]);

  const accessError =
    isGuestOrder &&
    guestReady &&
    !guestToken &&
    "Guest order access is unavailable in this browser session.";
  const displayError =
    error ||
    accessError ||
    (!orderId ? "A valid order ID is required." : "");

  return (
    <main className="min-h-dvh bg-[#FCF8F2] px-5 py-12 sm:px-8 lg:py-20">
      <div className="mx-auto max-w-3xl rounded-feature border border-[#E5D8C8] bg-white p-6 shadow-[0_12px_36px_rgba(74,46,24,0.06)] sm:p-10">
        {displayError ? (
          <div className="text-center">
            <h1 className="font-heading text-3xl">Unable to load order details</h1>
            <p className="mt-3 text-sm text-[#6B5A4E]" role="alert">
              {displayError}
            </p>
            {error && (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setRetryVersion((version) => version + 1);
                }}
                className="mt-5 min-h-11 rounded-action border border-[#D9C9B8] px-5 text-xs font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
              >
                TRY AGAIN
              </button>
            )}
            {!isGuestOrder && (
              <Link href="/account" className="mt-4 block text-xs font-bold underline">
                GO TO MY ACCOUNT
              </Link>
            )}
          </div>
        ) : !order ? (
          <p className="py-8 text-center text-sm text-[#6B5A4E]" aria-live="polite">
            Loading order details...
          </p>
        ) : (
          <>
            <div className="text-center">
              {paymentConfirmed && (
                <FiCheckCircle className="mx-auto h-16 w-16 text-[#456B43]" />
              )}
              <p className="mt-5 text-[9px] font-bold tracking-[0.25em] text-[#C99524]">
                {paymentConfirmed
                  ? "ORDER PLACED"
                  : paymentNeedsReview
                    ? "PAYMENT UNDER REVIEW"
                    : paymentRefunded
                      ? "PAYMENT REFUNDED"
                      : paymentPartiallyRefunded
                        ? "PAYMENT PARTIALLY REFUNDED"
                        : "PAYMENT NOT CONFIRMED"}
              </p>
              <h1 className="mt-2 font-heading text-4xl">
                {paymentConfirmed
                  ? "Thank you"
                  : paymentNeedsReview
                    ? "We are reviewing your payment"
                    : paymentRefunded
                      ? "Your payment was refunded"
                      : paymentPartiallyRefunded
                        ? "Your payment was partially refunded"
                        : "Payment pending"}
              </h1>
              <p className="mt-3 text-sm text-[#6B5A4E]">
                {paymentConfirmed
                  ? "Your payment is confirmed."
                  : paymentNeedsReview
                    ? "Your payment needs a manual review. Please contact customer support before trying to pay again."
                    : paymentRefunded
                      ? "The payment was refunded. Contact customer support if you need more information."
                      : paymentPartiallyRefunded
                        ? "Part of your payment was refunded. Contact customer support for details."
                        : order.payment_status === "FAILED"
                          ? "Your payment was not completed. You can return to checkout to try again."
                          : "Your payment has not been confirmed yet. Please check again later."}
              </p>
            </div>

            <section className="mt-7 grid gap-4 border-y border-[#E5D8C8] py-5 sm:grid-cols-2">
              <div>
                <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                  ORDER NUMBER
                </p>
                <p className="mt-1 font-heading text-xl">{order.order_number}</p>
              </div>
              <div>
                <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                  ORDER DATE
                </p>
                <p className="mt-1 font-heading text-xl">{formatDate(order.created_at)}</p>
              </div>
              <div>
                <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                  {paymentConfirmed ? "TOTAL PAID" : "ORDER TOTAL"}
                </p>
                <p className="mt-1 font-heading text-xl">
                  {formatPrice(order.total_amount)}
                </p>
              </div>
              <div>
                <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                  PAYMENT STATUS
                </p>
                <p className="mt-1 text-sm font-semibold">{order.payment_status}</p>
              </div>
              <div>
                <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                  ORDER STATUS
                </p>
                <p className="mt-1 text-sm font-semibold">{order.shipping_status}</p>
              </div>
              {paymentConfirmed && latestPayment && (
                <>
                  <div>
                    <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                      PAYMENT ID
                    </p>
                    <p className="mt-1 break-all text-sm font-semibold">
                      {latestPayment.razorpay_payment_id}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                      PAYMENT METHOD
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {latestPayment.method || "Razorpay"}
                    </p>
                  </div>
                </>
              )}
            </section>

            {Array.isArray(order.items) && order.items.length > 0 && (
              <section className="mt-6">
                <h2 className="font-heading text-2xl">Order items</h2>
                <div className="mt-3 divide-y divide-[#E5D8C8] border-y border-[#E5D8C8]">
                  {order.items.map((item, index) => (
                    <div
                      key={`${item.product_id || item.product_name}-${item.variant_id || index}`}
                      className="flex items-start justify-between gap-4 py-3 text-sm"
                    >
                      <div>
                        <p className="type-name">{item.product_name}</p>
                        {item.variant_name && (
                          <p className="mt-1 text-xs text-[#6B5A4E]">
                            {item.variant_name}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-[#6B5A4E]">
                          Qty {item.quantity} · {formatPrice(item.unit_price)} each
                        </p>
                      </div>
                      <p className="shrink-0 font-semibold">
                        {formatPrice(item.line_total)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="mt-6 border-t border-[#E5D8C8] pt-4">
              <h2 className="font-heading text-2xl">Payment summary</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6B5A4E]">Subtotal</dt>
                  <dd>{formatPrice(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6B5A4E]">Discount</dt>
                  <dd>-{formatPrice(order.discount)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6B5A4E]">Shipping</dt>
                  <dd>{formatPrice(order.shipping_amount)}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-[#E5D8C8] pt-3 font-bold">
                  <dt>Order total</dt>
                  <dd>{formatPrice(order.total_amount)}</dd>
                </div>
              </dl>
            </section>

            {orderAddress && (
              <section className="mt-6 rounded-control border border-[#E5D8C8] bg-[#FCF8F2] p-4">
                <h2 className="font-heading text-xl">Delivery address</h2>
                <p className="mt-2 text-sm font-semibold">
                  {orderAddress.recipient_name || order.guest_name}
                </p>
                <p className="text-xs text-[#6B5A4E]">
                  {orderAddress.mobile || order.guest_mobile}
                  <br />
                  {orderAddress.address_line_1}
                  {orderAddress.address_line_2
                    ? `, ${orderAddress.address_line_2}`
                    : ""}
                  <br />
                  {orderAddress.city}, {orderAddress.state}{" "}
                  {orderAddress.postal_code}
                </p>
              </section>
            )}

            <OrderTimeline
              orderId={order.id || orderId}
              timeline={order.timeline}
              trackingEvents={order.tracking_events}
              shipment={order.shipment}
              currentStatus={order.shipping_status}
              paymentStatus={order.payment_status}
              carrier={order.shipping_carrier}
              serviceName={order.shipping_service_name}
            />

            <div className="mt-6 flex justify-center">
              <DownloadInvoiceButton
                orderId={order.id || orderId}
                orderNumber={order.order_number}
                paymentStatus={order.payment_status}
                shippingStatus={order.shipping_status}
                accountType={isGuestOrder ? "guest" : "customer"}
                guestToken={guestToken}
                className="w-full sm:w-auto"
              />
            </div>

            <Link
              href={`/track-order/${order.id || orderId}`}
              className="mt-7 flex min-h-12 items-center justify-center gap-2 rounded-action bg-[#C99524] text-xs font-bold text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21130D]"
            >
              TRACK ORDER <FiArrowRight />
            </Link>

            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <Link
                href={isGuestOrder ? "/" : "/account"}
                className="flex min-h-12 flex-1 items-center justify-center rounded-action bg-[#21130D] text-xs font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
              >
                {isGuestOrder ? "HOME" : "VIEW ACCOUNT"}
              </Link>
              <Link
                href="/products"
                className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-action border border-[#21130D] text-xs font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
              >
                CONTINUE SHOPPING <FiArrowRight />
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
