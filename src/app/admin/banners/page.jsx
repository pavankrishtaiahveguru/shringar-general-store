"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { FiEdit2, FiPlus, FiTrash2, FiArrowUp, FiArrowDown } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import AdminModal from "@/components/admin/common/AdminModal";
import ConfirmDialog from "@/components/admin/common/ConfirmDialog";
import AdminTable, { AdminSearch, StatusBadge } from "@/components/admin/common/AdminTable";
import { Field, Input, Textarea, Toggle, Select } from "@/components/admin/common/AdminFormControls";
import { ApiError, apiRequest } from "@/lib/apiClient";

function getErrorMessage(error, fallback) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 600 && error.status !== 500) {
    return error.message;
  }
  return fallback;
}

const HOME_LIMIT = 6;
// Active and inactive category banners count together (enforced by the API too).
const CATEGORY_LIMIT = 4;
const CATEGORY_LIMIT_MESSAGE = `Maximum ${CATEGORY_LIMIT} banners are allowed for this category.`;

function firstFreePosition(rows, limit) {
  const used = new Set(rows.map((row) => row.position));
  for (let position = 1; position <= limit; position += 1) {
    if (!used.has(position)) return position;
  }
  return limit;
}

const blank = {
  type: "HOME",
  category_id: "",
  position: 1,
  eyebrow: "",
  title: "",
  highlight: "",
  description: "",
  alt_text: "",
  active: true,
};

export default function BannersPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedType, setSelectedType] = useState("HOME");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [preview, setPreview] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState(blank);
  const [desktopFile, setDesktopFile] = useState(null);
  const [mobileFile, setMobileFile] = useState(null);
  const [desktopPreview, setDesktopPreview] = useState("");
  const [mobilePreview, setMobilePreview] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const desktopRef = useRef(null);
  const mobileRef = useRef(null);
  const load = async () => {
    try {
      const [bannerResponse, categoryResponse] = await Promise.all([
        apiRequest("admin/banners"),
        apiRequest("admin/categories"),
      ]);
      setItems(bannerResponse.data.banners);
      setCategories(categoryResponse.data.categories);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to load banners."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest("admin/banners"),
      apiRequest("admin/categories"),
    ])
      .then(([bannerResponse, categoryResponse]) => {
        if (!active) return;
        setItems(bannerResponse.data.banners);
        setCategories(categoryResponse.data.categories);
      })
      .catch((error) => {
        if (active) toast.error(getErrorMessage(error, "Unable to load banners."));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => () => {
    if (desktopPreview?.startsWith("blob:")) URL.revokeObjectURL(desktopPreview);
    if (mobilePreview?.startsWith("blob:")) URL.revokeObjectURL(mobilePreview);
  }, [desktopPreview, mobilePreview]);

  const filtered = useMemo(
    () =>
      items
        .filter((item) =>
          selectedType === "HOME"
            ? item.type === "HOME"
            : item.type === "CATEGORY" && (!selectedCategory || item.category_id === selectedCategory),
        )
        .filter((item) => `${item.title || ""} ${item.category_name || ""}`.toLowerCase().includes(search.toLowerCase()))
        .sort((first, second) => first.position - second.position),
    [items, selectedType, selectedCategory, search],
  );

  // Counts come from the unfiltered list, so searching never changes them.
  const categoryBanners = (categoryId, excludeId = null) =>
    items.filter(
      (item) =>
        item.type === "CATEGORY" &&
        item.category_id === categoryId &&
        item.id !== excludeId,
    );
  const selectedCategoryCount =
    selectedType === "CATEGORY" && selectedCategory
      ? categoryBanners(selectedCategory).length
      : null;
  const homeCount = items.filter((item) => item.type === "HOME").length;
  const addBlocked =
    selectedCategoryCount !== null && selectedCategoryCount >= CATEGORY_LIMIT;
  // In the form the banner being edited does not count against itself, so
  // editing inside a full category stays possible, while moving a banner into
  // a full category (or adding to one) is blocked.
  const formCategoryCount =
    form.type === "CATEGORY" && form.category_id
      ? categoryBanners(form.category_id, form.id).length
      : null;
  const formBlocked =
    formCategoryCount !== null && formCategoryCount >= CATEGORY_LIMIT;

  const closeModal = () => {
    if (isSaving) return;
    setModal(false);
    setDesktopFile(null);
    setMobileFile(null);
    setDesktopPreview("");
    setMobilePreview("");
  };

  const startAdd = () => {
    if (selectedType === "HOME" && homeCount >= HOME_LIMIT) {
      toast.error("Homepage can have a maximum of 6 banners");
      return;
    }
    if (addBlocked) {
      toast.error(CATEGORY_LIMIT_MESSAGE);
      return;
    }
    const groupRows =
      selectedType === "HOME"
        ? items.filter((item) => item.type === "HOME")
        : selectedCategory
          ? categoryBanners(selectedCategory)
          : [];
    const newForm = {
      ...blank,
      type: selectedType,
      category_id: selectedType === "CATEGORY" ? selectedCategory : "",
      position: firstFreePosition(
        groupRows,
        selectedType === "HOME" ? HOME_LIMIT : CATEGORY_LIMIT,
      ),
    };
    setForm(newForm);
    setDesktopFile(null);
    setMobileFile(null);
    setDesktopPreview("");
    setMobilePreview("");
    setModal(true);
  };

  const startEdit = (item) => {
    const editForm = {
      id: item.id,
      type: item.type,
      category_id: item.category_id || "",
      position: item.position,
      eyebrow: item.eyebrow || "",
      title: item.title || "",
      highlight: item.highlight || "",
      description: item.description || "",
      alt_text: item.alt_text || "",
      active: item.active,
    };
    setForm(editForm);
    setDesktopFile(null);
    setMobileFile(null);
    setDesktopPreview(item.desktop_image || "");
    setMobilePreview(item.mobile_image || "");
    setModal(true);
  };

  const chooseFile = (type, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    if (type === "desktop") {
      setDesktopFile(file);
      setDesktopPreview(previewUrl);
    } else {
      setMobileFile(file);
      setMobilePreview(previewUrl);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (isSaving) return;
    if (form.type === "CATEGORY" && !form.category_id) {
      toast.error("Select a category.");
      return;
    }
    if (formBlocked) {
      toast.error(CATEGORY_LIMIT_MESSAGE);
      return;
    }
    if (!form.id && (!desktopFile || !mobileFile)) {
      toast.error("Desktop and mobile images are required.");
      return;
    }
    const payload = new FormData();
    payload.append("type", form.type);
    payload.append("position", String(form.position));
    payload.append("active", String(Boolean(form.active)));
    if (form.category_id) payload.append("category_id", form.category_id);
    payload.append("eyebrow", form.eyebrow || "");
    payload.append("title", form.title || "");
    payload.append("highlight", form.highlight || "");
    payload.append("description", form.description || "");
    payload.append("alt_text", form.alt_text || "");
    if (desktopFile) payload.append("desktop_image", desktopFile);
    if (mobileFile) payload.append("mobile_image", mobileFile);

    setIsSaving(true);
    try {
      await apiRequest(
        form.id ? `admin/banners/${form.id}` : "admin/banners",
        { method: form.id ? "PUT" : "POST", body: payload },
      );
      toast.success(form.id ? "Banner updated successfully" : "Banner created successfully");
      closeModal();
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save the banner."));
    } finally {
      setIsSaving(false);
    }
  };

  const move = async (item, direction) => {
    const target = item.position + direction;
    const limit = item.type === "HOME" ? HOME_LIMIT : CATEGORY_LIMIT;
    if (target < 1 || target > limit) return;
    const group = items
      .filter((row) => row.type === item.type && (item.type === "HOME" || row.category_id === item.category_id))
      .sort((first, second) => first.position - second.position);
    const index = group.findIndex((row) => row.id === item.id);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= group.length) return;
    [group[index], group[targetIndex]] = [group[targetIndex], group[index]];
    try {
      await apiRequest("admin/banners/reorder", {
        method: "PATCH",
        body: {
          type: item.type,
          category_id: item.type === "CATEGORY" ? item.category_id : null,
          items: group.map((row, index) => ({ id: row.id, position: index + 1 })),
        },
      });
      toast.success("Banner order updated");
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to reorder banners."));
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    try {
      await apiRequest(`admin/banners/${deleteId}`, { method: "DELETE" });
      setDeleteId(null);
      toast.success("Banner deleted");
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to delete the banner."));
    }
  };

  const toggleActive = async (item) => {
    try {
      await apiRequest(`admin/banners/${item.id}`, {
        method: "PUT",
        body: { active: !item.active },
      });
      toast.success(item.active ? "Banner deactivated" : "Banner activated");
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update banner status."));
    }
  };

  return (
    <div>
      <AdminBreadcrumbs title="Banners" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">HOMEPAGE &amp; CATEGORIES</p><h1 className="mt-1 font-heading text-3xl sm:text-4xl">Hero Banners</h1><p className="mt-2 text-sm text-[#6B5A4E]">Manage homepage slides and responsive category images.</p></div>
        <button type="button" onClick={startAdd} disabled={isLoading || addBlocked} title={addBlocked ? CATEGORY_LIMIT_MESSAGE : undefined} className="flex min-h-11 items-center gap-2 bg-[#21130D] px-4 text-[10px] font-bold text-[#FCF8F2] disabled:opacity-50"><FiPlus /> ADD BANNER</button>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Select value={selectedType} onChange={(event) => { setSelectedType(event.target.value); setSelectedCategory(""); }} className="md:w-44"><option value="HOME">Homepage</option><option value="CATEGORY">Category</option></Select>
        {selectedType === "CATEGORY" && (
          <Select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="md:w-64">
            <option value="">Select category</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </Select>
        )}
      </div>
      <div className="mt-4 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="flex items-center justify-between border-b border-[#E5D8C8] p-4">
          <AdminSearch value={search} onChange={setSearch} placeholder="Search banners..." />
          {selectedType === "HOME" ? (
            <p className="ml-4 text-xs text-[#6B5A4E]">{homeCount} / {HOME_LIMIT} banners</p>
          ) : selectedCategoryCount !== null ? (
            <p className={`ml-4 text-xs ${addBlocked ? "font-semibold text-[#A65346]" : "text-[#6B5A4E]"}`}>{selectedCategoryCount} / {CATEGORY_LIMIT} banners</p>
          ) : (
            <p className="ml-4 text-xs text-[#6B5A4E]">Select a category</p>
          )}
        </div>
        {addBlocked && (
          <p role="status" className="border-b border-[#E5D8C8] bg-[#F5EBDD] px-4 py-2 text-xs text-[#8F6410]">
            {CATEGORY_LIMIT_MESSAGE} Delete a banner to add another; existing banners can still be edited.
          </p>
        )}
        {isLoading ? <p className="px-4 py-12 text-center text-sm text-[#6B5A4E]">Loading banners...</p> : (
          <AdminTable columns={["Preview","Banner","Position","Status","Actions"]} emptyTitle="No banners available" rows={filtered.map((item) => (
            <tr key={item.id} className="border-b border-[#E5D8C8]">
              <td className="px-4 py-3"><button type="button" onClick={() => setPreview(item)} className="relative block h-16 w-28 overflow-hidden bg-[#F5EBDD]" aria-label={`Preview ${item.title || "banner"}`}><Image src={item.desktop_image || "/images/hero-bg.png"} alt="" fill unoptimized sizes="112px" className="object-cover" /></button></td>
              <td className="px-4 py-3"><p className="font-heading text-base">{item.title || item.category_name || "Banner"}</p><p className="mt-1 text-xs italic text-[#C99524]">{item.highlight}</p></td>
              <td className="px-4 py-3 text-sm">{item.position}</td>
              <td className="px-4 py-3"><StatusBadge status={item.status === "ACTIVE" ? "Active" : item.status === "INACTIVE" ? "Inactive" : item.status.charAt(0) + item.status.slice(1).toLowerCase()} /></td>
              <td className="px-4 py-3"><div className="flex gap-1"><button type="button" onClick={() => move(item,-1)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label="Move up"><FiArrowUp /></button><button type="button" onClick={() => move(item,1)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8]" aria-label="Move down"><FiArrowDown /></button><button type="button" onClick={() => startEdit(item)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#C99524]" aria-label="Edit banner"><FiEdit2 /></button><button type="button" onClick={() => toggleActive(item)} className="flex h-9 items-center border border-[#E5D8C8] px-3 text-xs">{item.active ? "DEACTIVATE" : "ACTIVATE"}</button><button type="button" onClick={() => setDeleteId(item.id)} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#A65346]" aria-label="Delete banner"><FiTrash2 /></button></div></td>
            </tr>
          ))} />
        )}
      </div>
      <AdminModal open={modal} title={form.id ? "Edit Banner" : "Add Banner"} onClose={closeModal} size="max-w-4xl">
        <form onSubmit={submit} className="p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Banner Type" required><Select value={form.type} onChange={(event) => {
              const type = event.target.value;
              const nextForm = {
                ...form,
                type,
                category_id: type === "CATEGORY" ? selectedCategory : "",
                position: 1,
              };
              setForm(nextForm);
            }}><option value="HOME">Homepage</option><option value="CATEGORY">Category</option></Select></Field>
            {form.type === "CATEGORY" && <Field label="Category" required><Select value={form.category_id} onChange={(event) => {
              const categoryId = event.target.value;
              const destination = categoryId ? categoryBanners(categoryId, form.id) : [];
              // Moving into another category: suggest a free slot there.
              setForm({ ...form, category_id: categoryId, position: destination.length ? firstFreePosition(destination, CATEGORY_LIMIT) : form.position });
            }}><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</Select>
              {formCategoryCount !== null && (
                <p role="status" className={`mt-2 text-xs ${formBlocked ? "font-semibold text-[#A65346]" : "text-[#6B5A4E]"}`}>
                  {formBlocked
                    ? `${CATEGORY_LIMIT_MESSAGE} (${formCategoryCount} / ${CATEGORY_LIMIT} banners)`
                    : `${categoryBanners(form.category_id).length} / ${CATEGORY_LIMIT} banners`}
                </p>
              )}
            </Field>}
            <Field label="Position" required><Input type="number" min="1" max={form.type === "HOME" ? HOME_LIMIT : CATEGORY_LIMIT} value={form.position} onChange={(event) => setForm({ ...form, position: Number(event.target.value) })} /></Field>
            <Field label="Eyebrow"><Input value={form.eyebrow || ""} onChange={(event) => setForm({ ...form, eyebrow: event.target.value })} /></Field>
            <Field label="Title"><Input value={form.title || ""} onChange={(event) => setForm({ ...form, title: event.target.value })} /></Field>
            <Field label="Highlighted Title"><Input value={form.highlight || ""} onChange={(event) => setForm({ ...form, highlight: event.target.value })} /></Field>
            <Field label="Description" className="sm:col-span-2"><Textarea value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
            <Field label="Desktop Image (JPG/JPEG/PNG/WebP)" className="sm:col-span-2"><Input ref={desktopRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(event) => chooseFile("desktop", event)} />{desktopPreview && <div className="relative mt-3 aspect-[16/7] overflow-hidden"><Image src={desktopPreview} alt="Desktop banner preview" fill unoptimized sizes="70vw" className="object-cover" /></div>}</Field>
            <Field label="Mobile Image (JPG/JPEG/PNG/WebP)" className="sm:col-span-2"><Input ref={mobileRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(event) => chooseFile("mobile", event)} />{mobilePreview && <div className="relative mt-3 aspect-[4/5] max-w-64 overflow-hidden"><Image src={mobilePreview} alt="Mobile banner preview" fill unoptimized sizes="256px" className="object-cover" /></div>}</Field>
            <Field label="Alt Text" className="sm:col-span-2"><Input value={form.alt_text || ""} onChange={(event) => setForm({ ...form, alt_text: event.target.value })} /></Field>
            <Toggle checked={Boolean(form.active)} onChange={(checked) => setForm({ ...form, active: checked })} label="Active" />
          </div>
          <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={closeModal} disabled={isSaving} className="min-h-11 border border-[#E5D8C8] px-4 text-xs font-bold">CANCEL</button><button type="submit" disabled={isSaving || formBlocked} className="min-h-11 bg-[#21130D] px-5 text-xs font-bold text-white disabled:opacity-50">{isSaving ? "SAVING..." : "SAVE BANNER"}</button></div>
        </form>
      </AdminModal>
      <AdminModal open={Boolean(preview)} title="Banner Preview" onClose={() => setPreview(null)} size="max-w-5xl"><div className="grid gap-5 p-5 md:grid-cols-[2fr_1fr]">{preview && <><div><p className="mb-2 text-[9px] font-bold text-[#C99524]">DESKTOP</p><div className="relative aspect-[16/7] overflow-hidden"><Image src={preview.desktop_image || "/images/hero-bg.png"} alt={preview.alt_text || preview.title || ""} fill unoptimized sizes="70vw" className="object-cover" /></div></div><div><p className="mb-2 text-[9px] font-bold text-[#C99524]">MOBILE</p><div className="relative mx-auto aspect-[4/5] max-w-64 overflow-hidden"><Image src={preview.mobile_image || preview.desktop_image || "/images/hero-bg.png"} alt={preview.alt_text || preview.title || ""} fill unoptimized sizes="256px" className="object-cover" /></div></div></>}</div></AdminModal>
      <ConfirmDialog open={Boolean(deleteId)} title="Delete banner?" onCancel={() => setDeleteId(null)} onConfirm={remove} />
    </div>
  );
}
