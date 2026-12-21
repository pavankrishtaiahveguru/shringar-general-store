"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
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

function sortNested(items) {
  return [...items].sort(
    (first, second) =>
      first.category_name.localeCompare(second.category_name) ||
      first.subcategory_name.localeCompare(second.subcategory_name) ||
      first.display_order - second.display_order ||
      first.name.localeCompare(second.name),
  );
}

function Thumbnail({ src, name }) {
  return (
    <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E5D8C8] bg-[#F5EBDD]">
      {src && (
        <Image
          src={src}
          alt={`${name} image`}
          fill
          sizes="48px"
          unoptimized
          className="object-cover"
        />
      )}
    </span>
  );
}

export default function NestedSubcategoriesPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [subcategoryFilter, setSubcategoryFilter] = useState("");
  const [modal, setModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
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
      apiRequest("admin/nested-subcategories"),
      apiRequest("admin/categories"),
      apiRequest("admin/subcategories"),
    ])
      .then(([nestedResponse, categoryResponse, subcategoryResponse]) => {
        if (!active) return;
        setItems(nestedResponse.data.nested_subcategories);
        setCategories(categoryResponse.data.categories);
        setSubcategories(subcategoryResponse.data.subcategories);
      })
      .catch((error) => {
        if (active) {
          toast.error(
            getErrorMessage(
              error,
              "Unable to load nested subcategories. Please try again.",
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

  const filterSubcategories = useMemo(
    () =>
      categoryFilter
        ? subcategories.filter((item) => item.category_id === categoryFilter)
        : subcategories,
    [subcategories, categoryFilter],
  );

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchesSearch =
          `${item.name} ${item.category_name} ${item.subcategory_name} ${item.slug}`
            .toLowerCase()
            .includes(search.toLowerCase());
        return (
          matchesSearch &&
          (!categoryFilter || item.category_id === categoryFilter) &&
          (!subcategoryFilter || item.subcategory_id === subcategoryFilter)
        );
      }),
    [items, search, categoryFilter, subcategoryFilter],
  );

  // Dependent dropdown: only subcategories of the chosen main category.
  const formSubcategories = subcategories.filter(
    (item) => item.category_id === form.category_id,
  );

  const nextDisplayOrder = (subcategoryId) =>
    items
      .filter((item) => item.subcategory_id === subcategoryId)
      .reduce((max, item) => Math.max(max, item.display_order), 0) + 1;

  const startAdd = () => {
    if (!categories.length || !subcategories.length) {
      toast.error("Create a category and a subcategory first.");
      return;
    }
    const category =
      categories.find((item) => item.id === categoryFilter) ||
      categories.find((item) =>
        subcategories.some((sub) => sub.category_id === item.id),
      ) ||
      categories[0];
    const subcategory =
      subcategories.find(
        (item) =>
          item.id === subcategoryFilter && item.category_id === category.id,
      ) || subcategories.find((item) => item.category_id === category.id);
    setForm({
      category_id: category.id,
      subcategory_id: subcategory?.id || "",
      name: "",
      slug: "",
      description: "",
      image: "",
      active: true,
      display_order: subcategory ? nextDisplayOrder(subcategory.id) : 1,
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

  const changeCategory = (categoryId) => {
    // Changing the main category always resets the dependent subcategory.
    setForm({ ...form, category_id: categoryId, subcategory_id: "" });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (savingRef.current || isSaving) return;
    if (!form.name?.trim() || !form.category_id || !form.subcategory_id) {
      toast.error("Name, main category and subcategory are required.");
      return;
    }

    const payload = new FormData();
    payload.append("subcategory_id", form.subcategory_id);
    payload.append("name", form.name.trim());
    payload.append("slug", form.slug?.trim() || "");
    payload.append("description", form.description || "");
    payload.append("active", String(Boolean(form.active)));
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
          ? `admin/nested-subcategories/${form.id}`
          : "admin/nested-subcategories",
        { method: isEditing ? "PUT" : "POST", body: payload },
      );
      const saved = response.data.nested_subcategory;
      setItems((current) =>
        sortNested([...current.filter((item) => item.id !== saved.id), saved]),
      );
      toast.success(
        isEditing
          ? "Nested subcategory updated successfully."
          : "Nested subcategory created successfully.",
      );
      setSelectedImage(null);
      setRemoveImage(false);
      setModal(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save the nested subcategory."));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const chooseImage = (files) => {
    const file = files[0];
    if (!file) return;
    try {
      setSelectedImage({ file, previewUrl: createLocalImagePreview(file) });
      setRemoveImage(false);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const remove = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await apiRequest(`admin/nested-subcategories/${deleteTarget.id}`, {
        method: "DELETE",
      });
      setItems((current) =>
        current.filter((item) => item.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      toast.success("Nested subcategory deleted successfully.");
    } catch (error) {
      // A 409 explains that products must be reassigned first.
      toast.error(
        getErrorMessage(error, "Unable to delete the nested subcategory."),
      );
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <AdminBreadcrumbs title="Nested Subcategories" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">
            CATALOGUE
          </p>
          <h1 className="mt-1 font-heading text-3xl sm:text-4xl">
            Nested Subcategories
          </h1>
          <p className="mt-2 text-sm text-[#6B5A4E]">
            Organize products into styles beneath each subcategory.
          </p>
        </div>
        <button
          type="button"
          onClick={startAdd}
          disabled={isLoading}
          className="flex min-h-11 items-center gap-2 bg-[#21130D] px-4 text-[10px] font-bold text-[#FCF8F2] disabled:opacity-50"
        >
          <FiPlus /> ADD NESTED SUBCATEGORY
        </button>
      </div>

      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="flex flex-wrap gap-3 border-b border-[#E5D8C8] p-4">
          <AdminSearch
            value={search}
            onChange={setSearch}
            placeholder="Search nested subcategories..."
          />
          <Select
            aria-label="Filter by main category"
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value);
              setSubcategoryFilter("");
            }}
            className="md:max-w-xs"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by subcategory"
            value={subcategoryFilter}
            onChange={(event) => setSubcategoryFilter(event.target.value)}
            className="md:max-w-xs"
          >
            <option value="">All subcategories</option>
            {filterSubcategories.map((subcategory) => (
              <option key={subcategory.id} value={subcategory.id}>
                {subcategory.name}
              </option>
            ))}
          </Select>
        </div>
        {isLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#6B5A4E]">
            Loading nested subcategories...
          </p>
        ) : (
          <AdminTable
            columns={[
              "Nested Subcategory",
              "Category",
              "Subcategory",
              "Slug",
              "Status",
              "Order",
              "Actions",
            ]}
            emptyTitle="No nested subcategories found"
            rows={filtered.map((item) => (
              <tr key={item.id} className="border-b border-[#E5D8C8]">
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <Thumbnail src={item.image} name={item.name} />
                    <p className="font-heading text-base">{item.name}</p>
                  </div>
                </td>
                <td className="px-4 py-4 text-sm">{item.category_name}</td>
                <td className="px-4 py-4 text-sm">{item.subcategory_name}</td>
                <td className="px-4 py-4 text-xs">{item.slug}</td>
                <td className="px-4 py-4">
                  <StatusBadge status={item.active ? "Active" : "Inactive"} />
                </td>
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
                      onClick={() => setDeleteTarget(item)}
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
        title={isEditing ? "Edit Nested Subcategory" : "Add Nested Subcategory"}
        onClose={closeModal}
      >
        <form onSubmit={submit} className="p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Main Category" required>
              <Select
                required
                value={form.category_id || ""}
                onChange={(event) => changeCategory(event.target.value)}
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
            <Field label="Subcategory" required>
              <Select
                required
                value={form.subcategory_id || ""}
                onChange={(event) =>
                  setForm({ ...form, subcategory_id: event.target.value })
                }
              >
                <option value="" disabled>
                  {formSubcategories.length
                    ? "Select subcategory"
                    : "No subcategories in this category"}
                </option>
                {formSubcategories.map((subcategory) => (
                  <option key={subcategory.id} value={subcategory.id}>
                    {subcategory.name}
                  </option>
                ))}
              </Select>
            </Field>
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
                placeholder="Generated from the name if left empty"
                value={form.slug || ""}
                onChange={(event) =>
                  setForm({ ...form, slug: event.target.value })
                }
              />
            </Field>
            <Field label="Display Order">
              <Input
                type="number"
                min="0"
                step="1"
                value={form.display_order ?? 0}
                onChange={(event) =>
                  setForm({ ...form, display_order: event.target.value })
                }
              />
            </Field>
            <Toggle
              checked={Boolean(form.active)}
              onChange={(active) => setForm({ ...form, active })}
              label="Active"
            />
            <Field label="Description" className="sm:col-span-2">
              <Textarea
                maxLength={1000}
                value={form.description || ""}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
              />
            </Field>
            <ImageUpload
              label="Nested Subcategory Image (JPG, JPEG, PNG or WebP)"
              selectedImages={selectedImage ? [selectedImage] : []}
              existingImages={
                form.image && !removeImage ? [{ src: form.image }] : []
              }
              onSelectFiles={chooseImage}
              onValidationError={(message) => toast.error(message)}
              onRemoveSelected={() => setSelectedImage(null)}
              onRemoveExisting={() => setRemoveImage(true)}
              isSaving={isSaving}
              uploadStatus="Uploading image and saving nested subcategory..."
              helpText="Maximum size 5 MB. A selected image replaces the current one when saved."
              replacementText="The selected image replaces the current image when saved."
              emptyStatusText={
                removeImage ? "Current image will be removed when saved." : ""
              }
              invalidTypeMessage="Only JPG, JPEG, PNG and WEBP images are allowed."
              invalidSizeMessage="Image size must not exceed 5 MB."
            />
          </div>
          <SaveProgress isSaving={isSaving} label="Saving nested subcategory" />
          <SaveActions
            isSaving={isSaving}
            saveLabel="SAVE"
            onCancel={closeModal}
          />
        </form>
      </AdminModal>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete nested subcategory?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed. If products are assigned to it, deletion is blocked until they are reassigned.`
            : undefined
        }
        onCancel={() => {
          if (!isDeleting) setDeleteTarget(null);
        }}
        onConfirm={remove}
      />
    </div>
  );
}
