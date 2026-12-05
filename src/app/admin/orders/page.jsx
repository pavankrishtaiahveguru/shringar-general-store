"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FiEye, FiDownload } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import AdminModal from "@/components/admin/common/AdminModal";
import AdminTable, { AdminSearch, StatusBadge } from "@/components/admin/common/AdminTable";
import { Field, Select } from "@/components/admin/common/AdminFormControls";
import { apiRequest } from "@/lib/apiClient";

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
          setItems(
            orders.map((order) => ({
            orderNumber: order.order_number,
            id: order.id,
            customer: order.customer_name,
            customerMobile: order.customer_mobile || order.shipping_address?.mobile || "",
            guestOrder: Boolean(order.is_guest_order),
            date: new Date(order.created_at).toLocaleDateString("en-IN"),
            items: order.items?.length || 0,
            total: Number(order.total_amount),
            subtotal: Number(order.subtotal),
            discount: Number(order.discount),
            shipping: Number(order.shipping_amount),
            tax: Number(order.tax_amount),
            coupon: order.coupon_id ? "Applied" : "-",
            paymentStatus: order.payment_status,
            reconciliationStatus: order.reconciliation_status,
            payments: order.payments || [],
            status: order.shipping_status,
            shippingStatus: order.shipping_status,
            shippingAddress: order.shipping_address,
            })),
          );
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
  const filtered = useMemo(() => items.filter((item) => (`${item.orderNumber} ${item.customer}`.toLowerCase().includes(search.toLowerCase())) && (!status || item.status === status)), [items, search, status]);
  const updateStatus = async (value) => {
    try {
      await apiRequest(`admin/orders/${selected.id}/status`, {
        method: "PATCH",
        body: { shipping_status: value },
      });
      const next = items.map((item) =>
        item.orderNumber === selected.orderNumber
          ? { ...item, status: value, shippingStatus: value }
          : item,
      );
      setItems(next);
      setSelected({ ...selected, status: value, shippingStatus: value });
      window.dispatchEvent(new Event("sgs-orders-updated"));
      toast.success("Order status updated");
    } catch (error) {
      toast.error(error.message || "Unable to update order status");
    }
  };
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
          paymentStatus: order.payment_status,
          reconciliationStatus: order.reconciliation_status,
          payments: order.payments || [],
        }));
        setItems((current) => current.map((item) =>
          item.id === order.id
            ? {
                ...item,
                paymentStatus: order.payment_status,
                reconciliationStatus: order.reconciliation_status,
                payments: order.payments || [],
              }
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
    <div><AdminBreadcrumbs title="Orders" /><div><p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">COMMERCE</p><h1 className="mt-1 font-heading text-3xl sm:text-4xl">Orders</h1><p className="mt-2 text-sm text-[#6B5A4E]">Review real customer orders and fulfillment details.</p></div>
      {loading && <p className="mt-6 border border-[#E5D8C8] p-5 text-sm text-[#6B5A4E]">Loading orders...</p>}
      {error && <p className="mt-6 border border-[#E6C7C2] bg-[#FBF0EE] p-5 text-sm text-[#9A5147]">{error}</p>}
      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]"><div className="flex flex-col gap-3 border-b border-[#E5D8C8] p-4 md:flex-row"><AdminSearch value={search} onChange={setSearch} placeholder="Search orders..." /><Select value={status} onChange={(event) => setStatus(event.target.value)} className="md:w-44"><option value="">All statuses</option>{["Pending","Confirmed","Processing","Shipped","Delivered","Cancelled","Refunded"].map((item) => <option key={item}>{item}</option>)}</Select></div><AdminTable columns={["Order","Customer","Date","Items","Total","Payment","Order Status","Shipping","Actions"]} emptyTitle="No orders found" rows={filtered.map((item) => (
        <tr key={item.orderNumber} className="border-b border-[#E5D8C8]"><td className="px-4 py-4 font-semibold">{item.orderNumber}</td><td className="px-4 py-4 text-sm">{item.customer}</td><td className="px-4 py-4 text-xs">{item.date}</td><td className="px-4 py-4 text-sm">{item.items}</td><td className="px-4 py-4 text-sm font-bold">₹{item.total}</td><td className="px-4 py-4"><StatusBadge status={item.paymentStatus} /></td><td className="px-4 py-4"><StatusBadge status={item.status} /></td><td className="px-4 py-4 text-xs">{item.shippingStatus}</td><td className="px-4 py-4"><button type="button" onClick={() => setSelected(item)} className="flex h-9 items-center gap-2 border border-[#E5D8C8] px-3 text-xs hover:border-[#C99524]"><FiEye /> VIEW</button></td></tr>
      ))} /></div>
      <AdminModal open={Boolean(selected)} title={`Order ${selected?.orderNumber || ""}`} description="Order details and integration-ready payment/shipping fields." onClose={() => setSelected(null)} size="max-w-3xl"><div className="p-5 sm:p-6">
        {selected && <>
          <div className="grid gap-4 sm:grid-cols-2"><section className="border border-[#E5D8C8] p-4"><p className="text-[9px] font-bold tracking-[0.16em] text-[#C99524]">{selected.guestOrder ? "GUEST ORDER" : "CUSTOMER"}</p><p className="mt-2 font-heading text-lg">{selected.customer}</p>{selected.customerMobile && <p className="mt-1 text-sm text-[#6B5A4E]">{selected.customerMobile}</p>}<p className="mt-2 text-sm text-[#6B5A4E]">{[selected.shippingAddress?.address_line_1, selected.shippingAddress?.address_line_2, selected.shippingAddress?.city, selected.shippingAddress?.state, selected.shippingAddress?.postal_code].filter(Boolean).join(", ") || "Delivery address unavailable"}</p></section><section className="border border-[#E5D8C8] p-4"><p className="text-[9px] font-bold tracking-[0.16em] text-[#C99524]">TOTAL</p><p className="mt-2 font-heading text-2xl">₹{selected.total}</p><p className="mt-1 text-xs text-[#6B5A4E]">Payment: {selected.paymentStatus}</p></section></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">{["Subtotal","Discount","Coupon","Shipping","Tax","Total"].map((label) => <div key={label} className="border-b border-[#E5D8C8] pb-3"><p className="text-[9px] font-bold text-[#9A8B7E]">{label.toUpperCase()}</p><p className="mt-1 text-sm font-semibold">{label === "Subtotal" ? `₹${selected.subtotal}` : label === "Discount" ? `₹${selected.discount}` : label === "Shipping" ? `₹${selected.shipping}` : label === "Tax" ? `₹${selected.tax}` : label === "Total" ? `₹${selected.total}` : selected.coupon || "-"}</p></div>)}</div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2"><Field label="Order Status"><Select value={selected.status} onChange={(event) => updateStatus(event.target.value)}>{["PENDING","CONFIRMED","PROCESSING","SHIPPED","OUT_FOR_DELIVERY","DELIVERED","CANCELLED","RETURNED"].map((item) => <option key={item}>{item}</option>)}</Select></Field><Field label="Payment Status"><p className="mt-2 min-h-11 border border-[#E5D8C8] px-3 py-3 text-sm">{selected.paymentStatus}</p></Field></div>
          <section className="mt-5 border border-[#E5D8C8] p-4">
            <p className="text-[9px] font-bold tracking-[0.16em] text-[#9A8B7E]">PAYMENT RECONCILIATION</p>
            <p className="mt-2 text-sm">Status: {selected.reconciliationStatus || "NONE"}</p>
            {selected.payments?.length ? selected.payments.map((payment) => (
              <div key={payment.id} className="mt-4 border-t border-[#E5D8C8] pt-4 text-xs text-[#6B5A4E]">
                <p className="font-semibold">Attempt {payment.attempt_number}: {payment.status} · Refund {payment.refund_status}</p>
                <p className="mt-1 break-all">Razorpay order: {payment.razorpay_order_id || "Not linked"}</p>
                <p className="mt-1 break-all">Razorpay payment: {payment.razorpay_payment_id || "Not captured"}</p>
                <p className="mt-1">Expected: {payment.currency} {payment.amount} · Gateway: {payment.gateway_currency || "-"} {payment.gateway_amount_paise == null ? "-" : (Number(payment.gateway_amount_paise) / 100).toFixed(2)}</p>
                {payment.failure_code && <p className="mt-1">Failure code: {payment.failure_code}</p>}
                {payment.refund_id && <p className="mt-1 break-all">Razorpay refund: {payment.refund_id}</p>}
                {payment.refund_status === "REQUIRED" && (
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      value={refundIds[payment.id] || ""}
                      onChange={(event) => setRefundIds((current) => ({
                        ...current,
                        [payment.id]: event.target.value,
                      }))}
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
                      {refundingPaymentId === payment.id ? "RECORDING..." : "RECORD COMPLETED REFUND"}
                    </button>
                  </div>
                )}
              </div>
            )) : <p className="mt-2 text-xs text-[#6B5A4E]">No payment attempts recorded.</p>}
          </section>
          <div className="mt-6 flex justify-end"><button type="button" onClick={() => toast.info("Invoice generation requires backend order data.")} className="flex min-h-11 items-center gap-2 border border-[#C99524] px-4 text-xs font-bold"><FiDownload /> DOWNLOAD INVOICE</button></div>
        </>}
      </div></AdminModal>
    </div>
  );
}
