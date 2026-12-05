"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { FiEye, FiPower } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import AdminModal from "@/components/admin/common/AdminModal";
import ConfirmDialog from "@/components/admin/common/ConfirmDialog";
import AdminTable, { AdminSearch, StatusBadge } from "@/components/admin/common/AdminTable";
import { Select } from "@/components/admin/common/AdminFormControls";
import { ApiError, apiRequest } from "@/lib/apiClient";

function getErrorMessage(error, fallback) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 600 && error.status !== 500) {
    return error.message;
  }
  return fallback;
}

export default function CustomersPage() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [confirmStatus, setConfirmStatus] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const load = useCallback(async (page = pagination.page) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      params.set("page", String(page));
      params.set("limit", "20");
      const response = await apiRequest(`admin/customers?${params.toString()}`);
      setItems(response.data.customers);
      setPagination(response.data.pagination);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to load customers."));
    } finally {
      setIsLoading(false);
    }
  }, [pagination.page, search, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => load(1), 250);
    return () => window.clearTimeout(timer);
  }, [load, search, status]);

  const openCustomer = async (customer) => {
    setSelected(customer);
    setOrders([]);
    setOrdersLoading(true);
    try {
      const [detailResponse, ordersResponse] = await Promise.all([
        apiRequest(`admin/customers/${customer.id}`),
        apiRequest(`admin/customers/${customer.id}/orders`),
      ]);
      setSelected(detailResponse.data.customer);
      setOrders(ordersResponse.data.orders);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to load customer details."));
    } finally {
      setOrdersLoading(false);
    }
  };

  const updateStatus = async () => {
    if (!confirmStatus || isUpdating) return;
    setIsUpdating(true);
    try {
      const response = await apiRequest(`admin/customers/${confirmStatus.id}/status`, {
        method: "PATCH",
        body: { status: confirmStatus.nextStatus },
      });
      const customer = response.data.customer;
      setItems((current) =>
        current.map((item) => item.id === customer.id ? { ...item, ...customer } : item),
      );
      setSelected((current) => current?.id === customer.id ? { ...current, ...customer } : current);
      toast.success(
        customer.account_status === "SUSPENDED"
          ? "Customer account suspended successfully."
          : "Customer account activated successfully.",
      );
      setConfirmStatus(null);
      await load(pagination.page);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update customer status."));
    } finally {
      setIsUpdating(false);
    }
  };


  return (
    <div>
      <AdminBreadcrumbs title="Customers" />
      <div>
        <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">COMMUNITY</p>
        <h1 className="mt-1 font-heading text-3xl sm:text-4xl">Customers</h1>
        <p className="mt-2 text-sm text-[#6B5A4E]">Manage real customer accounts and order history.</p>
      </div>
      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="flex flex-col gap-3 border-b border-[#E5D8C8] p-4 md:flex-row">
          <AdminSearch value={search} onChange={setSearch} placeholder="Search customers..." />
          <Select value={status} onChange={(event) => setStatus(event.target.value)} className="md:w-44">
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </Select>
        </div>
        {isLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#6B5A4E]">Loading customers...</p>
        ) : (
          <AdminTable
            columns={["Name","Email","Mobile","Orders","Total Spent","Last Order","Status","Actions"]}
            emptyTitle="No customers found"
            rows={items.map((item) => (
              <tr key={item.id} className="border-b border-[#E5D8C8]">
                <td className="px-4 py-4"><p className="font-heading">{item.name}</p></td>
                <td className="px-4 py-4 text-xs">{item.email}</td>
                <td className="px-4 py-4 text-xs">{item.phone}</td>
                <td className="px-4 py-4 text-sm">{item.order_count}</td>
                <td className="px-4 py-4 text-sm font-bold">₹{Number(item.total_spent).toLocaleString("en-IN")}</td>
                <td className="px-4 py-4 text-xs">{item.last_order_at ? new Date(item.last_order_at).toLocaleDateString("en-IN") : "-"}</td>
                <td className="px-4 py-4"><StatusBadge status={item.account_status === "SUSPENDED" ? "Inactive" : "Active"} /></td>
                <td className="px-4 py-4"><div className="flex gap-1">
                  <button type="button" onClick={() => openCustomer(item)} className="flex h-9 items-center gap-2 border border-[#E5D8C8] px-3 text-xs hover:border-[#C99524]"><FiEye /> VIEW</button>
                  <button type="button" onClick={() => setConfirmStatus({ id: item.id, name: item.name, nextStatus: item.account_status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED" })} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label={item.account_status === "SUSPENDED" ? "Activate customer" : "Suspend customer"}><FiPower /></button>
                </div></td>
              </tr>
            ))}
          />
        )}
        {!isLoading && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E5D8C8] p-4 text-xs">
            <p>{items.length} of {pagination.total} customers</p>
            <div className="flex gap-2">
              <button type="button" disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1)} className="border border-[#E5D8C8] px-3 py-2 disabled:opacity-40">PREVIOUS</button>
              <button type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => load(pagination.page + 1)} className="border border-[#E5D8C8] px-3 py-2 disabled:opacity-40">NEXT</button>
            </div>
          </div>
        )}
      </div>
      <AdminModal open={Boolean(selected)} title={selected?.name || "Customer"} onClose={() => setSelected(null)} size="max-w-4xl">
        {selected && (
          <div className="p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <section className="border border-[#E5D8C8] p-4"><p className="text-[9px] font-bold text-[#C99524]">PROFILE</p><p className="mt-2 text-sm">{selected.email}</p><p className="mt-1 text-sm">{selected.phone}</p><p className="mt-3 text-xs text-[#6B5A4E]">Status: {selected.account_status}</p></section>
              <section className="border border-[#E5D8C8] p-4"><p className="text-[9px] font-bold text-[#C99524]">PURCHASES</p><p className="mt-2 text-sm">{selected.order_count} orders · ₹{Number(selected.total_spent || 0).toLocaleString("en-IN")}</p><p className="mt-1 text-xs text-[#6B5A4E]">Joined: {selected.created_at ? new Date(selected.created_at).toLocaleDateString("en-IN") : "-"}</p><p className="mt-1 text-xs text-[#6B5A4E]">Last login: {selected.last_login_at ? new Date(selected.last_login_at).toLocaleString("en-IN") : "-"}</p></section>
            </div>
            <section className="mt-5 border border-[#E5D8C8] p-4">
              <p className="text-[9px] font-bold text-[#C99524]">ORDERS</p>
              {ordersLoading ? <p className="mt-3 text-sm text-[#6B5A4E]">Loading orders...</p> : orders.length ? <div className="mt-3 space-y-2">{orders.map((order) => <div key={order.id} className="grid gap-2 border-b border-[#E5D8C8] py-3 text-xs sm:grid-cols-5"><span>{order.order_number}</span><span>{new Date(order.created_at).toLocaleDateString("en-IN")}</span><span>{order.shipping_status}</span><span>{order.payment_status}</span><span className="font-bold">₹{Number(order.total_amount).toLocaleString("en-IN")}</span></div>)}</div> : <p className="mt-3 text-sm text-[#6B5A4E]">No orders found for this customer.</p>}
            </section>
          </div>
        )}
      </AdminModal>
      <ConfirmDialog
        open={Boolean(confirmStatus)}
        title={confirmStatus?.nextStatus === "SUSPENDED" ? "Suspend customer?" : "Activate customer?"}
        description={confirmStatus?.nextStatus === "SUSPENDED" ? "This customer will no longer be able to use protected account features." : "This customer account will regain protected account access."}
        onCancel={() => setConfirmStatus(null)}
        onConfirm={updateStatus}
      />
    </div>
  );
}
