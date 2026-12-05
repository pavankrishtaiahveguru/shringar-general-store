"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { FiEdit2, FiPlus, FiTrash2 } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import AdminModal from "@/components/admin/common/AdminModal";
import ConfirmDialog from "@/components/admin/common/ConfirmDialog";
import AdminTable, { AdminSearch, StatusBadge } from "@/components/admin/common/AdminTable";
import { Field, Input, Select, Textarea, Toggle } from "@/components/admin/common/AdminFormControls";
import { readAdminData, writeAdminData } from "@/lib/admin/adminStore";

const blank = { code: "", description: "", discountType: "Percentage", discountValue: "", minimumAmount: 0, maximumDiscount: 0, usageLimit: 100, perCustomerLimit: 1, startDate: "", endDate: "", active: true, categories: [], products: [] };

export default function CouponsPage() {
  const [items, setItems] = useState(() => readAdminData("coupons"));
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState(blank);
  const filtered = useMemo(() => items.filter((item) => item.code.toLowerCase().includes(search.toLowerCase())), [items, search]);
  const save = (next) => { setItems(next); writeAdminData("coupons", next); };
  const submit = (event) => {
    event.preventDefault();
    const code = form.code.trim().toUpperCase();
    if (!code || !/^[A-Z0-9_-]+$/.test(code)) { toast.error("Enter a valid coupon code."); return; }
    if (!form.startDate || !form.endDate || form.endDate < form.startDate) { toast.error("End date must be after the start date."); return; }
    if (items.some((item) => item.id !== form.id && item.code === code)) { toast.error("Coupon code already exists."); return; }
    const next = { ...form, code, discountValue: Number(form.discountValue), minimumAmount: Number(form.minimumAmount), maximumDiscount: Number(form.maximumDiscount), usageLimit: Number(form.usageLimit), perCustomerLimit: Number(form.perCustomerLimit), status: form.active ? "Active" : "Inactive" };
    const exists = items.some((item) => item.id === form.id);
    save(exists ? items.map((item) => item.id === form.id ? next : item) : [...items, { ...next, id: `cpn-${items.length + 1}` }]);
    toast.success(exists ? "Coupon updated successfully" : "Coupon created successfully");
    setModal(false);
  };
  const remove = () => { save(items.filter((item) => item.id !== deleteId)); setDeleteId(null); toast.success("Coupon deleted successfully"); };
  return (
    <div><AdminBreadcrumbs title="Coupons" /><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">PROMOTIONS</p><h1 className="mt-1 font-heading text-3xl sm:text-4xl">Coupons</h1><p className="mt-2 text-sm text-[#6B5A4E]">Create and manage store discounts.</p></div><button type="button" onClick={() => { setForm(blank); setModal(true); }} className="flex min-h-11 items-center gap-2 bg-[#21130D] px-4 text-[10px] font-bold text-[#FCF8F2]"><FiPlus /> CREATE COUPON</button></div>
      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]"><div className="border-b border-[#E5D8C8] p-4"><AdminSearch value={search} onChange={setSearch} placeholder="Search coupons..." /></div><AdminTable columns={["Code","Discount","Validity","Usage","Status","Actions"]} emptyTitle="No coupons created" rows={filtered.map((item) => (
        <tr key={item.id} className="border-b border-[#E5D8C8]"><td className="px-4 py-4 font-heading">{item.code}</td><td className="px-4 py-4 text-sm">{item.discountType === "Percentage" ? `${item.discountValue}%` : `₹${item.discountValue}`}</td><td className="px-4 py-4 text-xs">{item.startDate || "-"} — {item.endDate || "-"}</td><td className="px-4 py-4 text-sm">0 / {item.usageLimit}</td><td className="px-4 py-4"><StatusBadge status={item.active ? "Active" : "Inactive"} /></td><td className="px-4 py-4"><div className="flex gap-1"><button type="button" onClick={() => { setForm({ ...item }); setModal(true); }} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#C99524]" aria-label={`Edit ${item.code}`}><FiEdit2 /></button><button type="button" onClick={() => { const next = items.map((row) => row.id === item.id ? { ...row, active: !row.active } : row); save(next); toast.success(item.active ? "Coupon deactivated" : "Coupon activated"); }} className="flex h-9 items-center border border-[#E5D8C8] px-3 text-xs">{item.active ? "DEACTIVATE" : "ACTIVATE"}</button><button type="button" onClick={() => setDeleteId(item.id)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#A65346]" aria-label={`Delete ${item.code}`}><FiTrash2 /></button></div></td></tr>
      ))} /></div>
      <AdminModal open={modal} title={items.some((item) => item.id === form.id) ? "Edit Coupon" : "Create Coupon"} onClose={() => setModal(false)} size="max-w-3xl"><form onSubmit={submit} className="p-5 sm:p-6"><div className="grid gap-4 sm:grid-cols-2"><Field label="Coupon Code" required><Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} /></Field><Field label="Discount Type"><Select value={form.discountType} onChange={(event) => setForm({ ...form, discountType: event.target.value })}><option>Percentage</option><option>Fixed Amount</option></Select></Field><Field label="Discount Value" required><Input type="number" min="0" value={form.discountValue} onChange={(event) => setForm({ ...form, discountValue: event.target.value })} /></Field><Field label="Minimum Order Amount"><Input type="number" min="0" value={form.minimumAmount} onChange={(event) => setForm({ ...form, minimumAmount: event.target.value })} /></Field><Field label="Maximum Discount"><Input type="number" min="0" value={form.maximumDiscount} onChange={(event) => setForm({ ...form, maximumDiscount: event.target.value })} /></Field><Field label="Usage Limit"><Input type="number" min="1" value={form.usageLimit} onChange={(event) => setForm({ ...form, usageLimit: event.target.value })} /></Field><Field label="Per Customer Limit"><Input type="number" min="1" value={form.perCustomerLimit} onChange={(event) => setForm({ ...form, perCustomerLimit: event.target.value })} /></Field><Field label="Start Date"><Input type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /></Field><Field label="End Date"><Input type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} /></Field><Field label="Description" className="sm:col-span-2"><Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field><Toggle checked={form.active} onChange={(checked) => setForm({ ...form, active: checked })} label="Active" /></div><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setModal(false)} className="min-h-11 border border-[#E5D8C8] px-4 text-xs font-bold">CANCEL</button><button type="submit" className="min-h-11 bg-[#21130D] px-5 text-xs font-bold text-white">SAVE COUPON</button></div></form></AdminModal>
      <ConfirmDialog open={Boolean(deleteId)} title="Delete coupon?" onCancel={() => setDeleteId(null)} onConfirm={remove} />
    </div>
  );
}
