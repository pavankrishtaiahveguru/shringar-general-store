"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { FiEye } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import AdminModal from "@/components/admin/common/AdminModal";
import AdminTable, { AdminSearch, StatusBadge } from "@/components/admin/common/AdminTable";
import { Select } from "@/components/admin/common/AdminFormControls";
import { apiRequest, downloadDelhiveryLabel, downloadDtdcLabel } from "@/lib/apiClient";
import OrderTimeline from "@/components/orders/OrderTimeline";
import DownloadInvoiceButton from "@/components/orders/DownloadInvoiceButton";

function formatCurrency(value) {
  if (value === null || value === undefined || value === "") return "Not recorded";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `₹${amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`
    : "Not recorded";
}

function formatDateTime(value) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not recorded"
    : new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function safeHttpUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

function mapAdminOrder(order) {
  const orderItems = Array.isArray(order.items) ? order.items : [];
  return {
    id: order.id,
    orderNumber: order.order_number,
    customer: order.customer_name || "Customer",
    customerEmail: order.customer_email || "",
    customerMobile: order.customer_mobile || order.shipping_address?.mobile || "",
    guestOrder: Boolean(order.is_guest_order),
    createdAt: order.created_at,
    date: formatDateTime(order.created_at),
    itemCount: orderItems.length,
    items: orderItems,
    total: order.total_amount,
    subtotal: order.subtotal,
    discount: order.discount,
    shipping: order.shipping_amount,
    shippingService: order.shipping_service || "STANDARD",
    shippingCarrier: order.shipping_carrier || null,
    shippingServiceName: order.shipping_service_name || null,
    deliveryMethod: order.delivery_method || null,
    packageWeightGrams: order.package_weight_grams ?? null,
    tax: order.tax_amount,
    coupon: order.coupon_id ? "Applied (code not recorded)" : "—",
    couponId: order.coupon_id,
    paymentStatus: order.payment_status,
    reconciliationStatus: order.reconciliation_status,
    payments: Array.isArray(order.payments) ? order.payments : [],
    status: order.shipping_status,
    shippingStatus: order.shipping_status,
    shippingAddress: order.shipping_address || null,
    timeline: order.timeline || [],
    trackingEvents: order.tracking_events || [],
    shipment: order.shipment || null,
  };
}

export default function OrdersPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      apiRequest("admin/orders")
        .then((response) => {
          const orders = response.data?.orders || [];
          setItems(orders.map(mapAdminOrder));
        })
        .catch((loadError) => {
          setItems([]);
          setError(loadError.message || "Unable to load orders.");
        })
        .finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(null);
  const [refundIds, setRefundIds] = useState({});
  const [refundingPaymentId, setRefundingPaymentId] = useState("");
  const [selectedLoading, setSelectedLoading] = useState(false);
  const [selectedError, setSelectedError] = useState("");
  const [shippingAction, setShippingAction] = useState("");
  const [processingReason, setProcessingReason] = useState("");
  const [processingBusy, setProcessingBusy] = useState(false);
  const [processingError, setProcessingError] = useState("");
  const processingInFlight = useRef(false);
  const failedAttemptKey = useRef(null);
  const [serviceability, setServiceability] = useState(null);
  const [pickupDate, setPickupDate] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [manualDeliveryReason, setManualDeliveryReason] = useState("");
  const [resolutionAwb, setResolutionAwb] = useState("");
  const [resolutionConfirmedNotCreated, setResolutionConfirmedNotCreated] = useState(false);
  const [dtdcLength, setDtdcLength] = useState("");
  const [dtdcWidth, setDtdcWidth] = useState("");
  const [dtdcHeight, setDtdcHeight] = useState("");
  const [dtdcCancelReason, setDtdcCancelReason] = useState("");
  const [dtdcReconcileReason, setDtdcReconcileReason] = useState("");
  const [dtdcReconcileAwb, setDtdcReconcileAwb] = useState("");
  const [dtdcReconcileReference, setDtdcReconcileReference] = useState("");
  const [resolutionReason, setResolutionReason] = useState("");
  const filtered = useMemo(() => items.filter((item) => (`${item.orderNumber} ${item.customer}`.toLowerCase().includes(search.toLowerCase())) && (!status || item.status === status)), [items, search, status]);

  const loadOrderDetails = async (orderId, showLoading = false) => {
    if (showLoading) setSelectedLoading(true);
    setSelectedError("");
    try {
      const response = await apiRequest(`admin/orders/${orderId}`);
      const order = response.data?.order;
      if (!order) throw new Error("Order details were not returned by the server.");
      setSelected((current) => current?.id === orderId
        ? { ...current, ...mapAdminOrder(order) }
        : current);
      setItems((current) => current.map((item) =>
        item.id === order.id
          ? { ...item, ...mapAdminOrder(order) }
          : item,
      ));
    } catch (loadError) {
      setSelectedError(loadError.message || "Unable to load order details.");
    } finally {
      if (showLoading) setSelectedLoading(false);
    }
  };

  const openOrder = (item) => {
    setSelected(item);
    setSelectedError("");
    setServiceability(null);
    setProcessingReason("");
    setProcessingError("");
    setResolutionAwb("");
    setResolutionConfirmedNotCreated(false);
    setResolutionReason("");
    loadOrderDetails(item.id, true);
  };

  const updateStatus = async (value) => {
    // One request at a time: repeated clicks are ignored until it settles.
    if (processingInFlight.current) return;
    processingInFlight.current = true;
    setProcessingBusy(true);
    setProcessingError("");
    try {
      const response = await apiRequest(`admin/orders/${selected.id}/status`, {
        method: "PATCH",
        body: { shipping_status: value, reason: processingReason.trim() },
      });
      const order = response.data?.order;
      if (!order || order.shipping_status !== value) {
        throw new Error("The server did not confirm the status change. Reload the order to check.");
      }
      const mapped = mapAdminOrder(order);
      setSelected((current) => (current?.id === order.id ? { ...current, ...mapped } : current));
      setItems((current) => current.map((item) => (item.id === order.id ? { ...item, ...mapped } : item)));
      setProcessingReason("");
      window.dispatchEvent(new Event("sgs-orders-updated"));
      toast.success("Order marked as processing.");
    } catch (error) {
      const message = error.message || "Unable to update order status";
      setProcessingError(message);
      toast.error(message);
    } finally {
      processingInFlight.current = false;
      setProcessingBusy(false);
    }
  };

  const checkServiceability = async () => {
    setShippingAction("serviceability");
    setServiceability(null);
    try {
      if (!["DELHIVERY", "DTDC"].includes(carrierKind)) {
        throw new Error("Serviceability checks are not available for this delivery partner.");
      }
      const isDtdc = carrierKind === "DTDC";
      const response = await apiRequest(
        isDtdc
          ? `admin/orders/${selected.id}/dtdc/serviceability`
          : `admin/orders/${selected.id}/shipping/serviceability`,
        { method: "POST", body: {} },
      );
      const result = response.data?.serviceability || null;
      setServiceability(result);
      const partner = isDtdc ? "DTDC" : "Delhivery";
      if (!result?.serviceable) {
        toast.error(result?.reason || `${partner} prepaid service is unavailable for this pincode.`);
      } else if (!isDtdc && result.ready_to_book === false) {
        toast.error(result.blockers?.[0] || "Delhivery cannot book this order yet.");
      } else {
        toast.success(`${partner} prepaid service is available.`);
      }
    } catch (error) {
      toast.error(error.message || "Unable to check serviceability.");
    } finally {
      setShippingAction("");
    }
  };

  const runShippingAction = async (action, path, options = {}) => {
    setShippingAction(action);
    setSelectedError("");
    try {
      await apiRequest(path, options);
      await loadOrderDetails(selected.id);
      toast.success(
        action === "manifest"
          ? "Delhivery shipment created."
          : action === "resolve"
            ? "Shipment outcome reconciled."
            : "Pickup request submitted.",
      );
    } catch (error) {
      toast.error(error.message || "Unable to complete the shipping action.");
      if (["manifest", "tracking", "resolve", "pickup"].includes(action)) {
        await loadOrderDetails(selected.id);
      }
    } finally {
      setShippingAction("");
    }
  };

  const requestPickup = () => runShippingAction(
    "pickup",
    "admin/orders/pickup-requests",
    {
      method: "POST",
      body: { pickup_date: pickupDate, pickup_time: pickupTime },
    },
  );
  const resolveShipment = () => runShippingAction(
    "resolve",
    `admin/orders/${selected.id}/shipping/resolve-unknown`,
    {
      method: "PATCH",
      body: {
        awb: resolutionConfirmedNotCreated ? "" : resolutionAwb.trim(),
        confirmed_not_created: resolutionConfirmedNotCreated,
        reason: resolutionReason,
      },
    },
  );

  const carrierKind = !selected
    ? null
    : selected.shippingCarrier === "RAPIDO" ||
        selected.deliveryMethod === "LOCAL_MANUAL"
      ? "RAPIDO"
      : selected.shippingCarrier === "DTDC" ||
          String(selected.shippingService || "").startsWith("DTDC")
        ? "DTDC"
        : "DELHIVERY";
  const carrierLabel = {
    RAPIDO: "Rapido Local",
    DTDC: "DTDC",
    DELHIVERY: "Delhivery",
  }[carrierKind] || "";
  const canResolveShipment =
    carrierKind === "DELHIVERY" && Boolean(selected?.shipment?.resolution_ready);
  const manualDeliverySteps = [
    ["SHIPPED", "MARK HANDED OVER"],
    ["OUT_FOR_DELIVERY", "MARK OUT FOR DELIVERY"],
    ["DELIVERED", "MARK DELIVERED"],
  ];
  const manualStatusOrder = ["PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"];
  const manualStatusIndex = manualStatusOrder.indexOf(selected?.status);
  // Only the next step is offered: the backend enforces the same sequence.
  const manualDeliveryOptions = manualDeliverySteps.filter(
    ([value]) => manualStatusOrder.indexOf(value) === manualStatusIndex + 1,
  );
  const updateManualDelivery = async (value) => {
    setShippingAction("manual-delivery");
    try {
      await apiRequest(`admin/orders/${selected.id}/status`, {
        method: "PATCH",
        body: { shipping_status: value, reason: manualDeliveryReason },
      });
      // The backend confirmed the change: report success even if the
      // follow-up refresh fails, so a saved update is never shown as an error.
      setManualDeliveryReason("");
      toast.success("Delivery status updated");
      window.dispatchEvent(new Event("sgs-orders-updated"));
      await loadOrderDetails(selected.id).catch(() => {
        toast.error("Saved, but the order could not be refreshed. Reopen the order.");
      });
    } catch (error) {
      toast.error(error.message || "Unable to update delivery status");
    } finally {
      setShippingAction("");
    }
  };
  const recordDeliveryFailed = async () => {
    if (shippingAction) return;
    // One key per attempt, reused if the request is retried after an error.
    failedAttemptKey.current ||= crypto.randomUUID();
    setShippingAction("manual-delivery");
    try {
      await apiRequest(`admin/orders/${selected.id}/status`, {
        method: "PATCH",
        body: {
          delivery_event: "DELIVERY_FAILED",
          reason: manualDeliveryReason,
          attempt_key: failedAttemptKey.current,
        },
      });
      // The attempt is saved: the next failure is a new attempt.
      failedAttemptKey.current = null;
      // The backend confirmed the change: report success even if the
      // follow-up refresh fails, so a saved update is never shown as an error.
      setManualDeliveryReason("");
      toast.success("Failed delivery recorded");
      window.dispatchEvent(new Event("sgs-orders-updated"));
      await loadOrderDetails(selected.id).catch(() => {
        toast.error("Saved, but the order could not be refreshed. Reopen the order.");
      });
    } catch (error) {
      toast.error(error.message || "Unable to record the failed delivery");
    } finally {
      setShippingAction("");
    }
  };
  const paymentAttempts = Array.isArray(selected?.payments) ? selected.payments : [];
  const reversedPayments = [...paymentAttempts].reverse();
  const capturedPayment = reversedPayments.find((payment) => payment.status === "CAPTURED");
  const paymentForDetails = capturedPayment || reversedPayments[0] || null;
  const capturedAmount = capturedPayment?.gateway_amount_paise == null
    ? "Not recorded"
    : formatCurrency(Number(capturedPayment.gateway_amount_paise) / 100);
  const trackingUrl = safeHttpUrl(selected?.shipment?.tracking_url);
  const itemCount = Array.isArray(selected?.items) ? selected.items.length : 0;
  const unitCount = Array.isArray(selected?.items)
    ? selected.items.reduce((total, item) => total + Number(item.quantity || 0), 0)
    : 0;
  const recordRefund = async (payment) => {
    const refundId = refundIds[payment.id]?.trim();
    if (!refundId) {
      toast.error("Enter the Razorpay refund ID after completing the refund in Razorpay.");
      return;
    }
    setRefundingPaymentId(payment.id);
    try {
      await apiRequest(
        `admin/orders/${selected.id}/payments/${payment.id}/refund`,
        { method: "POST", body: { refund_id: refundId } },
      );
      const response = await apiRequest(`admin/orders/${selected.id}`);
      const order = response.data?.order;
      if (order) {
        setSelected((current) => ({
          ...current,
          ...mapAdminOrder(order),
        }));
        setItems((current) => current.map((item) =>
          item.id === order.id
            ? { ...item, ...mapAdminOrder(order) }
            : item,
        ));
      }
      setRefundIds((current) => ({ ...current, [payment.id]: "" }));
      toast.success("Refund recorded. Verify the refund in Razorpay before closing the order.");
    } catch (refundError) {
      toast.error(refundError.message || "Unable to record the refund.");
    } finally {
      setRefundingPaymentId("");
    }
  };
  return (
    <div className="space-y-5">
      <AdminBreadcrumbs title="Orders" />
      <div>
        <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">
          COMMERCE
        </p>
        <h1 className="mt-1 font-heading text-3xl sm:text-4xl">Orders</h1>
        <p className="mt-2 text-sm text-[#6B5A4E]">
          Review real customer orders and fulfillment details.
        </p>
      </div>
      {loading && (
        <p className="mt-6 border border-[#E5D8C8] p-5 text-sm text-[#6B5A4E]">
          Loading orders...
        </p>
      )}
      {error && (
        <p
          className="mt-6 border border-[#E6C7C2] bg-[#FBF0EE] p-5 text-sm text-[#9A5147]"
          role="alert"
        >
          {error}
        </p>
      )}
      <div className="border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="flex flex-col gap-3 border-b border-[#E5D8C8] p-4 md:flex-row">
          <AdminSearch
            value={search}
            onChange={setSearch}
            placeholder="Search orders..."
          />
          <Select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="md:w-44"
          >
            <option value="">All statuses</option>
            {[
              "PENDING",
              "ORDER_PLACED",
              "CONFIRMED",
              "PROCESSING",
              "SHIPPED",
              "OUT_FOR_DELIVERY",
              "DELIVERED",
              "CANCELLED",
              "RETURNED",
            ].map((item) => (
              <option key={item} value={item}>
                {item.replaceAll("_", " ")}
              </option>
            ))}
          </Select>
        </div>
        <AdminTable
          columns={[
            "Order",
            "Customer",
            "Date",
            "Items",
            "Total",
            "Payment",
            "Order Status",
            "Shipping",
            "Actions",
          ]}
          emptyTitle="No orders found"
          rows={filtered.map((item) => (
            <tr key={item.orderNumber} className="border-b border-[#E5D8C8]">
              <td className="px-4 py-4 font-semibold">{item.orderNumber}</td>
              <td className="px-4 py-4 text-sm">
                <span>{item.customer}</span>
                {item.guestOrder && (
                  <span className="mt-1 block text-[9px] font-bold tracking-[0.12em] text-[#8B681B]">
                    GUEST
                  </span>
                )}
              </td>
              <td className="px-4 py-4 text-xs">{item.date}</td>
              <td className="px-4 py-4 text-sm">{item.itemCount}</td>
              <td className="px-4 py-4 text-sm font-bold">
                {formatCurrency(item.total)}
              </td>
              <td className="px-4 py-4">
                <StatusBadge status={item.paymentStatus} />
              </td>
              <td className="px-4 py-4">
                <StatusBadge status={item.status} />
              </td>
              <td className="px-4 py-4 text-xs">{item.shippingStatus}</td>
              <td className="px-4 py-4">
                <button
                  type="button"
                  onClick={() => openOrder(item)}
                  className="flex h-9 items-center gap-2 border border-[#E5D8C8] px-3 text-xs hover:border-[#C99524]"
                >
                  <FiEye aria-hidden="true" /> VIEW
                </button>
              </td>
            </tr>
          ))}
        />
      </div>

      <AdminModal
        open={Boolean(selected)}
        title={`Order ${selected?.orderNumber || ""}`}
        description={
          selected
            ? `${selected.date} · ${selected.guestOrder ? "Guest order" : "Registered customer order"}`
            : ""
        }
        onClose={() => setSelected(null)}
        size="max-w-6xl"
      >
        {selected && (
          <div className="space-y-5 p-4 sm:p-6">
            {selectedLoading && (
              <p
                className="text-xs text-[#6B5A4E]"
                aria-live="polite"
              >
                Loading saved order details...
              </p>
            )}
            {selectedError && (
              <p
                className="border border-[#E6C7C2] bg-[#FBF0EE] p-3 text-xs text-[#9A5147]"
                role="alert"
              >
                {selectedError}
              </p>
            )}

            <section className="flex flex-col gap-4 border border-[#E5D8C8] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[9px] font-bold tracking-[0.16em] text-[#C99524]">
                  ORDER {selected.orderNumber}
                </p>
                <p className="mt-2 text-sm text-[#6B5A4E]">
                  {formatDateTime(selected.createdAt)}
                </p>
                <p className="mt-1 text-xs text-[#6B5A4E]">
                  {selected.guestOrder ? "Guest order" : "Registered customer order"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={selected.shippingStatus} />
                <StatusBadge status={selected.paymentStatus} />
              </div>
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
              <section className="border border-[#E5D8C8] bg-white p-4">
                <h3 className="font-heading text-lg text-[#21130D]">
                  Customer information
                </h3>
                <p className="mt-3 font-semibold text-[#21130D]">
                  {selected.customer || "Not recorded"}
                </p>
                {selected.customerEmail && (
                  <p className="mt-1 break-all text-sm text-[#6B5A4E]">
                    {selected.customerEmail}
                  </p>
                )}
                <p className="mt-1 text-sm text-[#6B5A4E]">
                  {selected.customerMobile || "Phone not recorded"}
                </p>
                <span className="mt-3 inline-flex border border-[#E5D8C8] bg-[#FCF8F2] px-2 py-1 text-[9px] font-bold tracking-[0.12em] text-[#6B5A4E]">
                  {selected.guestOrder ? "GUEST" : "CUSTOMER"}
                </span>
              </section>

              <section className="border border-[#E5D8C8] bg-white p-4">
                <h3 className="font-heading text-lg text-[#21130D]">
                  Delivery address
                </h3>
                <dl className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-2">
                  {[
                    ["Recipient", selected.shippingAddress?.recipient_name],
                    ["Phone", selected.shippingAddress?.mobile],
                    ["Address line", selected.shippingAddress?.address_line_1],
                    ["Area / locality", selected.shippingAddress?.address_line_2],
                    ["City", selected.shippingAddress?.city],
                    ["State", selected.shippingAddress?.state],
                    ["Pincode", selected.shippingAddress?.postal_code],
                    [
                      "Delivery instructions",
                      selected.shippingAddress?.delivery_instructions ||
                        selected.shippingAddress?.instructions,
                    ],
                  ]
                    .filter(([, value]) => value)
                    .map(([label, value]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-[9px] font-bold tracking-[0.12em] text-[#9A8B7E]">
                          {label.toUpperCase()}
                        </dt>
                        <dd className="mt-1 break-words text-xs text-[#6B5A4E]">
                          {value}
                        </dd>
                      </div>
                    ))}
                </dl>
                {!selected.shippingAddress && (
                  <p className="mt-3 text-xs text-[#6B5A4E]">
                    Delivery address is not recorded.
                  </p>
                )}
              </section>
            </div>

            <section className="border border-[#E5D8C8] bg-white p-4">
              <h3 className="font-heading text-lg text-[#21130D]">Order items</h3>
              {selected.items.length ? (
                <>
                  <div className="mt-3 hidden overflow-x-auto sm:block">
                    <table className="w-full min-w-[790px] border-collapse text-left">
                      <thead>
                        <tr className="border-y border-[#E5D8C8] bg-[#FCF8F2] text-[9px] font-bold tracking-[0.1em] text-[#6B5A4E]">
                          <th className="px-3 py-3">PRODUCT</th>
                          <th className="px-3 py-3">SKU</th>
                          <th className="px-3 py-3">VARIANT</th>
                          <th className="px-3 py-3">UNIT PRICE</th>
                          <th className="px-3 py-3">QTY</th>
                          <th className="px-3 py-3">LINE TOTAL</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.items.map((item, index) => (
                          <tr
                            key={`${item.product_id || item.product_name}-${index}`}
                            className="border-b border-[#F0E7DC] text-xs"
                          >
                            <td className="px-3 py-3">
                              <div className="flex min-w-0 items-center gap-3">
                                {item.product_image ? (
                                  <Image
                                    src={item.product_image}
                                    alt={item.product_name || "Ordered product"}
                                    width={44}
                                    height={44}
                                    unoptimized
                                    className="h-11 w-11 shrink-0 border border-[#E5D8C8] object-cover"
                                  />
                                ) : (
                                  <div
                                    aria-hidden="true"
                                    className="h-11 w-11 shrink-0 bg-[#F5EBDD]"
                                  />
                                )}
                                <span className="min-w-0 break-words font-semibold text-[#21130D]">
                                  {item.product_name || "Product name not recorded"}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-3 text-[#6B5A4E]">
                              {item.sku || "Not recorded"}
                            </td>
                            <td className="px-3 py-3 text-[#6B5A4E]">
                              {item.variant_name || "—"}
                            </td>
                            <td className="px-3 py-3">
                              {formatCurrency(item.unit_price)}
                            </td>
                            <td className="px-3 py-3">{item.quantity}</td>
                            <td className="px-3 py-3 font-semibold">
                              {formatCurrency(item.line_total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-3 divide-y divide-[#E5D8C8] border-y border-[#E5D8C8] sm:hidden">
                    {selected.items.map((item, index) => (
                      <article
                        key={`${item.product_id || item.product_name}-${index}`}
                        className="flex gap-3 py-3"
                      >
                        {item.product_image ? (
                          <Image
                            src={item.product_image}
                            alt={item.product_name || "Ordered product"}
                            width={52}
                            height={52}
                            unoptimized
                            className="h-[52px] w-[52px] shrink-0 border border-[#E5D8C8] object-cover"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="h-[52px] w-[52px] shrink-0 bg-[#F5EBDD]"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-semibold text-[#21130D]">
                            {item.product_name || "Product name not recorded"}
                          </p>
                          <p className="mt-1 break-all text-[10px] text-[#6B5A4E]">
                            SKU: {item.sku || "Not recorded"} · Variant:{" "}
                            {item.variant_name || "—"}
                          </p>
                          <p className="mt-1 text-[10px] text-[#6B5A4E]">
                            {formatCurrency(item.unit_price)} × {item.quantity}
                          </p>
                          <p className="mt-1 text-xs font-bold text-[#21130D]">
                            Line total: {formatCurrency(item.line_total)}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              ) : (
                <p className="mt-3 text-xs text-[#6B5A4E]">
                  No order item details were returned.
                </p>
              )}
            </section>

            <section className="border border-[#E5D8C8] bg-white p-4">
              <h3 className="font-heading text-lg text-[#21130D]">
                Price breakdown
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  ["Subtotal", selected.subtotal],
                  ["Discount", selected.discount],
                  ["Coupon", selected.coupon],
                  ["Shipping", selected.shipping],
                  ["Tax", selected.tax],
                  ["Grand total", selected.total],
                ].map(([label, value]) => (
                  <div key={label} className="border-b border-[#E5D8C8] pb-2">
                    <dt className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                      {label.toUpperCase()}
                    </dt>
                    <dd className="mt-1 break-words text-sm font-semibold text-[#21130D]">
                      {label === "Coupon"
                        ? value || "—"
                        : formatCurrency(value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
              <section className="border border-[#E5D8C8] bg-white p-4">
                <h3 className="font-heading text-lg text-[#21130D]">
                  Payment details
                </h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  {[
                    ["Payment method", paymentForDetails?.method || "Not recorded"],
                    ["Payment status", selected.paymentStatus || "Not recorded"],
                    ["Razorpay order ID", paymentForDetails?.razorpay_order_id || "Not recorded"],
                    ["Razorpay payment ID", paymentForDetails?.razorpay_payment_id || "Not recorded"],
                    ["Captured amount", capturedAmount],
                    ["Refund status", paymentForDetails?.refund_status || "Not recorded"],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                        {label.toUpperCase()}
                      </dt>
                      <dd className="mt-1 break-all text-xs text-[#6B5A4E]">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="border border-[#E5D8C8] bg-white p-4">
                <h3 className="font-heading text-lg text-[#21130D]">
                  Order processing
                </h3>
                <p className="mt-2 text-xs text-[#6B5A4E]">
                  Current status: <strong>{selected.status}</strong>
                </p>
                <p className="mt-2 text-xs text-[#6B5A4E]">
                  Delivery partner: <strong>{carrierLabel}</strong>
                  {carrierKind === "RAPIDO" && " (manual local delivery)"}
                </p>
                <p className="mt-2 text-xs text-[#6B5A4E]">
                  Selected shipping service:{" "}
                  <strong>
                    {selected.shippingServiceName ||
                      selected.shippingService.replaceAll("_", " ")}
                  </strong>
                </p>
                <p className="mt-2 text-xs text-[#6B5A4E]">
                  Shipping charge: <strong>{formatCurrency(selected.shipping)}</strong>
                </p>
                {selected.status === "CONFIRMED" &&
                  selected.paymentStatus === "PAID" &&
                  !selected.shipment && (
                    <div className="mt-4 border-t border-[#F1ECE5] pt-4">
                      <label htmlFor="processing-reason" className="block text-xs font-semibold text-[#21130D]">
                        Processing reason
                      </label>
                      <textarea
                        id="processing-reason"
                        value={processingReason}
                        onChange={(event) => setProcessingReason(event.target.value)}
                        maxLength={500}
                        rows={3}
                        disabled={processingBusy}
                        placeholder="e.g. Stock verified, packing started"
                        className="mt-2 w-full resize-y border border-[#E5D8C8] bg-white px-3 py-2 text-sm text-[#21130D] outline-none focus:border-[#C99524] disabled:opacity-60"
                      />
                      <p className="mt-1 flex justify-between text-[10px] text-[#9A8B7E]">
                        <span>At least 5 characters. Saved to the order history; no courier is booked.</span>
                        <span>{processingReason.length}/500</span>
                      </p>
                      {processingError && (
                        <p role="alert" className="mt-2 text-xs text-red-700">{processingError}</p>
                      )}
                      <button
                        type="button"
                        disabled={processingReason.trim().length < 5 || processingBusy}
                        aria-busy={processingBusy}
                        onClick={() => updateStatus("PROCESSING")}
                        className="mt-3 inline-flex min-h-10 items-center justify-center border border-[#21130D] bg-[#21130D] px-4 text-[11px] font-bold tracking-[0.12em] text-[#FCF8F2] hover:bg-[#C99524] hover:text-[#21130D] disabled:opacity-50"
                      >
                        {processingBusy ? "UPDATING…" : "MARK AS PROCESSING"}
                      </button>
                    </div>
                  )}
                {selected.status === "PROCESSING" && (() => {
                  const entry = [...(selected.timeline || [])].reverse().find(
                    (item) => item.status === "PROCESSING" && item.source === "ADMIN",
                  );
                  return entry ? (
                    <div className="mt-4 border-t border-[#F1ECE5] pt-4 text-xs text-[#6B5A4E]" data-testid="processing-audit">
                      <p className="font-semibold text-[#21130D]">Processing started</p>
                      {entry.reason && <p className="mt-1">Reason: {entry.reason}</p>}
                      <p className="mt-1">
                        Recorded by admin on {formatDateTime(entry.event_timestamp || entry.created_at)}
                      </p>
                    </div>
                  ) : null;
                })()}
                {selected.status === "CONFIRMED" &&
                  selected.paymentStatus === "PAID" &&
                  selected.shipment && (
                    <p className="mt-3 text-xs text-[#6B5A4E]">
                      Processing status is locked after shipment creation.
                    </p>
                  )}
                <p className="mt-3 text-[10px] leading-4 text-[#9A8B7E]">
                  {carrierKind === "RAPIDO"
                    ? "Rapido Local is delivered manually. Update its delivery progress in the Rapido Local delivery section; no carrier tracking exists."
                    : `Carrier-controlled statuses are updated from ${carrierLabel} tracking events.`}
                </p>
              </section>
            </div>

            {carrierKind === "RAPIDO" ? (
              <section className="border border-[#E5D8C8] bg-white p-4">
                <h3 className="font-heading text-lg text-[#21130D]">
                  Rapido Local delivery
                </h3>
                <p className="mt-2 text-xs leading-5 text-[#6B5A4E]">
                  Booked and handled manually. No Delhivery or DTDC booking, AWB, label or carrier tracking applies to this order.
                </p>
                {selected.paymentStatus === "PAID" && manualDeliveryOptions.length > 0 &&
                  manualStatusIndex >= 0 ? (
                    <>
                      <label className="mt-3 block text-xs font-semibold text-[#21130D]">
                        Delivery update reason (optional)
                        <input
                          value={manualDeliveryReason}
                          onChange={(event) => setManualDeliveryReason(event.target.value)}
                          maxLength={500}
                          placeholder="e.g. Handed to Rapido rider"
                          className="mt-2 min-h-10 w-full border border-[#E5D8C8] bg-white px-3"
                        />
                      </label>
                      <p className="mt-1 text-[10px] text-[#9A8B7E]">
                        If you add one, use at least 5 characters.
                        {selected.status === "OUT_FOR_DELIVERY" && " A reason is required to mark delivery failed."}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {manualDeliveryOptions.map(([value, label]) => (
                          <button
                            key={value}
                            type="button"
                            disabled={
                              (manualDeliveryReason.trim().length > 0 && manualDeliveryReason.trim().length < 5) ||
                              Boolean(shippingAction)
                            }
                            onClick={() => updateManualDelivery(value)}
                            className="min-h-10 border border-[#C99524] px-3 text-[10px] font-bold disabled:opacity-50"
                          >
                            {shippingAction === "manual-delivery" ? "UPDATING..." : label}
                          </button>
                        ))}
                        {selected.status === "OUT_FOR_DELIVERY" && (
                          <button
                            type="button"
                            disabled={
                              manualDeliveryReason.trim().length < 5 ||
                              Boolean(shippingAction)
                            }
                            onClick={recordDeliveryFailed}
                            className="min-h-10 border border-[#C98A80] px-3 text-[10px] font-bold text-[#9A5147] disabled:opacity-50"
                          >
                            {shippingAction === "manual-delivery" ? "UPDATING..." : "MARK DELIVERY FAILED"}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 text-xs text-[#6B5A4E]">
                      {selected.status === "DELIVERED"
                        ? "This order has been delivered."
                        : selected.paymentStatus === "PAID" && selected.status === "CONFIRMED"
                          ? "Mark the order as processing first to start local delivery."
                          : "Delivery progress can be updated once the order is paid and processing."}
                    </p>
                  )}
              </section>
            ) : (
            <section className="border border-[#E5D8C8] bg-white p-4">
              <h3 className="font-heading text-lg text-[#21130D]">
                {carrierLabel} shipping
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                    SERVICEABILITY
                  </p>
                  <p className="mt-1 text-xs text-[#6B5A4E]">
                    {serviceability
                      ? serviceability.serviceable
                        ? "Prepaid service available"
                        : serviceability.reason || "Not serviceable"
                      : "Not checked"}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                    DELIVERY PINCODE
                  </p>
                  <p className="mt-1 text-xs text-[#6B5A4E]">
                    {serviceability?.pincode ||
                      selected.shippingAddress?.postal_code ||
                      "Not recorded"}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                    ORDER PACKAGE
                  </p>
                  <p className="mt-1 text-xs text-[#6B5A4E]">
                    {itemCount} line items · {unitCount} units
                    {selected.packageWeightGrams
                      ? ` · ${Number(selected.packageWeightGrams).toFixed(3)} g`
                      : " · Weight not recorded"}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                    REGISTERED PICKUP LOCATION
                  </p>
                  <p className="mt-1 break-words text-xs text-[#6B5A4E]">
                    {selected.shipment?.pickup_location ||
                      serviceability?.pickup_location ||
                      "Check serviceability to load the configured location"}
                  </p>
                </div>
              </div>

              {carrierKind === "DELHIVERY" && serviceability?.serviceable && (
                <div
                  role="status"
                  className="mt-3 border border-[#E5D8C8] bg-[#FFFCF5] p-3 text-xs text-[#6B5A4E]"
                >
                  <p>
                    Shipping charge (Surface, {Number(serviceability.package_weight_grams || 0)} g):{" "}
                    <strong className="text-[#21130D]">
                      {serviceability.rate?.available
                        ? `₹${serviceability.rate.amount} (approximate, from Delhivery)`
                        : "unavailable"}
                    </strong>
                  </p>
                  {serviceability.ready_to_book === true && (
                    <p className="mt-1 font-semibold text-[#2F6B3B]">
                      All checks passed. You can create the shipment.
                    </p>
                  )}
                  {serviceability.ready_to_book === false && serviceability.blockers?.length > 0 && (
                    <ul className="mt-1 list-disc pl-4 text-[#7F3E35]">
                      {serviceability.blockers.map((blocker) => (
                        <li key={blocker}>{blocker}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {carrierKind === "DELHIVERY" && selected.shipment?.creation_status && (
                <p className="mt-3 text-xs text-[#6B5A4E]" role="status">
                  {{
                    CREATED: "Delhivery confirmed this shipment. The AWB below is the one Delhivery returned.",
                    IN_PROGRESS: "A booking request is in progress. Wait for it to finish; do not click Create again.",
                    UNKNOWN: "Delhivery did not confirm the booking. Do not create it again: check the Delhivery panel and reconcile below.",
                    FAILED: "Delhivery refused the booking, so no shipment exists. Fix the cause shown below, check serviceability, then create it again.",
                  }[selected.shipment.creation_status] || ""}
                </p>
              )}
              {selected.shipment ? (
                <div className="mt-4 grid gap-3 border-t border-[#E5D8C8] pt-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    ["Manifest state", selected.shipment.creation_status],
                    ["Carrier service", selected.shipment.service_name || selected.shipment.carrier_service || selected.shipment.provider],
                    ["AWB number", selected.shipment.awb || "Not recorded"],
                    ["Shipment reference", selected.shipment.shipment_reference || "Not recorded"],
                    ["Pickup status", selected.shipment.pickup_status || "Not recorded"],
                    ["Pickup request", selected.shipment.pickup_request_status || "Not requested"],
                    ["Current tracking status", selected.shipment.latest_status || "No carrier update"],
                    [
                      "Latest carrier update",
                      selected.shipment.latest_event_timestamp
                        ? formatDateTime(selected.shipment.latest_event_timestamp)
                        : "Not recorded",
                    ],
                    [
                      "Pickup batch packages",
                      selected.shipment.expected_package_count ?? "Not recorded",
                    ],
                    [
                      "Pickup location",
                      selected.shipment.pickup_location || "Not recorded",
                    ],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                        {label.toUpperCase()}
                      </p>
                      <p className="mt-1 break-words text-xs text-[#6B5A4E]">
                        {value}
                      </p>
                    </div>
                  ))}
                  {selected.shipment.shipment_created_at && (
                    <div>
                      <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                        SHIPMENT CREATED
                      </p>
                      <p className="mt-1 text-xs text-[#6B5A4E]">
                        {formatDateTime(selected.shipment.shipment_created_at)}
                      </p>
                    </div>
                  )}
                  {selected.shipment.pickup_date && (
                    <div>
                      <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                        PICKUP REQUESTED
                      </p>
                      <p className="mt-1 text-xs text-[#6B5A4E]">
                        {selected.shipment.pickup_date}{" "}
                        {selected.shipment.pickup_time || ""}
                      </p>
                    </div>
                  )}
                  {selected.shipment.provider_reference && (
                    <div className="min-w-0">
                      <p className="text-[9px] font-bold tracking-[0.1em] text-[#9A8B7E]">
                        PICKUP PROVIDER REFERENCE
                      </p>
                      <p className="mt-1 break-all text-xs text-[#6B5A4E]">
                        {selected.shipment.provider_reference}
                      </p>
                    </div>
                  )}
                  {trackingUrl && (
                    <div className="sm:col-span-2 lg:col-span-3">
                      <a
                        href={trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#8B681B] underline"
                      >
                        Open carrier tracking
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-4 border-t border-[#E5D8C8] pt-4 text-xs text-[#6B5A4E]">
                  No shipment record exists. Shipment creation is shown only after a successful serviceability check and remains protected by backend reconciliation.
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={Boolean(shippingAction)}
                  onClick={checkServiceability}
                  className="min-h-10 border border-[#D9C9B8] px-3 text-[10px] font-bold disabled:opacity-50"
                >
                  {shippingAction === "serviceability"
                    ? "CHECKING..."
                    : "CHECK SERVICEABILITY"}
                </button>
                {selected.paymentStatus === "PAID" &&
                  ["CONFIRMED", "PROCESSING"].includes(selected.status) &&
                  carrierKind === "DELHIVERY" &&
                  (!selected.shipment ||
                    selected.shipment.creation_status === "FAILED") &&
                  serviceability?.serviceable &&
                  serviceability?.ready_to_book === true && (
                    <button
                      type="button"
                      disabled={Boolean(shippingAction)}
                      onClick={() =>
                        runShippingAction(
                          "manifest",
                          `admin/orders/${selected.id}/shipping/shipments`,
                          { method: "POST", body: {} },
                        )
                      }
                      className="min-h-10 border border-[#C99524] px-3 text-[10px] font-bold disabled:opacity-50"
                    >
                      {shippingAction === "manifest"
                        ? "CREATING SHIPMENT..."
                        : "CREATE SHIPMENT"}
                    </button>
                  )}
                {selected.shipment?.creation_status === "CREATED" &&
                  selected.shipment?.awb &&
                  carrierKind === "DELHIVERY" && (
                    <button
                      type="button"
                      disabled={Boolean(shippingAction)}
                      onClick={async () => {
                        setShippingAction("label");
                        try {
                          await downloadDelhiveryLabel({
                            orderId: selected.id,
                            orderNumber: selected.orderNumber,
                          });
                          toast.success("Delhivery shipping label downloaded.");
                        } catch (downloadError) {
                          toast.error(
                            downloadError.message ||
                              "The label could not be downloaded. Please try again.",
                          );
                        } finally {
                          setShippingAction("");
                        }
                      }}
                      className="min-h-10 border border-[#D9C9B8] px-3 text-[10px] font-bold disabled:opacity-50"
                    >
                      {shippingAction === "label"
                        ? "DOWNLOADING LABEL..."
                        : "DOWNLOAD SHIPPING LABEL"}
                    </button>
                  )}
                {carrierKind === "DTDC" && (
                  <section className="w-full border-t border-[#E5D8C8] pt-4">
                    <p className="text-xs font-semibold text-[#21130D]">DTDC shipment actions</p>
                    <p className="mt-1 text-[10px] leading-4 text-[#6B5A4E]">
                      Package dimensions must be confirmed by an authorized admin before booking.
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      {[
                        ["Length (cm)", dtdcLength, setDtdcLength],
                        ["Width (cm)", dtdcWidth, setDtdcWidth],
                        ["Height (cm)", dtdcHeight, setDtdcHeight],
                      ].map(([label, value, setValue]) => (
                        <label key={label} className="text-[10px] font-bold text-[#6B5A4E]">
                          {label}
                          <input
                            type="number"
                            min="0.1"
                            step="0.1"
                            value={value}
                            onChange={(event) => setValue(event.target.value)}
                            className="mt-1 min-h-10 w-full border border-[#E5D8C8] px-3 text-xs"
                          />
                        </label>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {selected.paymentStatus === "PAID" &&
                        ["CONFIRMED", "PROCESSING"].includes(selected.status) &&
                        (!selected.shipment ||
                          selected.shipment.creation_status === "FAILED") && (
                          <button
                            type="button"
                            disabled={
                              Boolean(shippingAction) ||
                              !dtdcLength ||
                              !dtdcWidth ||
                              !dtdcHeight
                            }
                            onClick={() =>
                              runShippingAction(
                                "dtdc-manifest",
                                `admin/orders/${selected.id}/dtdc/shipments`,
                                {
                                  method: "POST",
                                  body: {
                                    length: dtdcLength,
                                    width: dtdcWidth,
                                    height: dtdcHeight,
                                  },
                                },
                              )
                            }
                            className="min-h-10 border border-[#C99524] px-3 text-[10px] font-bold disabled:opacity-50"
                          >
                            CREATE DTDC SHIPMENT
                          </button>
                        )}
                      {selected.shipment?.creation_status === "UNKNOWN" && (
                        <div className="mt-3 border-t border-[#E5D8C8] pt-3">
                          <p className="text-xs font-semibold text-[#7F3E35]">Unknown DTDC booking outcome</p>
                          <input
                            type="text"
                            aria-label="DTDC reconciliation reason"
                            value={dtdcReconcileReason}
                            onChange={(event) => setDtdcReconcileReason(event.target.value)}
                            placeholder="Reconciliation reason"
                            className="mt-2 min-h-10 w-full border border-[#E5D8C8] px-3 text-xs"
                          />
                          <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              aria-label="Confirmed DTDC AWB"
                              value={dtdcReconcileAwb}
                              onChange={(event) => setDtdcReconcileAwb(event.target.value)}
                              placeholder="Confirmed AWB"
                              className="min-h-10 border border-[#E5D8C8] px-3 text-xs"
                            />
                            <input
                              type="text"
                              aria-label="Confirmed DTDC reference"
                              value={dtdcReconcileReference}
                              onChange={(event) => setDtdcReconcileReference(event.target.value)}
                              placeholder="Confirmed reference"
                              className="min-h-10 border border-[#E5D8C8] px-3 text-xs"
                            />
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={Boolean(shippingAction) || dtdcReconcileReason.trim().length < 5}
                              onClick={() =>
                                runShippingAction(
                                  "dtdc-reconcile",
                                  `admin/orders/${selected.id}/dtdc/reconcile-unknown`,
                                  {
                                    method: "PATCH",
                                    body: {
                                      reason: dtdcReconcileReason,
                                      awb: dtdcReconcileAwb,
                                      reference_number: dtdcReconcileReference,
                                    },
                                  },
                                )
                              }
                              className="min-h-10 border border-[#C99524] px-3 text-[10px] font-bold disabled:opacity-50"
                            >
                              CHECK / CONFIRM DTDC BOOKING
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(shippingAction) || dtdcReconcileReason.trim().length < 5}
                              onClick={() => {
                                if (!window.confirm("Confirm DTDC verified that no shipment was created?")) return;
                                runShippingAction(
                                  "dtdc-reconcile",
                                  `admin/orders/${selected.id}/dtdc/reconcile-unknown`,
                                  {
                                    method: "PATCH",
                                    body: { reason: dtdcReconcileReason, confirmed_not_created: true },
                                  },
                                );
                              }}
                              className="min-h-10 border border-[#9A5147] px-3 text-[10px] font-bold text-[#7F3E35] disabled:opacity-50"
                            >
                              CONFIRM NOT CREATED
                            </button>
                          </div>
                        </div>
                      )}
                      {["REQUESTED", "UNKNOWN", "PARTIAL"].includes(
                        selected.shipment?.cancellation_status,
                      ) && (
                        <div className="mt-3 border-t border-[#E5D8C8] pt-3">
                          <p className="text-xs font-semibold text-[#7F3E35]">Unresolved DTDC cancellation</p>
                          <input
                            type="text"
                            aria-label="DTDC cancellation reconciliation reason"
                            value={dtdcCancelReason}
                            onChange={(event) => setDtdcCancelReason(event.target.value)}
                            placeholder="Manual confirmation reason"
                            className="mt-2 min-h-10 w-full border border-[#E5D8C8] px-3 text-xs"
                          />
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={Boolean(shippingAction) || dtdcCancelReason.trim().length < 5}
                              onClick={() =>
                                runShippingAction(
                                  "dtdc-cancel-reconcile",
                                  `admin/orders/${selected.id}/dtdc/cancellation/reconcile`,
                                  {
                                    method: "PATCH",
                                    body: { reason: dtdcCancelReason, confirmed_cancelled: true },
                                  },
                                )
                              }
                              className="min-h-10 border border-[#C99524] px-3 text-[10px] font-bold disabled:opacity-50"
                            >
                              CONFIRM CANCELLED
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(shippingAction) || dtdcCancelReason.trim().length < 5}
                              onClick={() =>
                                runShippingAction(
                                  "dtdc-cancel-reconcile",
                                  `admin/orders/${selected.id}/dtdc/cancellation/reconcile`,
                                  {
                                    method: "PATCH",
                                    body: { reason: dtdcCancelReason, confirmed_not_cancelled: true },
                                  },
                                )
                              }
                              className="min-h-10 border border-[#9A5147] px-3 text-[10px] font-bold text-[#7F3E35] disabled:opacity-50"
                            >
                              CONFIRM NOT CANCELLED
                            </button>
                          </div>
                        </div>
                      )}
                      {selected.shipment?.provider === "DTDC" &&
                        selected.shipment?.creation_status === "CREATED" && (
                          <>
                            <button
                              type="button"
                              disabled={Boolean(shippingAction)}
                              onClick={() => runShippingAction(
                                "dtdc-tracking",
                                `admin/orders/${selected.id}/dtdc/tracking/refresh`,
                                { method: "POST", body: {} },
                              )}
                              className="min-h-10 border border-[#D9C9B8] px-3 text-[10px] font-bold disabled:opacity-50"
                            >
                              REFRESH DTDC TRACKING
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(shippingAction)}
                              onClick={async () => {
                                setShippingAction("dtdc-label");
                                try {
                                  await downloadDtdcLabel({
                                    orderId: selected.id,
                                    orderNumber: selected.orderNumber,
                                  });
                                  toast.success("DTDC shipping label downloaded.");
                                } catch (downloadError) {
                                  toast.error(downloadError.message || "Unable to download the DTDC label.");
                                } finally {
                                  setShippingAction("");
                                }
                              }}
                              className="min-h-10 border border-[#D9C9B8] px-3 text-[10px] font-bold disabled:opacity-50"
                            >
                              DOWNLOAD DTDC LABEL
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(shippingAction)}
                              onClick={() => runShippingAction(
                                "dtdc-epod",
                                `admin/orders/${selected.id}/dtdc/epod`,
                                { method: "POST", body: {} },
                              )}
                              className="min-h-10 border border-[#D9C9B8] px-3 text-[10px] font-bold disabled:opacity-50"
                            >
                              RETRIEVE EPOD
                            </button>
                          </>
                        )}
                    </div>
                    {selected.shipment?.provider === "DTDC" &&
                      selected.shipment?.creation_status === "CREATED" &&
                      !["DELIVERED", "CANCELLED", "RETURNED"].includes(selected.status) &&
                      selected.shipment?.cancellation_status !== "CANCELLED" && (
                        <div className="mt-3 border-t border-[#E5D8C8] pt-3">
                          <label className="text-[10px] font-bold text-[#6B5A4E]">
                            CANCELLATION REASON
                            <input
                              type="text"
                              value={dtdcCancelReason}
                              onChange={(event) => setDtdcCancelReason(event.target.value)}
                              className="mt-1 min-h-10 w-full border border-[#E5D8C8] px-3 text-xs"
                            />
                          </label>
                          <button
                            type="button"
                            disabled={Boolean(shippingAction) || dtdcCancelReason.trim().length < 5}
                            onClick={() => {
                              if (!window.confirm("Cancel this DTDC shipment with the provider?")) return;
                              runShippingAction(
                                "dtdc-cancel",
                                `admin/orders/${selected.id}/dtdc/cancel`,
                                {
                                  method: "POST",
                                  body: { reason: dtdcCancelReason },
                                },
                              );
                            }}
                            className="mt-2 min-h-10 border border-[#9A5147] px-3 text-[10px] font-bold text-[#7F3E35] disabled:opacity-50"
                          >
                            CANCEL DTDC SHIPMENT
                          </button>
                        </div>
                      )}
                  </section>
                )}
              </div>
              {serviceability && !serviceability.serviceable && (
                <p className="mt-3 text-xs text-[#9A5147]" role="status">
                  {serviceability.reason || "This pincode is not serviceable."}
                </p>
              )}
              {selected.shipment && (
                <p className="mt-3 text-[10px] leading-4 text-[#6B5A4E]">
                  Tracking timelines update from authenticated Delhivery Scan Push events. Manual fallback sync is disabled until Delhivery confirms its tracking response format.
                </p>
              )}
              {selected.shipment?.last_error && (
                <p className="mt-3 text-xs text-[#9A5147]" role="status">
                  {selected.shipment.last_error}
                </p>
              )}
              {canResolveShipment && (
                <div className="mt-4 border-t border-[#E5D8C8] pt-4">
                  <p className="text-xs font-semibold">
                    Reconcile an uncertain carrier request
                  </p>
                  <p className="mt-1 text-[10px] leading-4 text-[#6B5A4E]">
                    Check with Delhivery before confirming the result. A new shipment is not submitted automatically. An active request can only be resolved after ten minutes.
                  </p>
                  <label className="mt-3 flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={resolutionConfirmedNotCreated}
                      onChange={(event) => {
                        setResolutionConfirmedNotCreated(event.target.checked);
                        if (event.target.checked) setResolutionAwb("");
                      }}
                    />
                    Delhivery confirmed that it did not create this shipment
                  </label>
                  {!resolutionConfirmedNotCreated && (
                    <input
                      value={resolutionAwb}
                      onChange={(event) => setResolutionAwb(event.target.value)}
                      maxLength={120}
                      placeholder="Existing Delhivery waybill"
                      aria-label="Existing Delhivery waybill"
                      className="mt-3 min-h-10 w-full border border-[#E5D8C8] bg-white px-3 text-xs"
                    />
                  )}
                  <label className="mt-3 block text-xs font-semibold">
                    Reconciliation reason
                    <input
                      value={resolutionReason}
                      onChange={(event) => setResolutionReason(event.target.value)}
                      maxLength={500}
                      placeholder="Carrier reference or confirmation details"
                      className="mt-2 min-h-10 w-full border border-[#E5D8C8] bg-white px-3"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={
                      resolutionReason.trim().length < 5 ||
                      (!resolutionConfirmedNotCreated &&
                        !/^[a-z0-9-]{4,120}$/i.test(resolutionAwb.trim())) ||
                      Boolean(shippingAction)
                    }
                    onClick={resolveShipment}
                    className="mt-3 min-h-10 border border-[#C99524] px-3 text-[10px] font-bold disabled:opacity-50"
                  >
                    {shippingAction === "resolve"
                      ? "SAVING..."
                      : "SAVE RECONCILIATION"}
                  </button>
                </div>
              )}
              {carrierKind === "DELHIVERY" &&
                selected.shipment?.creation_status === "CREATED" &&
                selected.shipment?.pickup_status === "NOT_REQUESTED" && (
                  <div className="mt-4 border-t border-[#E5D8C8] pt-4">
                    <p className="text-xs font-semibold">
                      Request pickup for manifested shipments
                    </p>
                    <p className="mt-1 text-[10px] leading-4 text-[#6B5A4E]">
                      This creates a pickup batch for all eligible manifested shipments at the registered pickup location, not only this order.
                    </p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                      <input
                        aria-label="Pickup date"
                        type="date"
                        value={pickupDate}
                        onChange={(event) => setPickupDate(event.target.value)}
                        className="min-h-10 border border-[#E5D8C8] bg-white px-3 text-xs"
                      />
                      <input
                        aria-label="Pickup time in India time"
                        type="time"
                        value={pickupTime}
                        onChange={(event) => setPickupTime(event.target.value)}
                        className="min-h-10 border border-[#E5D8C8] bg-white px-3 text-xs"
                      />
                      <button
                        type="button"
                        disabled={!pickupDate || !pickupTime || Boolean(shippingAction)}
                        onClick={requestPickup}
                        className="min-h-10 border border-[#C99524] px-3 text-[10px] font-bold disabled:opacity-50"
                      >
                        {shippingAction === "pickup"
                          ? "REQUESTING..."
                          : "REQUEST PICKUP"}
                      </button>
                    </div>
                  </div>
                )}
            </section>
            )}

            <details className="border border-[#E5D8C8] bg-white p-4">
              <summary className="cursor-pointer font-heading text-lg text-[#21130D]">
                Payment reconciliation and technical identifiers
              </summary>
              <p className="mt-3 text-xs text-[#6B5A4E]">
                Reconciliation status: {selected.reconciliationStatus || "NONE"}
              </p>
              {paymentAttempts.length ? (
                paymentAttempts.map((payment) => (
                  <div
                    key={payment.id}
                    className="mt-4 border-t border-[#E5D8C8] pt-4 text-xs text-[#6B5A4E]"
                  >
                    <p className="font-semibold">
                      Attempt {payment.attempt_number || "—"}: {payment.status} · Refund{" "}
                      {payment.refund_status || "Not recorded"}
                    </p>
                    <p className="mt-1 break-all">
                      Razorpay order: {payment.razorpay_order_id || "Not linked"}
                    </p>
                    <p className="mt-1 break-all">
                      Razorpay payment: {payment.razorpay_payment_id || "Not captured"}
                    </p>
                    <p className="mt-1">
                      Expected: {payment.currency || "INR"}{" "}
                      {formatCurrency(payment.amount)} · Gateway:{" "}
                      {payment.gateway_currency || "—"}{" "}
                      {payment.gateway_amount_paise == null
                        ? "—"
                        : formatCurrency(Number(payment.gateway_amount_paise) / 100)}
                    </p>
                    {payment.failure_code && (
                      <p className="mt-1">Failure code: {payment.failure_code}</p>
                    )}
                    {payment.refund_id && (
                      <p className="mt-1 break-all">
                        Razorpay refund: {payment.refund_id}
                      </p>
                    )}
                    {payment.refund_status === "REQUIRED" && (
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <input
                          value={refundIds[payment.id] || ""}
                          onChange={(event) =>
                            setRefundIds((current) => ({
                              ...current,
                              [payment.id]: event.target.value,
                            }))
                          }
                          placeholder="Refund ID from Razorpay Dashboard"
                          aria-label="Razorpay refund ID"
                          className="min-h-10 flex-1 border border-[#E5D8C8] bg-white px-3 text-xs"
                        />
                        <button
                          type="button"
                          disabled={refundingPaymentId === payment.id}
                          onClick={() => recordRefund(payment)}
                          className="min-h-10 border border-[#C99524] px-3 text-xs font-bold disabled:opacity-50"
                        >
                          {refundingPaymentId === payment.id
                            ? "RECORDING..."
                            : "RECORD COMPLETED REFUND"}
                        </button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="mt-3 text-xs text-[#6B5A4E]">
                  No payment attempts recorded.
                </p>
              )}
            </details>

            <OrderTimeline
              orderId={selected.id}
              timeline={selected.timeline}
              trackingEvents={selected.trackingEvents}
              shipment={selected.shipment}
              currentStatus={selected.shippingStatus}
              paymentStatus={selected.paymentStatus}
              serviceName={selected.shippingServiceName}
            />
            <div className="flex justify-end">
              <DownloadInvoiceButton
                orderId={selected.id}
                orderNumber={selected.orderNumber}
                paymentStatus={selected.paymentStatus}
                shippingStatus={selected.shippingStatus}
                accountType="admin"
                className="w-full sm:w-auto"
              />
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
