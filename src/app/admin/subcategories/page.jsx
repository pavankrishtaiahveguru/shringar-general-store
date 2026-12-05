"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { FiEdit2, FiPlus, FiTrash2 } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import ImageUpload from "@/components/admin/common/ImageUpload";
import AdminModal from "@/components/admin/common/AdminModal";
import ConfirmDialog from "@/components/admin/common/ConfirmDialog";
import SaveActions from "@/components/admin/common/SaveActions";
import SaveProgress from "@/components/admin/common/SaveProgress";
import AdminTable, {
  AdminSearch,
  StatusBadge,
} from "@/components/admin/common/AdminTable";
import {
  Field,
  Input,
  Select,
  Textarea,
  Toggle,
} from "@/components/admin/common/AdminFormControls";
import { ApiError, apiRequest } from "@/lib/apiClient";
import { createLocalImagePreview } from "@/lib/admin/imageUpload";

function getErrorMessage(error, fallback) {
  if (
    error instanceof ApiError &&
    error.status >= 400 &&
    error.status < 600 &&
    error.status !== 500
  ) {
    return error.message;
  }
  return fallback;
}

function sortSubcategories(items) {
  return [...items].sort(
    (first, second) =>
      first.category_name.localeCompare(second.category_name) ||
      first.display_order - second.display_order ||
      first.name.localeCompare(second.name),
  );
}

export default function SubcategoriesPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [modal, setModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({});
  const [selectedImage, setSelectedImage] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const savingRef = useRef(false);

  useEffect(
    () => () => {
      if (selectedImage?.previewUrl) {
        URL.revokeObjectURL(selectedImage.previewUrl);
      }
    },
    [selectedImage],
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest("admin/subcategories"),
      apiRequest("admin/categories"),
    ])
      .then(([subcategoryResponse, categoryResponse]) => {
        if (!active) return;
        setItems(subcategoryResponse.data.subcategories);
        setCategories(categoryResponse.data.categories);
      })
      .catch((error) => {
        if (active) {
          toast.error(
            getErrorMessage(
              error,
              "Unable to load subcategories. Please try again.",
            ),
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchesSearch = `${item.name} ${item.category_name} ${item.slug}`
          .toLowerCase()
          .includes(search.toLowerCase());
        return (
          matchesSearch &&
          (!categoryFilter || item.category_id === categoryFilter)
        );
      }),
    [items, search, categoryFilter],
  );

  const startAdd = () => {
    if (!categories.length) {
      toast.error("Create a category before adding a subcategory.");
      return;
    }

    const category = categories[0];
    const displayOrder =
      items
        .filter((item) => item.category_id === category.id)
        .reduce((max, item) => Math.max(max, item.display_order), 0) + 1;
    setForm({
      category_id: category.id,
      name: "",
      slug: "",
      description: "",
      image: "",
      active: true,
      is_sample_data: false,
      display_order: displayOrder,
    });
    setSelectedImage(null);
    setRemoveImage(false);
    setIsEditing(false);
    setModal(true);
  };

  const startEdit = (item) => {
    setForm({
      ...item,
      description: item.description || "",
      image: item.image || "",
    });
    setSelectedImage(null);
    setRemoveImage(false);
    setIsEditing(true);
    setModal(true);
  };

  const closeModal = () => {
    if (savingRef.current || isSaving) return;
    setModal(false);
    setSelectedImage(null);
    setRemoveImage(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (savingRef.current || isSaving) return;
    if (!form.name?.trim() || !form.category_id) {
      toast.error("Name and parent category are required.");
      return;
    }

    const payload = new FormData();
    payload.append("category_id", form.category_id);
    payload.append("name", form.name.trim());
    payload.append("slug", form.slug?.trim() || "");
    payload.append("description", form.description || "");
    payload.append("active", String(Boolean(form.active)));
    payload.append("is_sample_data", String(Boolean(form.is_sample_data)));
    payload.append("display_order", String(Number(form.display_order ?? 0)));
    if (selectedImage) {
      payload.append("image", selectedImage.file);
    } else if (removeImage) {
      payload.append("image", "");
    }

    savingRef.current = true;
    setIsSaving(true);
    try {
      const response = await apiRequest(
        isEditing
          ? `admin/subcategories/${form.id}`
          : "admin/subcategories",
        {
          method: isEditing ? "PUT" : "POST",
          body: payload,
        },
      );
      const subcategory = response.data.subcategory;
      setItems((current) =>
        sortSubcategories([
          ...current.filter((item) => item.id !== subcategory.id),
          subcategory,
        ]),
      );
      toast.success(
        isEditing
          ? "Subcategory updated successfully."
          : "Subcategory created successfully.",
      );
      setSelectedImage(null);
      setRemoveImage(false);
      setModal(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save the subcategory."));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const chooseImage = (files) => {
    const file = files[0];
    if (!file) return;
    try {
      setSelectedImage({
        file,
        previewUrl: createLocalImagePreview(file),
      });
      setRemoveImage(false);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const remove = async () => {
    if (!deleteId || isDeleting) return;
    setIsDeleting(true);
    try {
      await apiRequest(`admin/subcategories/${deleteId}`, {
        method: "DELETE",
      });
      setItems((current) => current.filter((item) => item.id !== deleteId));
      setDeleteId(null);
      toast.success("Subcategory deleted successfully.");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Unable to delete the subcategory."),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <AdminBreadcrumbs title="Subcategories" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">
            CATALOGUE
          </p>
          <h1 className="mt-1 font-heading text-3xl sm:text-4xl">
            Subcategories
          </h1>
          <p className="mt-2 text-sm text-[#6B5A4E]">
            Organize products beneath each category.
          </p>
        </div>
        <button
          type="button"
          onClick={startAdd}
          disabled={isLoading}
          className="flex min-h-11 items-center gap-2 bg-[#21130D] px-4 text-[10px] font-bold text-[#FCF8F2] disabled:opacity-50"
        >
          <FiPlus /> ADD SUBCATEGORY
        </button>
      </div>

      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="flex flex-wrap gap-3 border-b border-[#E5D8C8] p-4">
          <AdminSearch
            value={search}
            onChange={setSearch}
            placeholder="Search subcategories..."
          />
          <Select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="md:max-w-xs"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
        {isLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#6B5A4E]">
            Loading subcategories...
          </p>
        ) : (
          <AdminTable
            columns={[
              "Subcategory",
              "Parent",
              "Slug",
              "Status",
              "Record",
              "Order",
              "Actions",
            ]}
            emptyTitle="No subcategories found"
            rows={filtered.map((item) => (
              <tr key={item.id} className="border-b border-[#E5D8C8]">
                <td className="px-4 py-4">
                  <p className="font-heading text-base">{item.name}</p>
                </td>
                <td className="px-4 py-4 text-sm">{item.category_name}</td>
                <td className="px-4 py-4 text-xs">{item.slug}</td>
                <td className="px-4 py-4">
                  <StatusBadge status={item.active ? "Active" : "Inactive"} />
                </td>
                <td className="px-4 py-4 text-xs">{item.is_sample_data ? <span className="rounded-full bg-[#F6E8C9] px-2 py-1 text-[#765314]">Sample data</span> : "Business data"}</td>
                <td className="px-4 py-4 text-sm">{item.display_order}</td>
                <td className="px-4 py-4">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#C99524]"
                      aria-label={`Edit ${item.name}`}
                    >
                      <FiEdit2 />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(item.id)}
                      className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#A65346]"
                      aria-label={`Delete ${item.name}`}
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          />
        )}
      </div>

      <AdminModal
        open={modal}
        title={isEditing ? "Edit Subcategory" : "Add Subcategory"}
        onClose={closeModal}
      >
        <form onSubmit={submit} className="p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required>
              <Input
                required
                minLength={2}
                maxLength={120}
                value={form.name || ""}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </Field>
            <Field label="Slug">
              <Input
                maxLength={140}
                value={form.slug || ""}
                onChange={(event) =>
                  setForm({ ...form, slug: event.target.value })
                }
              />
            </Field>
            <Field label="Parent Category" required>
              <Select
                required
                value={form.category_id || ""}
                onChange={(event) =>
                  setForm({ ...form, category_id: event.target.value })
                }
              >
                <option value="" disabled>
                  Select category
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Display Order">
              <Input
                type="number"
                min="0"
                step="1"
                value={form.display_order ?? 0}
                onChange={(event) =>
                  setForm({
                    ...form,
                    display_order: event.target.value,
                  })
                }
              />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Textarea
                maxLength={1000}
                value={form.description || ""}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
              />
            </Field>
            <Toggle
              checked={Boolean(form.is_sample_data)}
              onChange={(is_sample_data) =>
                setForm({ ...form, is_sample_data })
              }
              label="Sample/demo data"
            />
            <ImageUpload
              label="Subcategory Image (JPG, JPEG, PNG or WebP)"
              selectedImages={selectedImage ? [selectedImage] : []}
              existingImages={
                form.image && !removeImage ? [{ src: form.image }] : []
              }
              onSelectFiles={chooseImage}
              onValidationError={(message) => toast.error(message)}
              onRemoveSelected={() => setSelectedImage(null)}
              onRemoveExisting={() => setRemoveImage(true)}
              isSaving={isSaving}
              uploadStatus="Uploading image and saving subcategory..."
              helpText="Maximum size 5 MB. A selected image replaces the current one when saved."
              replacementText="The selected image replaces the current image when saved."
              emptyStatusText={
                removeImage ? "Current image will be removed when saved." : ""
              }
              invalidTypeMessage="Only JPG, JPEG, PNG and WEBP images are allowed."
              invalidSizeMessage="Image size must not exceed 5 MB."
            />
            <Toggle
              checked={Boolean(form.active)}
              onChange={(active) => setForm({ ...form, active })}
              label="Active"
            />
          </div>
          <SaveProgress isSaving={isSaving} label="Saving subcategory" />
          <SaveActions
            isSaving={isSaving}
            saveLabel="SAVE"
            onCancel={closeModal}
          />
        </form>
      </AdminModal>
      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete subcategory?"
        onCancel={() => {
          if (!isDeleting) setDeleteId(null);
        }}
        onConfirm={remove}
      />
    </div>
  );
}
