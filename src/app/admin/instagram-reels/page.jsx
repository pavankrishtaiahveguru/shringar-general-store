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
import { getReelPageUrl } from "@/lib/reelUrls";

function getErrorMessage(error, fallback) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 600 && error.status !== 500) {
    return error.message;
  }
  return fallback;
}

const MAX_VIDEO_MB = 25;
const VIDEO_TYPES = { ".mp4": "video/mp4", ".webm": "video/webm" };

function getVideoFileError(file) {
  const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  if (VIDEO_TYPES[extension] !== file.type) return "Video must be an MP4 or WebM file.";
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) return `Video must not exceed ${MAX_VIDEO_MB} MB.`;
  return null;
}

const blank = {
  reel_url: "",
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
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState("");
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

  useEffect(
    () => () => {
      if (videoPreview) URL.revokeObjectURL(videoPreview);
    },
    [videoPreview],
  );

  const filtered = useMemo(
    () =>
      items
        .filter((item) =>
          item.reel_url || ""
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
    setVideoFile(null);
    setVideoPreview("");
  };

  const startAdd = () => {
    setForm({ ...blank, position: items.length + 1 });
    setThumbnailFile(null);
    setThumbnailPreview("");
    setVideoFile(null);
    setVideoPreview("");
    setModal(true);
  };

  const startEdit = (item) => {
    setForm({ ...item });
    setThumbnailFile(null);
    setThumbnailPreview(item.thumbnail || "");
    setVideoFile(null);
    setVideoPreview("");
    setModal(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (isSaving) return;
    const reelUrl = getReelPageUrl((form.reel_url || "").trim());
    if (!reelUrl) {
      toast.error("Enter a valid Instagram Reel URL.");
      return;
    }
    if (!form.id && !videoFile) {
      toast.error("Upload the reel video.");
      return;
    }

    const payload = new FormData();
    payload.append("reel_url", reelUrl);
    payload.append("position", String(form.position || 1));
    payload.append("active", String(Boolean(form.active)));
    if (thumbnailFile) payload.append("thumbnail", thumbnailFile);
    if (videoFile) payload.append("video", videoFile);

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
        <div><p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">SOCIAL CONTENT</p><h1 className="mt-1 font-heading text-3xl sm:text-4xl">Instagram Reels</h1><p className="mt-2 text-sm text-[#6B5A4E]">Manage reel videos, links, thumbnails and display order.</p></div>
        <button type="button" onClick={startAdd} disabled={isLoading} className="flex min-h-11 items-center gap-2 bg-[#21130D] px-4 text-[10px] font-bold text-[#FCF8F2] disabled:opacity-50"><FiPlus /> ADD REEL</button>
      </div>
      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="border-b border-[#E5D8C8] p-4"><AdminSearch value={search} onChange={setSearch} placeholder="Search reels..." /></div>
        {isLoading ? <p className="px-4 py-12 text-center text-sm text-[#6B5A4E]">Loading reels...</p> : (
          <AdminTable columns={["URL","Video","Position","Status","Actions"]} emptyTitle="No reels available" rows={filtered.map((item) => (
            <tr key={item.id} className="border-b border-[#E5D8C8]">
              <td className="max-w-64 px-4 py-4"><p className="truncate text-xs">{item.reel_url}</p></td>
              <td className="px-4 py-4 text-xs">{item.video_url ? "Uploaded" : <span className="text-[#A65346]">Missing</span>}</td>
              <td className="px-4 py-4 text-sm">{item.position}</td>
              <td className="px-4 py-4"><StatusBadge status={item.active ? "Active" : "Inactive"} /></td>
              <td className="px-4 py-4"><div className="flex gap-1">
                <button type="button" onClick={() => setPreview(item)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label={`Preview reel ${item.position}`}><FiEye /></button>
                <button type="button" onClick={() => move(item,-1)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label="Move up"><FiArrowUp /></button>
                <button type="button" onClick={() => move(item,1)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label="Move down"><FiArrowDown /></button>
                <button type="button" onClick={() => startEdit(item)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label={`Edit reel ${item.position}`}><FiEdit2 /></button>
                <button type="button" onClick={() => toggleActive(item)} className="flex h-9 items-center border border-[#E5D8C8] px-3 text-xs">{item.active ? "DEACTIVATE" : "ACTIVATE"}</button>
                <button type="button" onClick={() => setDeleteId(item.id)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#A65346]" aria-label={`Delete reel ${item.position}`}><FiTrash2 /></button>
              </div></td>
            </tr>
          ))} />
        )}
      </div>
      <AdminModal open={modal} title={form.id ? "Edit Reel" : "Add Reel"} onClose={closeModal}>
        <form onSubmit={submit} className="p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Instagram Reel URL" required className="sm:col-span-2"><Input required value={form.reel_url || ""} onChange={(event) => setForm({ ...form, reel_url: event.target.value })} placeholder="https://www.instagram.com/reel/..." /></Field>
            <Field label={`Reel Video (MP4 or WebM, up to ${MAX_VIDEO_MB} MB)`} required={!form.id} className="sm:col-span-2">
              <Input type="file" required={!form.id && !videoFile} accept=".mp4,.webm,video/mp4,video/webm" onChange={(event) => {
                const file = event.target.files?.[0];
                const problem = file ? getVideoFileError(file) : null;
                if (problem) {
                  toast.error(problem);
                  event.target.value = "";
                }
                const chosen = file && !problem ? file : null;
                setVideoFile(chosen);
                setVideoPreview(chosen ? URL.createObjectURL(chosen) : "");
              }} />
              <p className="mt-2 text-xs text-[#6B5A4E]">
                {videoFile
                  ? `Selected: ${videoFile.name} (${(videoFile.size / 1024 / 1024).toFixed(1)} MB)`
                  : form.video_url
                    ? `Current video: ${form.video_url.split("/").pop()}. Choose a file only to replace it.`
                    : form.id
                      ? "This reel has no video yet."
                      : "Use a portrait (9:16) H.264 MP4."}
              </p>
              {(videoPreview || form.video_url) && <video src={videoPreview || form.video_url} muted controls playsInline preload="metadata" className="mt-3 aspect-[9/16] max-w-48 bg-[#21130D] object-cover" />}
            </Field>
            <Field label="Thumbnail (optional - JPG/JPEG/PNG/WebP)" className="sm:col-span-2">
              <Input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; setThumbnailFile(file); setThumbnailPreview(URL.createObjectURL(file)); }} />
              <p className="mt-2 text-xs text-[#6B5A4E]">Leave empty to use the video&apos;s first frame as the cover.</p>
              {thumbnailPreview && <div className="relative mt-3 aspect-[9/16] max-w-48 overflow-hidden"><Image src={thumbnailPreview} alt="Reel thumbnail preview" fill unoptimized sizes="192px" className="object-cover" /></div>}
            </Field>
            <Field label="Display Position"><Input type="number" min="1" value={form.position || 1} onChange={(event) => setForm({ ...form, position: Number(event.target.value) })} /></Field>
            <Toggle checked={Boolean(form.active)} onChange={(checked) => setForm({ ...form, active: checked })} label="Active" />
          </div>
          <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={closeModal} disabled={isSaving} className="min-h-11 border border-[#E5D8C8] px-4 text-xs font-bold">CANCEL</button><button type="submit" disabled={isSaving} className="min-h-11 bg-[#21130D] px-5 text-xs font-bold text-white disabled:opacity-50">{isSaving ? "SAVING..." : "SAVE REEL"}</button></div>
        </form>
      </AdminModal>
      <AdminModal open={Boolean(preview)} title="Instagram Reel Preview" onClose={() => setPreview(null)} size="max-w-md">
        <div className="p-5 sm:p-6">{preview && <div className="relative mx-auto aspect-[9/16] max-w-[280px] overflow-hidden bg-[#21130D] p-5 text-center text-[#FCF8F2]">{preview.thumbnail && <Image src={preview.thumbnail} alt="" fill unoptimized sizes="280px" className="object-cover" />}{preview.video_url ? <video src={preview.video_url} poster={preview.thumbnail || undefined} controls muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-[#21130D]/65" />}<div className={preview.video_url ? "absolute inset-x-0 top-3" : "relative"}>{!preview.video_url && <p className="mt-16 text-[9px] font-bold tracking-[0.22em] text-[#E7B83E]">NO VIDEO UPLOADED</p>}<a href={preview.reel_url} target="_blank" rel="noreferrer" className={`inline-block border border-[#E7B83E] px-4 py-3 text-xs font-bold ${preview.video_url ? "bg-[#21130D]/70" : "mt-8"}`}>OPEN ON INSTAGRAM</a></div></div>}</div>
      </AdminModal>
      <ConfirmDialog open={Boolean(deleteId)} title="Delete reel?" onCancel={() => setDeleteId(null)} onConfirm={remove} />
    </div>
  );
}
