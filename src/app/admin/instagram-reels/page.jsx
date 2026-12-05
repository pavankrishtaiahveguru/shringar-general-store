"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { FiEdit2, FiPlus, FiTrash2, FiEye, FiArrowUp, FiArrowDown } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import AdminModal from "@/components/admin/common/AdminModal";
import ConfirmDialog from "@/components/admin/common/ConfirmDialog";
import AdminTable, { AdminSearch, StatusBadge } from "@/components/admin/common/AdminTable";
import { Field, Input, Toggle } from "@/components/admin/common/AdminFormControls";
import { ApiError, apiRequest } from "@/lib/apiClient";

function getErrorMessage(error, fallback) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 600 && error.status !== 500) {
    return error.message;
  }
  return fallback;
}

const blank = {
  title: "",
  reel_url: "",
  category: "",
  position: 1,
  active: true,
};

export default function ReelsPage() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [preview, setPreview] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState(blank);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    let active = true;
    apiRequest("admin/instagram-reels")
      .then((response) => {
        if (active) setItems(response.data.reels);
      })
      .catch((error) => {
        if (active) toast.error(getErrorMessage(error, "Unable to load reels."));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(
    () => () => {
      if (thumbnailPreview?.startsWith("blob:")) URL.revokeObjectURL(thumbnailPreview);
    },
    [thumbnailPreview],
  );

  const filtered = useMemo(
    () =>
      items
        .filter((item) =>
          `${item.title || ""} ${item.reel_url || ""}`
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .sort((first, second) => first.position - second.position),
    [items, search],
  );

  const closeModal = () => {
    if (isSaving) return;
    setModal(false);
    setThumbnailFile(null);
    setThumbnailPreview("");
  };

  const startAdd = () => {
    setForm({ ...blank, position: items.length + 1 });
    setThumbnailFile(null);
    setThumbnailPreview("");
    setModal(true);
  };

  const startEdit = (item) => {
    setForm({ ...item });
    setThumbnailFile(null);
    setThumbnailPreview(item.thumbnail || "");
    setModal(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (isSaving) return;
    if (!form.title?.trim()) {
      toast.error("Title is required.");
      return;
    }
    if (!/^https?:\/\/(www\.)?instagram\.com\/(?:reel|reels)\//i.test(form.reel_url || "")) {
      toast.error("Enter a valid Instagram Reel URL.");
      return;
    }
    if (!form.id && !thumbnailFile) {
      toast.error("Thumbnail image is required.");
      return;
    }

    const payload = new FormData();
    payload.append("title", form.title.trim());
    payload.append("reel_url", form.reel_url.trim());
    payload.append("category", form.category || "");
    payload.append("position", String(form.position || 1));
    payload.append("active", String(Boolean(form.active)));
    if (thumbnailFile) payload.append("thumbnail", thumbnailFile);

    setIsSaving(true);
    try {
      const response = await apiRequest(
        form.id ? `admin/instagram-reels/${form.id}` : "admin/instagram-reels",
        { method: form.id ? "PUT" : "POST", body: payload },
      );
      const reel = response.data.reel;
      setItems((current) =>
        form.id
          ? current.map((item) => item.id === reel.id ? reel : item)
          : [...current, reel],
      );
      toast.success(form.id ? "Reel updated successfully" : "Reel created successfully");
      closeModal();
      const refresh = await apiRequest("admin/instagram-reels");
      setItems(refresh.data.reels);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save the reel."));
    } finally {
      setIsSaving(false);
    }
  };

  const move = async (item, direction) => {
    const index = filtered.findIndex((row) => row.id === item.id);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= filtered.length) return;
    const reordered = [...filtered];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    try {
      await apiRequest("admin/instagram-reels/reorder", {
        method: "PATCH",
        body: {
          items: reordered.map((row, position) => ({
            id: row.id,
            position: position + 1,
          })),
        },
      });
      toast.success("Reel order updated successfully");
      const refresh = await apiRequest("admin/instagram-reels");
      setItems(refresh.data.reels);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to reorder reels."));
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    try {
      await apiRequest(`admin/instagram-reels/${deleteId}`, { method: "DELETE" });
      setDeleteId(null);
      toast.success("Reel deleted successfully");
      const refresh = await apiRequest("admin/instagram-reels");
      setItems(refresh.data.reels);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to delete the reel."));
    }
  };

  const toggleActive = async (item) => {
    try {
      await apiRequest(`admin/instagram-reels/${item.id}`, {
        method: "PUT",
        body: { active: !item.active },
      });
      toast.success(item.active ? "Reel deactivated" : "Reel activated");
      const refresh = await apiRequest("admin/instagram-reels");
      setItems(refresh.data.reels);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update reel status."));
    }
  };

  return (
    <div>
      <AdminBreadcrumbs title="Instagram Reels" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">SOCIAL CONTENT</p><h1 className="mt-1 font-heading text-3xl sm:text-4xl">Instagram Reels</h1><p className="mt-2 text-sm text-[#6B5A4E]">Manage reel links, thumbnails and display order.</p></div>
        <button type="button" onClick={startAdd} disabled={isLoading} className="flex min-h-11 items-center gap-2 bg-[#21130D] px-4 text-[10px] font-bold text-[#FCF8F2] disabled:opacity-50"><FiPlus /> ADD REEL</button>
      </div>
      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="border-b border-[#E5D8C8] p-4"><AdminSearch value={search} onChange={setSearch} placeholder="Search reels..." /></div>
        {isLoading ? <p className="px-4 py-12 text-center text-sm text-[#6B5A4E]">Loading reels...</p> : (
          <AdminTable columns={["Title","URL","Category","Position","Status","Actions"]} emptyTitle="No reels available" rows={filtered.map((item) => (
            <tr key={item.id} className="border-b border-[#E5D8C8]">
              <td className="px-4 py-4"><p className="font-heading">{item.title}</p></td>
              <td className="max-w-64 px-4 py-4"><p className="truncate text-xs">{item.reel_url}</p></td>
              <td className="px-4 py-4 text-xs">{item.category || "-"}</td>
              <td className="px-4 py-4 text-sm">{item.position}</td>
              <td className="px-4 py-4"><StatusBadge status={item.active ? "Active" : "Inactive"} /></td>
              <td className="px-4 py-4"><div className="flex gap-1">
                <button type="button" onClick={() => setPreview(item)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label={`Preview ${item.title}`}><FiEye /></button>
                <button type="button" onClick={() => move(item,-1)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label="Move up"><FiArrowUp /></button>
                <button type="button" onClick={() => move(item,1)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label="Move down"><FiArrowDown /></button>
                <button type="button" onClick={() => startEdit(item)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label={`Edit ${item.title}`}><FiEdit2 /></button>
                <button type="button" onClick={() => toggleActive(item)} className="flex h-9 items-center border border-[#E5D8C8] px-3 text-xs">{item.active ? "DEACTIVATE" : "ACTIVATE"}</button>
                <button type="button" onClick={() => setDeleteId(item.id)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#A65346]" aria-label={`Delete ${item.title}`}><FiTrash2 /></button>
              </div></td>
            </tr>
          ))} />
        )}
      </div>
      <AdminModal open={modal} title={form.id ? "Edit Reel" : "Add Reel"} onClose={closeModal}>
        <form onSubmit={submit} className="p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" required><Input required value={form.title || ""} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
            <Field label="Category"><Input value={form.category || ""} onChange={(event) => setForm({ ...form, category: event.target.value })} /></Field>
            <Field label="Instagram Reel URL" required className="sm:col-span-2"><Input required value={form.reel_url || ""} onChange={(event) => setForm({ ...form, reel_url: event.target.value })} placeholder="https://www.instagram.com/reel/..." /></Field>
            <Field label="Thumbnail (JPG/JPEG/PNG/WebP)" className="sm:col-span-2">
              <Input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; setThumbnailFile(file); setThumbnailPreview(URL.createObjectURL(file)); }} />
              {thumbnailPreview && <div className="relative mt-3 aspect-[9/16] max-w-48 overflow-hidden"><Image src={thumbnailPreview} alt="Reel thumbnail preview" fill unoptimized sizes="192px" className="object-cover" /></div>}
            </Field>
            <Field label="Display Position"><Input type="number" min="1" value={form.position || 1} onChange={(event) => setForm({ ...form, position: Number(event.target.value) })} /></Field>
            <Toggle checked={Boolean(form.active)} onChange={(checked) => setForm({ ...form, active: checked })} label="Active" />
          </div>
          <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={closeModal} disabled={isSaving} className="min-h-11 border border-[#E5D8C8] px-4 text-xs font-bold">CANCEL</button><button type="submit" disabled={isSaving} className="min-h-11 bg-[#21130D] px-5 text-xs font-bold text-white disabled:opacity-50">{isSaving ? "SAVING..." : "SAVE REEL"}</button></div>
        </form>
      </AdminModal>
      <AdminModal open={Boolean(preview)} title="Instagram Reel Preview" onClose={() => setPreview(null)} size="max-w-md">
        <div className="p-5 sm:p-6">{preview && <div className="relative mx-auto aspect-[9/16] max-w-[280px] overflow-hidden bg-[#21130D] p-5 text-center text-[#FCF8F2]">{preview.thumbnail && <Image src={preview.thumbnail} alt="" fill unoptimized sizes="280px" className="object-cover" />}<div className="absolute inset-0 bg-[#21130D]/65" /><div className="relative"><p className="mt-16 text-[9px] font-bold tracking-[0.22em] text-[#E7B83E]">INSTAGRAM REEL</p><p className="mt-4 font-heading text-2xl">{preview.title}</p><a href={preview.reel_url} target="_blank" rel="noreferrer" className="mt-8 inline-block border border-[#E7B83E] px-4 py-3 text-xs font-bold">OPEN ON INSTAGRAM</a></div></div>}</div>
      </AdminModal>
      <ConfirmDialog open={Boolean(deleteId)} title="Delete reel?" onCancel={() => setDeleteId(null)} onConfirm={remove} />
    </div>
  );
}
