"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FiEdit2, FiPlus, FiTrash2, FiEye } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import AdminModal from "@/components/admin/common/AdminModal";
import ConfirmDialog from "@/components/admin/common/ConfirmDialog";
import AdminTable, { AdminSearch, StatusBadge } from "@/components/admin/common/AdminTable";
import { Field, Input, Select, Textarea, Toggle } from "@/components/admin/common/AdminFormControls";
import { ApiError, apiRequest } from "@/lib/apiClient";

const blank = {
  code: "",
  description: "",
  discount_type: "percentage",
  discount_value: "",
  minimum_order_amount: 0,
  maximum_order_amount: "",
  maximum_discount: "",
  usage_limit: "",
  per_customer_limit: 1,
  first_order_only: false,
  free_shipping: false,
  start_date: "",
  end_date: "",
  active: true,
};

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

function errorMessage(error, fallback) {
  return error instanceof ApiError && error.status !== 500 ? error.message : fallback;
}

export default function CouponsPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const response = await apiRequest(`admin/coupons?${new URLSearchParams({
        ...(search ? { search } : {}),
        ...(status ? { status } : {}),
      })}`);
      setItems(response.data.coupons);
      setLoadError("");
    } catch (error) {
      setItems([]);
      setLoadError(errorMessage(error, "Unable to load coupons."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    apiRequest(`admin/coupons?${new URLSearchParams({
      ...(search ? { search } : {}),
      ...(status ? { status } : {}),
    })}`)
      .then((response) => {
        if (!active) return;
        setItems(response.data.coupons);
        setLoadError("");
      })
      .catch((error) => {
        if (!active) return;
        setItems([]);
        setLoadError(errorMessage(error, "Unable to load coupons."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [search, status]);

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const discountValue = Number(form.discount_value);
    if (form.discount_type === "percentage" && !(discountValue > 0 && discountValue <= 100)) {
      toast.error("Percentage discount must be greater than 0 and no more than 100.");
      return;
    }
    setSaving(true);
    try {
      const body = {
        ...form,
        code: form.code.trim().toUpperCase(),
        discount_value: Number(form.discount_value),
        minimum_order_amount: Number(form.minimum_order_amount || 0),
        maximum_order_amount: form.maximum_order_amount === "" ? null : Number(form.maximum_order_amount),
        maximum_discount: form.maximum_discount === "" ? null : Number(form.maximum_discount),
        usage_limit: form.usage_limit === "" ? null : Number(form.usage_limit),
        per_customer_limit: Number(form.per_customer_limit),
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        categories: [],
        subcategories: [],
        products: [],
      };
      if (form.id) {
        await apiRequest(`admin/coupons/${form.id}`, { method: "PUT", body });
        toast.success("Coupon updated successfully");
      } else {
        await apiRequest("admin/coupons", { method: "POST", body });
        toast.success("Coupon created successfully");
      }
      setModal(false);
      await load();
    } catch (error) {
      toast.error(errorMessage(error, "Unable to save the coupon."));
    } finally {
      setSaving(false);
    }
  };

  const openEdit = async (item) => {
    try {
      const response = await apiRequest(`admin/coupons/${item.id}`);
      const coupon = response.data.coupon;
      setForm({
        ...blank,
        ...coupon,
        discount_value: coupon.discount_value,
        minimum_order_amount: coupon.minimum_order_amount ?? 0,
        maximum_order_amount: coupon.maximum_order_amount ?? "",
        maximum_discount: coupon.maximum_discount ?? "",
        usage_limit: coupon.usage_limit ?? "",
        start_date: coupon.start_date ? new Date(coupon.start_date).toISOString().slice(0, 16) : "",
        end_date: coupon.end_date ? new Date(coupon.end_date).toISOString().slice(0, 16) : "",
      });
      setModal(true);
    } catch (error) {
      toast.error(errorMessage(error, "Unable to load coupon details."));
    }
  };

  const toggleStatus = async (item) => {
    try {
      await apiRequest(`admin/coupons/${item.id}/status`, {
        method: "PATCH",
        body: { active: !item.active },
      });
      toast.success(item.active ? "Coupon deactivated" : "Coupon activated");
      await load();
    } catch (error) {
      toast.error(errorMessage(error, "Unable to update coupon status."));
    }
  };

  const remove = async () => {
    try {
      const response = await apiRequest(`admin/coupons/${deleteId}`, { method: "DELETE" });
      toast.success(response.message);
      setDeleteId(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error, "Unable to delete the coupon."));
    }
  };

  const viewDetail = async (item) => {
    try {
      const response = await apiRequest(`admin/coupons/${item.id}`);
      setDetail(response.data.coupon);
    } catch (error) {
      toast.error(errorMessage(error, "Unable to load coupon details."));
    }
  };

  const filteredCount = useMemo(() => items.length, [items]);

  return (
    <div>
      <AdminBreadcrumbs title="Coupons" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">PROMOTIONS</p>
          <h1 className="mt-1 font-heading text-3xl sm:text-4xl">Coupons</h1>
          <p className="mt-2 text-sm text-[#6B5A4E]">{filteredCount} coupon(s)</p>
        </div>
        <button type="button" onClick={() => { setForm(blank); setModal(true); }} className="flex min-h-11 items-center gap-2 bg-[#21130D] px-4 text-[10px] font-bold text-[#FCF8F2]"><FiPlus /> CREATE COUPON</button>
      </div>
      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="flex flex-wrap gap-3 border-b border-[#E5D8C8] p-4">
          <div className="min-w-60 flex-1"><AdminSearch value={search} onChange={setSearch} placeholder="Search coupons..." /></div>
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="expired">Expired</option>
            <option value="scheduled">Scheduled</option>
          </Select>
        </div>
        {loading ? (
          <div className="p-8 text-center text-sm text-[#6B5A4E]">Loading coupons...</div>
        ) : loadError ? (
          <div role="alert" className="m-4 flex flex-col gap-3 border border-[#E6C7C2] bg-[#FBF0EE] p-4 text-xs text-[#9A5147] sm:flex-row sm:items-center sm:justify-between">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => { setLoading(true); load(); }}
              className="min-h-9 border border-[#D9C9B8] bg-white px-3 font-bold text-[#21130D]"
            >
              RETRY
            </button>
          </div>
        ) : (
          <AdminTable columns={["Code", "Discount", "Validity", "Usage", "Status", "Actions"]} emptyTitle="No coupons found" rows={items.map((item) => (
            <tr key={item.id} className="border-b border-[#E5D8C8]">
              <td className="px-4 py-4 font-heading">{item.code}</td>
              <td className="px-4 py-4 text-sm">{item.discount_type === "percentage" ? `${item.discount_value}%` : `₹${item.discount_value}`}</td>
              <td className="px-4 py-4 text-xs">{formatDate(item.start_date)} — {formatDate(item.end_date)}</td>
              <td className="px-4 py-4 text-sm">{item.successful_uses ?? 0} / {item.usage_limit ?? "Unlimited"}</td>
              <td className="px-4 py-4"><StatusBadge status={item.status === "Active" ? "Active" : item.status} /></td>
              <td className="px-4 py-4"><div className="flex gap-1">
                <button type="button" onClick={() => viewDetail(item)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label={`View ${item.code}`}><FiEye /></button>
                <button type="button" onClick={() => openEdit(item)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label={`Edit ${item.code}`}><FiEdit2 /></button>
                <button type="button" onClick={() => toggleStatus(item)} className="flex h-9 items-center border border-[#E5D8C8] px-3 text-xs">{item.active ? "DEACTIVATE" : "ACTIVATE"}</button>
                <button type="button" onClick={() => setDeleteId(item.id)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#A65346]" aria-label={`Delete ${item.code}`}><FiTrash2 /></button>
              </div></td>
            </tr>
          ))} />
        )}
      </div>

      <AdminModal open={modal} title={form.id ? "Edit Coupon" : "Create Coupon"} onClose={() => setModal(false)} size="max-w-3xl">
        <form onSubmit={submit} className="p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Coupon Code" required><Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase().replace(/\s/g, "") })} /></Field>
            <Field label="Discount Type"><Select value={form.discount_type} onChange={(event) => setForm({ ...form, discount_type: event.target.value })}><option value="percentage">Percentage</option><option value="fixed">Fixed Amount</option></Select></Field>
            <Field label="Discount Value" required><Input type="number" min="0.01" step="0.01" value={form.discount_value} onChange={(event) => setForm({ ...form, discount_value: event.target.value })} /></Field>
            <Field label="Minimum Order Amount"><Input type="number" min="0" step="0.01" value={form.minimum_order_amount} onChange={(event) => setForm({ ...form, minimum_order_amount: event.target.value })} /></Field>
            <Field label="Maximum Order Amount"><Input type="number" min="0" step="0.01" value={form.maximum_order_amount} onChange={(event) => setForm({ ...form, maximum_order_amount: event.target.value })} /></Field>
            <Field label="Maximum Discount"><Input type="number" min="0" step="0.01" value={form.maximum_discount} onChange={(event) => setForm({ ...form, maximum_discount: event.target.value })} /></Field>
            <Field label="Total Usage Limit"><Input type="number" min="0" value={form.usage_limit} onChange={(event) => setForm({ ...form, usage_limit: event.target.value })} /></Field>
            <Field label="Per Customer Limit"><Input type="number" min="1" value={form.per_customer_limit} onChange={(event) => setForm({ ...form, per_customer_limit: event.target.value })} /></Field>
            <Field label="Start Date and Time"><Input type="datetime-local" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} /></Field>
            <Field label="Expiry Date and Time"><Input type="datetime-local" value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} /></Field>
            <Field label="Description" className="sm:col-span-2"><Textarea value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
            <Toggle checked={form.active} onChange={(active) => setForm({ ...form, active })} label="Active" />
            <Toggle checked={Boolean(form.first_order_only)} onChange={(first_order_only) => setForm({ ...form, first_order_only })} label="First order only" />
            <Toggle checked={Boolean(form.free_shipping)} onChange={(free_shipping) => setForm({ ...form, free_shipping })} label="Free shipping" />
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => setModal(false)} className="min-h-11 border border-[#E5D8C8] px-4 text-xs font-bold">CANCEL</button>
            <button type="submit" disabled={saving} className="min-h-11 bg-[#21130D] px-5 text-xs font-bold text-white">{saving ? "SAVING..." : "SAVE COUPON"}</button>
          </div>
        </form>
      </AdminModal>

      <AdminModal open={Boolean(detail)} title={detail ? `Coupon ${detail.code}` : "Coupon details"} onClose={() => setDetail(null)} size="max-w-2xl">
        {detail && <div className="p-5 sm:p-6">
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <p><b>Status:</b> {detail.status}</p>
            <p><b>Successful uses:</b> {detail.stats?.successful_uses ?? 0}</p>
            <p><b>Discount given:</b> ₹{detail.stats?.discount_amount ?? 0}</p>
            <p><b>Associated orders:</b> {detail.stats?.associated_orders ?? 0}</p>
            <p><b>Remaining uses:</b> {detail.stats?.remaining_uses ?? "Unlimited"}</p>
            <p><b>Created:</b> {formatDate(detail.created_at)}</p>
            <p className="sm:col-span-2"><b>Updated:</b> {formatDate(detail.updated_at)}</p>
          </div>
        </div>}
      </AdminModal>
      <ConfirmDialog open={Boolean(deleteId)} title="Delete coupon?" onCancel={() => setDeleteId(null)} onConfirm={remove} />
    </div>
  );
}
