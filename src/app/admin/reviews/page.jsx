"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FiCheck, FiEye, FiTrash2, FiX } from "react-icons/fi";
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

export default function ReviewsPage() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const load = async (selectedStatus = status) => {
    try {
      const response = await apiRequest(
        `admin/reviews${selectedStatus ? `?status=${selectedStatus}` : ""}`,
      );
      setItems(response.data.reviews);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to load reviews."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    apiRequest(status ? `admin/reviews?status=${status}` : "admin/reviews")
      .then((response) => {
        if (active) setItems(response.data.reviews);
      })
      .catch((error) => {
        if (active) toast.error(getErrorMessage(error, "Unable to load reviews."));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [status]);

  const filtered = useMemo(
    () =>
      items.filter((item) =>
        `${item.customer_name || ""} ${item.product_name || ""} ${item.comment || ""}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [items, search],
  );

  const updateStatus = async (id, nextStatus) => {
    try {
      const response = await apiRequest(`admin/reviews/${id}/status`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      const updated = response.data.review;
      setItems((current) =>
        current.map((item) => item.id === id ? { ...item, ...updated } : item),
      );
      setSelected((current) =>
        current?.id === id ? { ...current, ...updated } : current,
      );
      toast.success(`Review ${nextStatus.toLowerCase()}`);
      await load(status);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update review."));
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    try {
      await apiRequest(`admin/reviews/${deleteId}`, { method: "DELETE" });
      setItems((current) => current.filter((item) => item.id !== deleteId));
      setDeleteId(null);
      toast.success("Review deleted");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to delete review."));
    }
  };

  return (
    <div>
      <AdminBreadcrumbs title="Reviews" />
      <div>
        <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">MODERATION</p>
        <h1 className="mt-1 font-heading text-3xl sm:text-4xl">Reviews</h1>
        <p className="mt-2 text-sm text-[#6B5A4E]">Approve or reject customer review submissions.</p>
      </div>
      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="flex flex-col gap-3 border-b border-[#E5D8C8] p-4 md:flex-row">
          <AdminSearch value={search} onChange={setSearch} placeholder="Search reviews..." />
          <Select value={status} onChange={(event) => setStatus(event.target.value)} className="md:w-44">
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </Select>
        </div>
        {isLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#6B5A4E]">Loading reviews...</p>
        ) : (
          <AdminTable
            columns={["Customer","Product","Rating","Review","Status","Date","Actions"]}
            emptyTitle="No reviews found"
            rows={filtered.map((item) => (
              <tr key={item.id} className="border-b border-[#E5D8C8]">
                <td className="px-4 py-4 font-heading">{item.customer_name}</td>
                <td className="px-4 py-4 text-xs">{item.product_name}</td>
                <td className="px-4 py-4 text-sm">{item.rating}/5</td>
                <td className="max-w-xs px-4 py-4"><p className="line-clamp-2 text-xs leading-5">{item.comment}</p></td>
                <td className="px-4 py-4"><StatusBadge status={item.status.charAt(0) + item.status.slice(1).toLowerCase()} /></td>
                <td className="px-4 py-4 text-xs">{item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN") : "-"}</td>
                <td className="px-4 py-4"><div className="flex gap-1">
                  <button type="button" onClick={() => setSelected(item)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label="View review"><FiEye /></button>
                  <button type="button" onClick={() => updateStatus(item.id, "APPROVED")} className="flex h-9 w-9 items-center justify-center border border-[#C6D9C6] text-[#456B43]" aria-label="Approve review"><FiCheck /></button>
                  <button type="button" onClick={() => updateStatus(item.id, "REJECTED")} className="flex h-9 w-9 items-center justify-center border border-[#E6C7C2] text-[#9A5147]" aria-label="Reject review"><FiX /></button>
                  <button type="button" onClick={() => setDeleteId(item.id)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label="Delete review"><FiTrash2 /></button>
                </div></td>
              </tr>
            ))}
          />
        )}
      </div>
      <AdminModal open={Boolean(selected)} title="Review Details" onClose={() => setSelected(null)}>
        <div className="p-5 sm:p-6">
          {selected && (
            <>
              <div className="flex justify-between"><div><p className="font-heading text-xl">{selected.customer_name}</p><p className="mt-1 text-xs text-[#6B5A4E]">{selected.product_name}</p></div><StatusBadge status={selected.status.charAt(0) + selected.status.slice(1).toLowerCase()} /></div>
              <p className="mt-5 font-heading text-lg">{selected.title}</p>
              <p className="mt-2 text-sm leading-7 text-[#6B5A4E]">{selected.comment}</p>
              <p className="mt-4 text-sm font-bold text-[#C99524]">{selected.rating}/5</p>
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => updateStatus(selected.id, "REJECTED")} className="min-h-11 border border-[#E6C7C2] px-4 text-xs font-bold text-[#9A5147]">REJECT</button>
                <button type="button" onClick={() => updateStatus(selected.id, "APPROVED")} className="min-h-11 bg-[#456B43] px-4 text-xs font-bold text-white">APPROVE</button>
              </div>
            </>
          )}
        </div>
      </AdminModal>
      <ConfirmDialog open={Boolean(deleteId)} title="Delete review?" onCancel={() => setDeleteId(null)} onConfirm={remove} />
    </div>
  );
}
