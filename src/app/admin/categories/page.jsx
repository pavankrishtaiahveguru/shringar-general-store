"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import {
  FiArrowDown,
  FiArrowUp,
  FiEdit2,
  FiPower,
  FiPlus,
  FiTrash2,
} from "react-icons/fi";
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

function CategoryImage({ src, alt = "" }) {
  if (!src) {
    return <span aria-hidden="true" className="absolute inset-0 bg-[#F5EBDD]" />;
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="64px"
      unoptimized
      className="object-cover"
    />
  );
}

export default function CategoriesPage() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({});
  const [selectedImage, setSelectedImage] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRemovingImage, setIsRemovingImage] = useState(false);
  const [busyCategoryId, setBusyCategoryId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;
    apiRequest("admin/categories")
      .then((response) => {
        if (active) setItems(response.data.categories);
      })
      .catch((error) => {
        if (active) {
          toast.error(
            getErrorMessage(error, "Unable to load categories. Please try again."),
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

  useEffect(
    () => () => {
      if (selectedImage?.previewUrl) {
        URL.revokeObjectURL(selectedImage.previewUrl);
      }
    },
    [selectedImage],
  );

  const filtered = useMemo(
    () =>
      items.filter((item) =>
        `${item.name} ${item.slug}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [items, search],
  );

  const closeModal = () => {
    if (savingRef.current || isSaving || isRemovingImage) return;
    setModal(false);
    setSelectedImage(null);
  };

  const startAdd = () => {
    setForm({
      name: "",
      slug: "",
      description: "",
      display_order: items.length + 1,
      active: true,
      image: null,
    });
    setIsEditing(false);
    setSelectedImage(null);
    setModal(true);
  };

  const startEdit = (item) => {
    setForm({ ...item });
    setIsEditing(true);
    setSelectedImage(null);
    setModal(true);
  };

  const updateCategoryInList = (category) => {
    setItems((current) => {
      const exists = current.some((item) => item.id === category.id);
      const updated = exists
        ? current.map((item) => (item.id === category.id ? category : item))
        : [...current, category];
      return updated.sort((first, second) => first.display_order - second.display_order);
    });
  };

  const handleImageSelection = (files) => {
    const file = files[0];
    if (!file) return;
    setSelectedImage({
      file,
      previewUrl: URL.createObjectURL(file),
    });
  };

  const removeImage = async () => {
    if (!isEditing || !form.image || isRemovingImage) return;

    setIsRemovingImage(true);
    try {
      const response = await apiRequest(
        `admin/categories/${form.id}/image`,
        { method: "DELETE" },
      );
      updateCategoryInList(response.data.category);
      setForm((current) => ({ ...current, image: null }));
      toast.success("Category image removed successfully.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to remove the category image."));
    } finally {
      setIsRemovingImage(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (savingRef.current || isSaving || isRemovingImage) return;
    if (!form.name?.trim()) {
      toast.error("Category name is required.");
      return;
    }

    const payload = new FormData();
    payload.append("name", form.name.trim());
    payload.append("slug", form.slug || "");
    payload.append("description", form.description || "");
    payload.append("display_order", String(form.display_order ?? 0));
    payload.append("active", String(Boolean(form.active)));
    if (selectedImage) payload.append("image", selectedImage.file);

    savingRef.current = true;
    setIsSaving(true);
    try {
      const response = await apiRequest(
        isEditing ? `admin/categories/${form.id}` : "admin/categories",
        {
          method: isEditing ? "PUT" : "POST",
          body: payload,
        },
      );
      updateCategoryInList(response.data.category);
      toast.success(
        isEditing
          ? "Category updated successfully."
          : "Category created successfully.",
      );
      setModal(false);
      setSelectedImage(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to save the category."));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteId || isDeleting) return;
    setIsDeleting(true);
    try {
      await apiRequest(`admin/categories/${deleteId}`, { method: "DELETE" });
      setItems((current) => current.filter((item) => item.id !== deleteId));
      setDeleteId(null);
      toast.success("Category deleted successfully.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to delete the category."));
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleStatus = async (item) => {
    if (busyCategoryId) return;
    setBusyCategoryId(item.id);
    try {
      const response = await apiRequest(
        `admin/categories/${item.id}/status`,
        {
          method: "PATCH",
          body: { active: !item.active },
        },
      );
      updateCategoryInList(response.data.category);
      toast.success(
        response.data.category.active
          ? "Category activated."
          : "Category deactivated.",
      );
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update category status."));
    } finally {
      setBusyCategoryId(null);
    }
  };

  const changeOrder = async (item, direction) => {
    const displayOrder = item.display_order + direction;
    if (busyCategoryId || displayOrder < 0) return;
    setBusyCategoryId(item.id);
    try {
      const response = await apiRequest(
        `admin/categories/${item.id}/order`,
        {
          method: "PATCH",
          body: { display_order: displayOrder },
        },
      );
      updateCategoryInList(response.data.category);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update category order."));
    } finally {
      setBusyCategoryId(null);
    }
  };

  return (
    <div>
      <AdminBreadcrumbs title="Categories" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">
            CATALOGUE
          </p>
          <h1 className="mt-1 font-heading text-3xl text-[#21130D] sm:text-4xl">
            Categories
          </h1>
          <p className="mt-2 text-sm text-[#6B5A4E]">
            Manage storefront categories and ordering.
          </p>
        </div>
        <button
          type="button"
          onClick={startAdd}
          className="flex min-h-11 items-center gap-2 bg-[#21130D] px-4 text-[10px] font-bold tracking-[0.16em] text-[#FCF8F2]"
        >
          <FiPlus /> ADD CATEGORY
        </button>
      </div>

      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="border-b border-[#E5D8C8] p-4">
          <AdminSearch
            value={search}
            onChange={setSearch}
            placeholder="Search categories..."
          />
        </div>
        {isLoading ? (
          <p className="p-8 text-center text-sm text-[#6B5A4E]" role="status">
            Loading categories...
          </p>
        ) : (
          <AdminTable
            columns={["Image", "Category", "Slug", "Products", "Status", "Order", "Actions"]}
            emptyTitle="No categories found"
            rows={filtered.map((item) => (
              <tr key={item.id} className="border-b border-[#E5D8C8]">
                <td className="px-4 py-3">
                  <span className="relative block h-12 w-12 overflow-hidden">
                    <CategoryImage src={item.image} />
                  </span>
                </td>
                <td className="px-4 py-3">
                  <p className="font-heading text-base">{item.name}</p>
                  <p className="mt-1 max-w-xs truncate text-xs text-[#9A8B7E]">
                    {item.description}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs">{item.slug}</td>
                <td className="px-4 py-3 text-sm">{item.products_count}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleStatus(item)}
                    disabled={busyCategoryId === item.id}
                    aria-label={`${item.active ? "Deactivate" : "Activate"} ${item.name}`}
                  >
                    <StatusBadge status={item.active ? "Active" : "Inactive"} />
                  </button>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 text-sm">
                    <span>{item.display_order}</span>
                    <button
                      type="button"
                      onClick={() => changeOrder(item, -1)}
                      disabled={busyCategoryId === item.id || item.display_order <= 0}
                      aria-label={`Move ${item.name} up`}
                      className="text-[#6B5A4E] disabled:opacity-40"
                    >
                      <FiArrowUp />
                    </button>
                    <button
                      type="button"
                      onClick={() => changeOrder(item, 1)}
                      disabled={busyCategoryId === item.id}
                      aria-label={`Move ${item.name} down`}
                      className="text-[#6B5A4E] disabled:opacity-40"
                    >
                      <FiArrowDown />
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3">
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
                      onClick={() => toggleStatus(item)}
                      disabled={busyCategoryId === item.id}
                      className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#C99524]"
                      aria-label={`${item.active ? "Deactivate" : "Activate"} ${item.name}`}
                    >
                      <FiPower />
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
        title={isEditing ? "Edit Category" : "Add Category"}
        onClose={closeModal}
      >
        <form onSubmit={submit} className="p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category Name" required>
              <Input
                required
                maxLength={150}
                value={form.name || ""}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </Field>
            <Field label="Slug">
              <Input
                maxLength={180}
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
                  setForm({
                    ...form,
                    display_order: Number(event.target.value),
                  })
                }
              />
            </Field>
            <Field label="Status">
              <Select
                value={form.active ? "active" : "inactive"}
                onChange={(event) =>
                  setForm({ ...form, active: event.target.value === "active" })
                }
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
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
            <ImageUpload
              label="Category Image (JPG, JPEG, PNG or WEBP)"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              selectedImages={selectedImage ? [selectedImage] : []}
              existingImages={form.image ? [{ src: form.image }] : []}
              onSelectFiles={handleImageSelection}
              onValidationError={(message) => toast.error(message)}
              onRemoveSelected={() => setSelectedImage(null)}
              onRemoveExisting={removeImage}
              isSaving={isSaving}
              isRemoving={isRemovingImage}
              uploadStatus="Uploading image and saving category..."
              helpText="Maximum size 5 MB. New images replace the current one when saved."
              replacementText="The selected image replaces the current image when saved."
              invalidTypeMessage="Only JPG, JPEG, PNG and WEBP images are allowed."
              invalidSizeMessage="Image size must not exceed 5 MB."
            />
            <div className="sm:col-span-2">
              <Toggle
                checked={Boolean(form.active)}
                onChange={(active) => setForm({ ...form, active })}
                label="Visible in store"
              />
            </div>
          </div>
          <SaveProgress
            isSaving={isSaving}
            label={selectedImage ? "Uploading category image" : "Saving category"}
          />
          <SaveActions
            isSaving={isSaving}
            saveLabel="SAVE CATEGORY"
            onCancel={closeModal}
            saveDisabled={isRemovingImage}
            cancelDisabled={isRemovingImage}
          />
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete category?"
        onCancel={() => !isDeleting && setDeleteId(null)}
        onConfirm={remove}
      />
    </div>
  );
}
