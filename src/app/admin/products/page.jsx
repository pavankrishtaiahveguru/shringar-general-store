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
import AdminTable, { AdminSearch, StatusBadge } from "@/components/admin/common/AdminTable";
import { Field, Input, Select, Textarea } from "@/components/admin/common/AdminFormControls";
import { ApiError, apiRequest } from "@/lib/apiClient";
import VariantImageField from "@/components/admin/common/VariantImageField";
import VariantStockStatus from "@/components/product/VariantStockStatus";
import {
  createLocalImagePreview,
  saveVariantImages,
  uploadProductImages,
} from "@/lib/admin/imageUpload";
import {
  removeRowImage,
  restorePendingImages,
  rowStockItem,
  syncVariantImages,
  addRowImages,
  MAX_VARIANT_IMAGES,
  moveRowImage,
  rowImagesChanged,
  variantImageState,
} from "@/lib/admin/variantRows";
import {
  dimensionPayload,
  getShippingStatus,
  validateDimensions,
  validateVariantWeight,
} from "@/lib/admin/shipping";
import { getProductBadge } from "@/utils/productBadge";

const emptyProduct = {
  name: "",
  slug: "",
  sku: "",
  category_id: "",
  subcategory_id: "",
  nested_subcategory_id: "",
  description: "",
  price: "",
  original_price: "",
  weight: "",
  weight_unit: "g",
  package_length_cm: "",
  package_width_cm: "",
  package_height_cm: "",
  rapido_local_delivery_price: "",
  stock: 0,
  active: true,
  featured: false,
  popular: false,
  bestseller: false,
  is_new: false,
  sale: false,
  badges: [],
  images: [],
  variants: [],
};

function toVariantFormRow(variant, index, productPrice) {
  const hasVariantValue =
    typeof variant.size === "string" && variant.size.trim().length > 0;

  return {
    rowKey: variant.id || `saved-${index}`,
    id: variant.id,
    name: hasVariantValue ? variant.variant_name : "Variant",
    value: hasVariantValue ? variant.size : variant.variant_name || "",
    sku: variant.sku || "",
    price: String(variant.price ?? productPrice ?? ""),
    stock: String(variant.stock ?? 0),
    savedStock: variant.id ? Number(variant.stock ?? 0) : undefined,
    reservedStock: Number(variant.reserved_stock ?? 0),
    shipWeight: variant.weight == null ? "" : String(variant.weight),
    shipWeightUnit: variant.weight_unit || "g",
    shipLength: variant.package_length_cm == null ? "" : String(variant.package_length_cm),
    shipWidth: variant.package_width_cm == null ? "" : String(variant.package_width_cm),
    shipHeight: variant.package_height_cm == null ? "" : String(variant.package_height_cm),
    lowStockThreshold: variant.low_stock_threshold,
    ...variantImageState(variant),
    active: variant.active !== false,
    sourcePrice: variant.price ?? null,
    originalBasePrice: Number(productPrice ?? 0),
  };
}

function validateVariantRows(rows, productSku) {
  const errors = {};
  const values = new Map();
  const skus = new Map();
  const normalizedProductSku = productSku.trim().toUpperCase();

  for (const row of rows) {
    const rowErrors = {};
    const name = row.name.trim();
    const value = row.value.trim();
    const sku = row.sku.trim();
    const price = Number(row.price);
    const stock = Number(row.stock);

    if (!name) rowErrors.name = "Variant name is required.";
    if (name.length > 120) rowErrors.name = "Use 120 characters or fewer.";
    if (!value) rowErrors.value = "Variant value is required.";
    if (value.length > 40) rowErrors.value = "Use 40 characters or fewer.";
    if (row.price === "" || !Number.isFinite(price) || price < 0) {
      rowErrors.price = "Enter a valid non-negative price.";
    }
    if (
      row.stock === "" ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      rowErrors.stock = "Enter a whole number of zero or more.";
    }
    if (sku.length > 100) rowErrors.sku = "Use 100 characters or fewer.";
    if (sku && sku.toUpperCase() === normalizedProductSku) {
      rowErrors.sku = "Variant SKU must differ from the product SKU.";
    }

    const valueKey = value.toLocaleLowerCase();
    if (valueKey) {
      const previousRowKey = values.get(valueKey);
      if (previousRowKey) {
        rowErrors.value = "Variant values must be unique.";
        errors[previousRowKey] = {
          ...errors[previousRowKey],
          value: "Variant values must be unique.",
        };
      } else {
        values.set(valueKey, row.rowKey);
      }
    }

    const skuKey = sku.toLocaleUpperCase();
    if (skuKey) {
      const previousRowKey = skus.get(skuKey);
      if (previousRowKey) {
        rowErrors.sku = "Variant SKUs must be unique.";
        errors[previousRowKey] = {
          ...errors[previousRowKey],
          sku: "Variant SKUs must be unique.",
        };
      } else {
        skus.set(skuKey, row.rowKey);
      }
    }

    if (Object.keys(rowErrors).length) {
      errors[row.rowKey] = { ...errors[row.rowKey], ...rowErrors };
    }
  }

  return errors;
}

function toVariantPayload(row, displayOrder) {
  const inheritsProductPrice =
    row.id &&
    row.sourcePrice == null &&
    Number(row.price) === Number(row.originalBasePrice);

  return {
    id: row.id,
    variant_name: row.name.trim(),
    size: row.value.trim(),
    sku: row.sku.trim() || null,
    price: inheritsProductPrice ? null : Number(row.price),
    stock: Number(row.stock),
    ...(row.id && row.savedStock !== undefined
      ? { previous_stock: row.savedStock }
      : {}),
    active: row.active,
    display_order: displayOrder,
    // Blank = inherit the parent product's shipping information.
    ...variantShippingPayload(row),
  };
}

function variantShippingPayload(row) {
  const weight = String(row.shipWeight ?? "").trim();
  return {
    weight: weight === "" ? null : Number(weight),
    weight_unit: weight === "" ? null : row.shipWeightUnit || "g",
    ...dimensionPayload(row, [
      ["shipLength", "package_length_cm"],
      ["shipWidth", "package_width_cm"],
      ["shipHeight", "package_height_cm"],
    ]),
  };
}

function getErrorMessage(error, fallback) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 600) {
    return error.message;
  }
  return fallback;
}

function getVariantErrorsFromApi(error, rows) {
  if (!(error instanceof ApiError) || !Array.isArray(error.errors)) return {};

  const fieldMap = {
    variant_name: "name",
    size: "value",
    sku: "sku",
    price: "price",
    stock: "stock",
  };
  const errors = {};
  for (const item of error.errors) {
    const match = /^variants\.(\d+)\.(variant_name|size|sku|price|stock)$/.exec(
      item.field || "",
    );
    if (!match) continue;
    const row = rows[Number(match[1])];
    if (!row) continue;
    errors[row.rowKey] = {
      ...errors[row.rowKey],
      [fieldMap[match[2]]]: item.message,
    };
  }
  return errors;
}

export default function ProductsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [nestedSubcategories, setNestedSubcategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modal, setModal] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleteBlocker, setDeleteBlocker] = useState("");
  const [form, setForm] = useState(emptyProduct);
  const [variantErrors, setVariantErrors] = useState({});
  const [weightError, setWeightError] = useState("");
  const [dimensionError, setDimensionError] = useState("");
  const [rapidoPriceError, setRapidoPriceError] = useState("");
  const variantKeyRef = useRef(0);
  const [skuAvailability, setSkuAvailability] = useState({
    status: "idle",
    available: false,
    message: "",
  });
  const [selectedImages, setSelectedImages] = useState([]);
  const selectedImagesRef = useRef([]);
  const savingRef = useRef(false);
  const deletingRef = useRef(false);
  const [isRemovingImage, setIsRemovingImage] = useState(null);
  const normalizedSku = (form.sku || "").trim().toUpperCase();
  const skuExcludeId = modal === "edit" ? form.id || "" : "";
  const hasCurrentSkuAvailability =
    skuAvailability.sku === normalizedSku &&
    skuAvailability.excludeId === skuExcludeId;
  const displayedSkuStatus = hasCurrentSkuAvailability
    ? skuAvailability.status
    : /^[A-Z0-9]{5}$/.test(normalizedSku)
      ? "checking"
      : "invalid";

  useEffect(() => {
    if (!modal || !/^[A-Z0-9]{5}$/.test(normalizedSku)) return undefined;

    let active = true;
    const timer = window.setTimeout(async () => {
      setSkuAvailability({
        status: "checking",
        available: false,
        message: "",
        sku: normalizedSku,
        excludeId: skuExcludeId,
      });
      const params = new URLSearchParams({ sku: normalizedSku });
      if (skuExcludeId) params.set("exclude_id", skuExcludeId);

      try {
        const response = await apiRequest(
          `admin/products/sku-availability?${params.toString()}`,
        );
        if (!active) return;
        const available = response.data?.available === true;
        setSkuAvailability({
          status: available ? "available" : "taken",
          available,
          sku: normalizedSku,
          excludeId: skuExcludeId,
          message: available ? "SKU is available." : "This SKU is already in use.",
        });
      } catch (error) {
        if (!active) return;
        setSkuAvailability({
          status: "error",
          available: false,
          sku: normalizedSku,
          excludeId: skuExcludeId,
          message: getErrorMessage(error, "Unable to verify this SKU."),
        });
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [modal, normalizedSku, skuExcludeId]);

  useEffect(() => {
    return () => {
      for (const image of selectedImagesRef.current) {
        URL.revokeObjectURL(image.previewUrl);
      }
    };
  }, []);

  const replaceSelectedImages = (nextImages) => {
    const retainedUrls = new Set(nextImages.map((image) => image.previewUrl));
    for (const image of selectedImagesRef.current) {
      if (!retainedUrls.has(image.previewUrl)) {
        URL.revokeObjectURL(image.previewUrl);
      }
    }
    selectedImagesRef.current = nextImages;
    setSelectedImages(nextImages);
  };

  useEffect(() => {
    let active = true;
    const refreshProducts = async () => {
      try {
        const response = await apiRequest("admin/products");
        if (active) setItems(response.data.products);
      } catch (error) {
        if (active) toast.error(getErrorMessage(error, "Unable to load products."));
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refreshProducts();
    };
    Promise.all([
      apiRequest("admin/products"),
      apiRequest("admin/categories"),
      apiRequest("admin/subcategories"),
      apiRequest("admin/nested-subcategories"),
    ]).then(([products, categoryResponse, subcategoryResponse, nestedResponse]) => {
      if (!active) return;
      setItems(products.data.products);
      setCategories(categoryResponse.data.categories);
      setSubcategories(subcategoryResponse.data.subcategories);
      setNestedSubcategories(nestedResponse.data.nested_subcategories);
    }).catch((error) => {
      if (active) toast.error(getErrorMessage(error, "Unable to load products."));
    }).finally(() => {
      if (active) setIsLoading(false);
    });
    window.addEventListener("sgs-inventory-updated", refreshProducts);
    window.addEventListener("sgs-products-updated", refreshProducts);
    window.addEventListener("focus", refreshProducts);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      active = false;
      window.removeEventListener("sgs-inventory-updated", refreshProducts);
      window.removeEventListener("sgs-products-updated", refreshProducts);
      window.removeEventListener("focus", refreshProducts);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const filtered = useMemo(() => items.filter((item) => {
    const matchesSearch = `${item.name} ${item.sku || ""} ${item.category?.name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesCategory = !categoryFilter || item.category_id === categoryFilter;
    const matchesStatus = !statusFilter ||
      (statusFilter === "available" ? item.active : !item.active);
    return matchesSearch && matchesCategory && matchesStatus;
  }), [items, search, categoryFilter, statusFilter]);

  const variantPreviewsRef = useRef(new Set());
  const releaseVariantPreviews = () => {
    for (const url of variantPreviewsRef.current) URL.revokeObjectURL(url);
    variantPreviewsRef.current.clear();
  };
  useEffect(() => releaseVariantPreviews, []);

  const changeVariantRows = (change) => {
    setForm((current) => ({ ...current, variants: change(current.variants) }));
  };

  const selectVariantImages = (row, files) => {
    if (row.images.length + files.length > MAX_VARIANT_IMAGES) {
      toast.error(`A variant can have a maximum of ${MAX_VARIANT_IMAGES} images.`);
      return;
    }
    const added = [];
    try {
      for (const file of files) {
        added.push({ file, preview: createLocalImagePreview(file) });
      }
    } catch (error) {
      for (const image of added) URL.revokeObjectURL(image.preview);
      toast.error(error.message);
      return;
    }
    for (const image of added) variantPreviewsRef.current.add(image.preview);
    changeVariantRows((rows) => addRowImages(rows, row.rowKey, added));
  };

  const openAdd = () => {
    releaseVariantPreviews();
    replaceSelectedImages([]);
    setUploadStatus("");
    setVariantErrors({});
    setWeightError("");
    setDimensionError("");
    setRapidoPriceError("");
    setForm({
      ...emptyProduct,
      category_id: categories[0]?.id || "",
      subcategory_id: subcategories.find((item) => item.category_id === categories[0]?.id)?.id || "",
      nested_subcategory_id: "",
    });
    setModal("add");
  };

  const openEdit = (item) => {
    releaseVariantPreviews();
    replaceSelectedImages([]);
    setUploadStatus("");
    const formItem = { ...item };
    const productBadge = getProductBadge(item);
    const variants = (item.variants || [])
      .filter((variant) => variant.active !== false)
      .map((variant, index) =>
        toVariantFormRow(variant, index, item.price),
      );
    setVariantErrors({});
    setWeightError("");
    setDimensionError("");
    setRapidoPriceError("");
    setForm({
      ...emptyProduct,
      ...formItem,
      category_id: item.category_id,
      subcategory_id: item.subcategory_id || "",
      nested_subcategory_id: item.nested_subcategory_id || "",
      price: item.price,
      original_price: item.original_price ?? "",
      weight: item.weight ?? "",
      weight_unit: item.weight_unit || "g",
      package_length_cm: item.package_length_cm ?? "",
      package_width_cm: item.package_width_cm ?? "",
      package_height_cm: item.package_height_cm ?? "",
      rapido_local_delivery_price: item.rapido_local_delivery_price ?? "",
      stock: item.product_stock ?? item.stock ?? 0,
      savedStock: item.product_stock ?? item.stock ?? 0,
      active: item.active,
      images: item.images || [],
      variants,
      badges: productBadge ? [productBadge] : [],
      sale: Boolean(item.sale),
    });
    setModal("edit");
  };

  const closeModal = () => {
    if (savingRef.current || isSaving || isRemovingImage) return;
    setModal(null);
    replaceSelectedImages([]);
    releaseVariantPreviews();
    setUploadStatus("");
  };

  const addVariant = () => {
    const rowKey = `new-${variantKeyRef.current}`;
    variantKeyRef.current += 1;
    setForm((current) => ({
      ...current,
      variants: [
        ...current.variants,
        {
          rowKey,
          name: "",
          value: "",
          sku: "",
          price: "",
          stock: "0",
          shipWeight: "",
          shipWeightUnit: "g",
          shipLength: "",
          shipWidth: "",
          shipHeight: "",
          ...variantImageState(),
          active: true,
          sourcePrice: null,
          originalBasePrice: Number(current.price || 0),
        },
      ],
    }));
  };

  const updateVariantField = (rowKey, field, value) => {
    setVariantErrors((current) => {
      const next = Object.fromEntries(
        Object.entries(current).map(([key, errors]) => [
          key,
          { ...errors },
        ]),
      );
      const duplicateMessage =
        field === "value"
          ? "Variant values must be unique."
          : field === "sku"
            ? "Variant SKUs must be unique."
            : null;

      for (const [key, errors] of Object.entries(next)) {
        if (key === rowKey || duplicateMessage) {
          if (key === rowKey || errors[field] === duplicateMessage) {
            delete errors[field];
          }
        }
        if (!Object.keys(errors).length) delete next[key];
      }

      return next;
    });
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant) =>
        variant.rowKey === rowKey ? { ...variant, [field]: value } : variant,
      ),
    }));
  };

  const removeVariantRow = (rowKey) => {
    const remainingRows = form.variants.filter(
      (variant) => variant.rowKey !== rowKey,
    );
    setVariantErrors((current) =>
      Object.keys(current).length
        ? validateVariantRows(remainingRows, normalizedSku)
        : current,
    );
    setForm((current) => ({
      ...current,
      variants: current.variants.filter((variant) => variant.rowKey !== rowKey),
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (savingRef.current || isSaving || isRemovingImage) return;
    const weight = Number(form.weight);
    if (!Number.isFinite(weight) || weight <= 0) {
      setWeightError("Enter a product weight greater than zero.");
      toast.error("Enter a product weight greater than zero.");
      return;
    }
    if (!["g", "kg"].includes(form.weight_unit)) {
      setWeightError("Select a valid product weight unit.");
      toast.error("Select a valid product weight unit.");
      return;
    }
    setWeightError("");
    const dimensionIssue = validateDimensions([
      form.package_length_cm,
      form.package_width_cm,
      form.package_height_cm,
    ]);
    if (dimensionIssue) {
      setDimensionError(dimensionIssue);
      toast.error(dimensionIssue);
      return;
    }
    setDimensionError("");
    const variantShippingIssue = form.variants
      .map((row, index) => {
        const issue =
          validateVariantWeight(row.shipWeight, row.shipWeightUnit) ||
          validateDimensions([row.shipLength, row.shipWidth, row.shipHeight]);
        return issue ? `Variant ${index + 1}: ${issue}` : "";
      })
      .find(Boolean);
    if (variantShippingIssue) {
      toast.error(variantShippingIssue);
      return;
    }
    const rapidoPriceText = String(
      form.rapido_local_delivery_price ?? "",
    ).trim();
    const rapidoLocalDeliveryPrice =
      rapidoPriceText === "" ? null : Number(rapidoPriceText);
    if (
      rapidoPriceText !== "" &&
      (!/^\d+(?:\.\d{1,2})?$/.test(rapidoPriceText) ||
        !Number.isFinite(rapidoLocalDeliveryPrice) ||
        rapidoLocalDeliveryPrice < 0 ||
        rapidoLocalDeliveryPrice > 9999999999.99)
    ) {
      setRapidoPriceError("Enter a non-negative amount with up to two decimals.");
      toast.error("Enter a valid Rapido local delivery price.");
      return;
    }
    setRapidoPriceError("");
    if (!/^[A-Z0-9]{5}$/.test(normalizedSku)) {
      toast.error("SKU must contain exactly 5 letters or numbers.");
      return;
    }
    if (
      !hasCurrentSkuAvailability ||
      skuAvailability.status !== "available" ||
      !skuAvailability.available
    ) {
      toast.error(
        displayedSkuStatus === "taken"
          ? "Choose a unique SKU."
          : "Wait for the SKU availability check to finish.",
      );
      return;
    }
    if (!form.name.trim() || !form.category_id || Number(form.price) <= 0) {
      toast.error("Name, category and a valid price are required.");
      return;
    }

    if ((form.images?.length || 0) + selectedImages.length > 5) {
      toast.error("A product can have a maximum of 5 images.");
      return;
    }

    const nextVariantErrors = validateVariantRows(form.variants, normalizedSku);
    if (Object.keys(nextVariantErrors).length) {
      setVariantErrors(nextVariantErrors);
      return;
    }
    setVariantErrors({});
    const variants = form.variants.map(toVariantPayload);
    const selectedBadge = getProductBadge({ badges: form.badges });
    const isSale =
      Boolean(form.sale) ||
      (form.original_price !== "" &&
        Number(form.original_price) > Number(form.price));
    const badges = selectedBadge ? [selectedBadge] : [];

    const payload = {
      name: form.name.trim(),
      slug: form.slug?.trim() || "",
      sku: normalizedSku,
      category_id: form.category_id,
      subcategory_id: form.subcategory_id || null,
      nested_subcategory_id: form.subcategory_id
        ? form.nested_subcategory_id || null
        : null,
      description: form.description || null,
      price: Number(form.price),
      original_price: form.original_price === "" ? null : Number(form.original_price),
      weight,
      weight_unit: form.weight_unit,
      ...dimensionPayload(form, [
        ["package_length_cm", "package_length_cm"],
        ["package_width_cm", "package_width_cm"],
        ["package_height_cm", "package_height_cm"],
      ]),
      rapido_local_delivery_price: rapidoLocalDeliveryPrice,
      stock: Number(form.stock || 0),
      active: Boolean(form.active),
      featured: selectedBadge === "FEATURED",
      popular: selectedBadge === "POPULAR",
      bestseller: selectedBadge === "BESTSELLER",
      is_new: selectedBadge === "NEW",
      sale: isSale,
      badges,
      variants,
    };
    // An untouched quantity is not sent, so saving other fields cannot put back
    // units sold while the form was open.
    if (modal === "edit" && Number(form.stock || 0) === Number(form.savedStock)) {
      delete payload.stock;
    }

    savingRef.current = true;
    setIsSaving(true);
    setUploadStatus("Saving product...");
    try {
      const response = await apiRequest(
        modal === "edit" ? `admin/products/${form.id}` : "admin/products",
        { method: modal === "edit" ? "PUT" : "POST", body: payload },
      );
      let product = response.data.product;
      const savedVariants = product.variants || [];
      if (form.variants.some(rowImagesChanged)) {
        setUploadStatus("Saving variant images...");
      }
      const variantImages = await syncVariantImages({
        productId: product.id,
        rows: form.variants,
        savedVariants,
        save: saveVariantImages,
      });
      product = variantImages.product ?? product;

      let productImageError = null;
      if (selectedImages.length) {
        try {
          setUploadStatus("Uploading product images...");
          const imageResponse = await uploadProductImages(
            product.id,
            selectedImages.map((image) => image.file),
          );
          product = imageResponse.data.product;
        } catch (error) {
          productImageError = error;
        }
      }

      setItems((current) =>
        modal === "edit"
          ? current.map((item) => item.id === product.id ? product : item)
          : [...current, product],
      );

      if (productImageError || variantImages.failed.length) {
        if (!productImageError) replaceSelectedImages([]);
        setForm((current) => ({
          ...current,
          id: product.id,
          images: product.images || [],
          stock: product.product_stock ?? current.stock,
          savedStock: product.product_stock ?? current.savedStock,
          variants: restorePendingImages(
            (product.variants || [])
              .filter((variant) => variant.active !== false)
              .map((variant, index) =>
                toVariantFormRow(variant, index, product.price),
              ),
            variantImages.failed,
          ),
        }));
        setModal("edit");
        const failure = productImageError ?? variantImages.failed[0].error;
        toast.error(
          `Product saved, but some images could not be saved. ${getErrorMessage(
            failure,
            "Save the product again to retry.",
          )}`,
        );
        return;
      }
      replaceSelectedImages([]);
      releaseVariantPreviews();
      toast.success(modal === "edit" ? "Product updated successfully." : "Product created successfully.");
      setModal(null);
    } catch (error) {
      const serverVariantErrors = getVariantErrorsFromApi(error, form.variants);
      if (Object.keys(serverVariantErrors).length) {
        setVariantErrors(serverVariantErrors);
      }
      if (error instanceof ApiError && Array.isArray(error.errors)) {
        const weightIssue = error.errors.find((issue) =>
          ["weight", "weight_unit"].includes(issue.field),
        );
        if (weightIssue) setWeightError(weightIssue.message);
      }
      toast.error(getErrorMessage(error, "Unable to save the product."));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
      setUploadStatus("");
    }
  };

  const selectImages = (files) => {
    if ((form.images?.length || 0) + selectedImages.length + files.length > 5) {
      toast.error("A product can have a maximum of 5 images.");
      return;
    }

    const previews = [];
    try {
      for (const file of files) {
        previews.push({ file, previewUrl: createLocalImagePreview(file) });
      }
      replaceSelectedImages([...selectedImages, ...previews]);
    } catch (error) {
      for (const image of previews) URL.revokeObjectURL(image.previewUrl);
      toast.error(error.message);
    }
  };

  const removeProductImage = async (image) => {
    if (!form.id || !image?.id || isRemovingImage || isSaving) return;
    setIsRemovingImage(image.id);
    try {
      const response = await apiRequest(
        `admin/products/${form.id}/images/${image.id}`,
        { method: "DELETE" },
      );
      const product = response.data.product;
      setForm((current) => ({ ...current, images: product.images || [] }));
      setItems((current) =>
        current.map((item) => item.id === product.id ? product : item),
      );
      toast.success("Product image removed.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to remove the product image."));
    } finally {
      setIsRemovingImage(null);
    }
  };

  const remove = async () => {
    if (!deleteId || deletingRef.current || isDeleting) return;
    deletingRef.current = true;
    setIsDeleting(true);
    try {
      await apiRequest(`admin/products/${deleteId}`, { method: "DELETE" });
      setItems((current) => current.filter((item) => item.id !== deleteId));
      setDeleteId(null);
      setDeleteBlocker("");
      toast.success("Product deleted successfully.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setDeleteBlocker(error.message);
      } else {
        toast.error(
          error instanceof ApiError && error.message
            ? error.message
            : "Unable to delete the product.",
        );
      }
    } finally {
      deletingRef.current = false;
      setIsDeleting(false);
    }
  };

  const deactivateProduct = async () => {
    if (!deleteId || deletingRef.current || isDeleting) return;
    deletingRef.current = true;
    setIsDeleting(true);
    try {
      const response = await apiRequest(`admin/products/${deleteId}`, {
        method: "PUT",
        body: { active: false },
      });
      const product = response.data.product;
      setItems((current) =>
        current.map((item) => (item.id === product.id ? product : item)),
      );
      setDeleteId(null);
      setDeleteBlocker("");
      toast.success("Product deactivated. Its order and review history is preserved.");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to deactivate the product."));
    } finally {
      deletingRef.current = false;
      setIsDeleting(false);
    }
  };

  const closeDeleteDialog = () => {
    if (deletingRef.current || isDeleting) return;
    setDeleteId(null);
    setDeleteBlocker("");
  };

  const availableSubcategories = subcategories.filter(
    (item) => item.category_id === form.category_id,
  );
  const availableNestedSubcategories = nestedSubcategories.filter(
    (item) => item.subcategory_id === form.subcategory_id,
  );

  return (
    <div>
      <AdminBreadcrumbs title="Products" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">CATALOGUE</p>
          <h1 className="mt-1 font-heading text-3xl text-[#21130D] sm:text-4xl">Products</h1>
          <p className="mt-2 text-sm text-[#6B5A4E]">Manage your product catalogue and inventory.</p>
        </div>
        <button type="button" onClick={openAdd} disabled={isLoading} className="flex min-h-11 items-center gap-2 bg-[#21130D] px-4 text-[10px] font-bold tracking-[0.16em] text-[#FCF8F2] disabled:opacity-50">
          <FiPlus /> ADD PRODUCT
        </button>
      </div>
      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="flex flex-col gap-3 border-b border-[#E5D8C8] p-4 md:flex-row md:items-center">
          <AdminSearch value={search} onChange={setSearch} placeholder="Search products..." />
          <Select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="md:w-48">
            <option value="">All categories</option>
            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
          <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="md:w-36">
            <option value="">All status</option>
            <option value="available">Available</option>
            <option value="unavailable">Unavailable</option>
          </Select>
        </div>
        {isLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#6B5A4E]">Loading products...</p>
        ) : (
          <AdminTable
            columns={["Image", "Product", "SKU", "Category", "Price", "Stock", "Shipping", "Status", "Badge", "Actions"]}
            emptyTitle="No products found"
            emptyDescription="Try changing the filters or add a product."
            rows={filtered.map((item) => (
              <tr key={item.id} className="border-b border-[#E5D8C8] last:border-0">
                <td className="px-4 py-3">
                  <span className="relative block h-12 w-12 overflow-hidden bg-[#F5EBDD]">
                    {item.images?.[0]?.image_url && (
                      <Image src={item.images[0].image_url} alt="" fill sizes="48px" unoptimized className="object-cover" />
                    )}
                  </span>
                </td>
                <td className="px-4 py-3"><p className="max-w-48 font-heading text-base">{item.name}</p><p className="mt-1 text-xs text-[#9A8B7E]">{item.subcategory?.name || "-"}{item.nested_subcategory ? ` › ${item.nested_subcategory.name}` : ""}</p></td>
                <td className="px-4 py-3 text-xs">{item.sku || "-"}</td>
                <td className="px-4 py-3 text-xs">{item.category?.name || "-"}</td>
                <td className="px-4 py-3 text-sm font-bold">₹{Number(item.price).toLocaleString("en-IN")}</td>
                <td className="px-4 py-3 text-sm">{item.stock || 0}</td>
                <td className="px-4 py-3 text-xs">
                  {(() => {
                    const shipping = getShippingStatus(item);
                    return shipping.missingWeight ? (
                      <span className="inline-block bg-[#F6E4E0] px-2 py-0.5 font-semibold text-[#A65346]">
                        Weight missing
                      </span>
                    ) : (
                      <span>
                        {shipping.weightLabel}
                        {shipping.missingDimensions && (
                          <span className="block text-[#9A8B7E]">No dimensions</span>
                        )}
                      </span>
                    );
                  })()}
                </td>
                <td className="px-4 py-3"><StatusBadge status={item.active ? "Available" : "Unavailable"} /></td>
                <td className="px-4 py-3 text-xs">{getProductBadge(item) || "-"}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => openEdit(item)} aria-label={`Edit ${item.name}`} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#C99524]"><FiEdit2 /></button>
                    <button type="button" onClick={() => { setDeleteBlocker(""); setDeleteId(item.id); }} aria-label={`Delete ${item.name}`} className="flex h-9 w-9 items-center justify-center border border-[#E5D8C8] hover:text-[#A65346]"><FiTrash2 /></button>
                  </div>
                </td>
              </tr>
            ))}
          />
        )}
      </div>

      <AdminModal open={Boolean(modal)} title={modal === "edit" ? "Edit Product" : "Add Product"} description="Create or update catalogue information." onClose={closeModal} size="max-w-4xl">
        <form onSubmit={submit} className="p-5 sm:p-6">
          <fieldset disabled={isSaving} className="contents">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Product Name" required><Input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
            <Field label="Slug"><Input value={form.slug || ""} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="auto-generated" /></Field>
            <Field label="SKU" required>
              <Input
                required
                maxLength={5}
                pattern="[A-Za-z0-9]{5}"
                autoCapitalize="characters"
                value={form.sku || ""}
                onChange={(event) =>
                  setForm({ ...form, sku: event.target.value.toUpperCase() })
                }
                aria-describedby="product-sku-status"
              />
              <p
                id="product-sku-status"
                aria-live="polite"
                className={`mt-1 text-xs ${
                  displayedSkuStatus === "available"
                    ? "text-emerald-700"
                    : displayedSkuStatus === "taken" ||
                        displayedSkuStatus === "invalid" ||
                        displayedSkuStatus === "error"
                      ? "text-red-700"
                      : "text-[#6B5A4E]"
                }`}
              >
                {displayedSkuStatus === "checking"
                  ? "Checking SKU..."
                  : displayedSkuStatus === "invalid"
                    ? "Enter exactly 5 letters or numbers."
                    : hasCurrentSkuAvailability
                      ? skuAvailability.message
                      : ""}
              </p>
            </Field>
            <Field label="Category" required>
              <Select required value={form.category_id} onChange={(event) => setForm({ ...form, category_id: event.target.value, subcategory_id: "", nested_subcategory_id: "" })}>
                <option value="">Select category</option>
                {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </Select>
            </Field>
            <Field label="Subcategory">
              <Select value={form.subcategory_id || ""} onChange={(event) => setForm({ ...form, subcategory_id: event.target.value, nested_subcategory_id: "" })}>
                <option value="">Select subcategory</option>
                {availableSubcategories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </Select>
            </Field>
            {availableNestedSubcategories.length > 0 && (
              <Field label="Nested Subcategory (optional)">
                <Select value={form.nested_subcategory_id || ""} onChange={(event) => setForm({ ...form, nested_subcategory_id: event.target.value })}>
                  <option value="">None</option>
                  {availableNestedSubcategories.map((item) => <option key={item.id} value={item.id}>{item.name}{item.active ? "" : " (inactive)"}</option>)}
                </Select>
              </Field>
            )}
            <Field label="Product Badge">
              <Select value={getProductBadge({ badges: form.badges }) || ""} onChange={(event) => setForm((current) => ({ ...current, badges: event.target.value ? [event.target.value] : [] }))}>
                <option value="">No Badge</option>
                <option value="FEATURED">Featured</option>
                <option value="POPULAR">Popular</option>
                <option value="BESTSELLER">Bestseller</option>
                <option value="NEW">New</option>
              </Select>
            </Field>
            <Field label="Price" required><Input required type="number" min="0.01" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></Field>
            <Field label="Original Price"><Input type="number" min="0.01" step="0.01" value={form.original_price || ""} onChange={(event) => setForm({ ...form, original_price: event.target.value })} /></Field>
            <Field label="Rapido Local Delivery Price (₹)">
              <Input
                type="number"
                min="0"
                max="9999999999.99"
                step="0.01"
                value={form.rapido_local_delivery_price ?? ""}
                aria-invalid={Boolean(rapidoPriceError)}
                aria-describedby={
                  rapidoPriceError ? "product-rapido-price-error" : "product-rapido-price-help"
                }
                onChange={(event) => {
                  setForm((current) => ({
                    ...current,
                    rapido_local_delivery_price: event.target.value,
                  }));
                  setRapidoPriceError("");
                }}
              />
              <span
                id="product-rapido-price-help"
                className="mt-1 block text-xs text-[#9A8B7E]"
              >
                Per unit; blank disables Rapido for this product. Enter 0 for intentionally free local delivery.
              </span>
              {rapidoPriceError && (
                <p
                  id="product-rapido-price-error"
                  role="alert"
                  className="mt-1 text-xs text-red-700"
                >
                  {rapidoPriceError}
                </p>
              )}
            </Field>
            <div>
              <label htmlFor="product-weight" className="mb-2 block text-[9px] font-bold tracking-[0.16em] text-[#6B5A4E]">
                Product Weight *
              </label>
              <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
                <Input
                  id="product-weight"
                  required
                  type="number"
                  min="0"
                  step="any"
                  value={form.weight}
                  aria-invalid={Boolean(weightError)}
                  aria-describedby={weightError ? "product-weight-error" : undefined}
                  onInvalid={() =>
                    setWeightError("Enter a product weight greater than zero.")
                  }
                  onChange={(event) => {
                    setForm((current) => ({ ...current, weight: event.target.value }));
                    setWeightError("");
                  }}
                />
                <Select
                  id="product-weight-unit"
                  aria-label="Weight unit"
                  required
                  value={form.weight_unit}
                  aria-invalid={Boolean(weightError)}
                  aria-describedby={weightError ? "product-weight-error" : undefined}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      weight_unit: event.target.value,
                    }));
                    setWeightError("");
                  }}
                >
                  <option value="g">Grams (g)</option>
                  <option value="kg">Kilograms (kg)</option>
                </Select>
              </div>
              {weightError && (
                <p
                  id="product-weight-error"
                  role="alert"
                  className="mt-1 text-xs text-red-700"
                >
                  {weightError}
                </p>
              )}
            </div>
            <details
              className="col-span-full border border-[#E5D8C8] bg-[#FFFCF5] p-3"
              open={Boolean(
                form.package_length_cm || form.package_width_cm || form.package_height_cm || dimensionError,
              )}
            >
              <summary className="cursor-pointer text-[10px] font-bold tracking-[0.12em] text-[#6B5A4E]">
                SHIPPING INFORMATION · PACKAGE DIMENSIONS (OPTIONAL)
              </summary>
              <p className="mt-2 text-xs text-[#6B5A4E]">
                Used for volumetric weight. Enter length, width and height in
                centimetres together, or leave all three blank.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  ["package_length_cm", "Length (cm)"],
                  ["package_width_cm", "Width (cm)"],
                  ["package_height_cm", "Height (cm)"],
                ].map(([key, label]) => (
                  <Field key={key} label={label}>
                    <Input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={form[key]}
                      aria-invalid={Boolean(dimensionError)}
                      onChange={(event) => {
                        setForm((current) => ({ ...current, [key]: event.target.value }));
                        setDimensionError("");
                      }}
                    />
                  </Field>
                ))}
              </div>
              {dimensionError && (
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {dimensionError}
                </p>
              )}
            </details>
            <Field label="Stock">
              <Input
                type="number"
                min="0"
                step="1"
                value={form.stock || 0}
                onChange={(event) => setForm({ ...form, stock: event.target.value })}
              />
              {form.variants.length > 0 && (
                <span className="mt-1 block text-xs text-[#9A8B7E]">
                  Stock of the main product, the default option. Variant rows
                  track their own stock.
                </span>
              )}
            </Field>
            <Field label="Availability"><Select value={form.active ? "available" : "unavailable"} onChange={(event) => setForm((current) => ({ ...current, active: event.target.value === "available" }))}><option value="available">Available</option><option value="unavailable">Unavailable</option></Select></Field>
            <Field label="Description" className="md:col-span-2"><Textarea value={form.description || ""} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
            <ImageUpload
              label="Product Images (up to 5; JPG, PNG or WebP, max 5 MB each)"
              multiple
              maxImages={5}
              selectedImages={selectedImages}
              existingImages={(form.images || []).map((image) => ({
                id: image.id,
                src: image.image_url,
                alt: image.alt_text,
                is_primary: image.is_primary,
              }))}
              onSelectFiles={selectImages}
              onValidationError={(message) => toast.error(message)}
              onRemoveSelected={(index) =>
                replaceSelectedImages(
                  selectedImages.filter((_, imageIndex) => imageIndex !== index),
                )
              }
              onRemoveExisting={(image) =>
                removeProductImage(
                  (form.images || []).find((item) => item.id === image.id),
                )
              }
              isSaving={isSaving}
              isRemoving={Boolean(isRemovingImage)}
              removingId={isRemovingImage}
              uploadStatus={uploadStatus}
              helpText="Maximum size 5 MB per image. Existing image order and primary image are preserved."
              invalidTypeMessage="Only JPG, JPEG, PNG and WEBP images are allowed."
              invalidSizeMessage="Image size must not exceed 5 MB."
              maxImagesMessage="A product can have a maximum of 5 images."
              className="md:col-span-2"
            />
            <div className="border border-[#E5D8C8] bg-white p-4 md:col-span-2 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-[10px] font-bold tracking-[0.16em] text-[#6B5A4E]">
                    PRODUCT VARIANTS
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-[#9A8B7E]">
                    Add options such as Size or Color. Variant values are the
                    storefront selection labels. The main product above is
                    always the first option; do not add it again.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addVariant}
                  className="min-h-10 border border-[#C99524] px-3 text-[10px] font-bold tracking-[0.08em] text-[#765314] hover:bg-[#F6E8C9]"
                >
                  ADD ANOTHER VARIANT
                </button>
              </div>
              {form.variants.length === 0 ? (
                <p className="mt-4 border-t border-[#E5D8C8] pt-4 text-xs text-[#9A8B7E]">
                  No variants added.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {form.variants.map((variant, index) => {
                    const errors = variantErrors[variant.rowKey] || {};
                    return (
                      <div
                        key={variant.rowKey}
                        className="border-t border-[#E5D8C8] pt-4"
                      >
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <p className="text-xs font-bold text-[#21130D]">
                              Variant {index + 1}
                            </p>
                            {rowStockItem(variant) && (
                              <VariantStockStatus
                                item={rowStockItem(variant)}
                                audience="admin"
                              />
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeVariantRow(variant.rowKey)}
                            aria-label={`Remove variant ${index + 1}`}
                            className="min-h-9 px-2 text-xs font-bold text-[#A65346] hover:bg-[#F8ECE8]"
                          >
                            REMOVE
                          </button>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                          <Field label="Variant Name" required>
                            <Input
                              value={variant.name}
                              maxLength={120}
                              placeholder="e.g. Size"
                              aria-invalid={Boolean(errors.name)}
                              aria-describedby={
                                errors.name ? `${variant.rowKey}-name-error` : undefined
                              }
                              onChange={(event) =>
                                updateVariantField(
                                  variant.rowKey,
                                  "name",
                                  event.target.value,
                                )
                              }
                            />
                            {errors.name && (
                              <span
                                id={`${variant.rowKey}-name-error`}
                                role="alert"
                                className="mt-1 block text-xs text-red-700"
                              >
                                {errors.name}
                              </span>
                            )}
                          </Field>
                          <Field label="Variant Value" required>
                            <Input
                              value={variant.value}
                              maxLength={40}
                              placeholder="e.g. 2-4"
                              aria-invalid={Boolean(errors.value)}
                              aria-describedby={
                                errors.value ? `${variant.rowKey}-value-error` : undefined
                              }
                              onChange={(event) =>
                                updateVariantField(
                                  variant.rowKey,
                                  "value",
                                  event.target.value,
                                )
                              }
                            />
                            {errors.value && (
                              <span
                                id={`${variant.rowKey}-value-error`}
                                role="alert"
                                className="mt-1 block text-xs text-red-700"
                              >
                                {errors.value}
                              </span>
                            )}
                          </Field>
                          <Field label="Variant SKU (optional)">
                            <Input
                              value={variant.sku}
                              maxLength={100}
                              aria-invalid={Boolean(errors.sku)}
                              aria-describedby={
                                errors.sku ? `${variant.rowKey}-sku-error` : undefined
                              }
                              onChange={(event) =>
                                updateVariantField(
                                  variant.rowKey,
                                  "sku",
                                  event.target.value,
                                )
                              }
                            />
                            {errors.sku && (
                              <span
                                id={`${variant.rowKey}-sku-error`}
                                role="alert"
                                className="mt-1 block text-xs text-red-700"
                              >
                                {errors.sku}
                              </span>
                            )}
                          </Field>
                          <Field label="Price" required>
                            <Input
                              type="number"
                              step="any"
                              value={variant.price}
                              aria-invalid={Boolean(errors.price)}
                              aria-describedby={
                                errors.price ? `${variant.rowKey}-price-error` : undefined
                              }
                              onChange={(event) =>
                                updateVariantField(
                                  variant.rowKey,
                                  "price",
                                  event.target.value,
                                )
                              }
                            />
                            {errors.price && (
                              <span
                                id={`${variant.rowKey}-price-error`}
                                role="alert"
                                className="mt-1 block text-xs text-red-700"
                              >
                                {errors.price}
                              </span>
                            )}
                          </Field>
                          <Field label="Stock Quantity" required>
                            <Input
                              type="number"
                              step="any"
                              value={variant.stock}
                              aria-invalid={Boolean(errors.stock)}
                              aria-describedby={
                                errors.stock ? `${variant.rowKey}-stock-error` : undefined
                              }
                              onChange={(event) =>
                                updateVariantField(
                                  variant.rowKey,
                                  "stock",
                                  event.target.value,
                                )
                              }
                            />
                            {errors.stock && (
                              <span
                                id={`${variant.rowKey}-stock-error`}
                                role="alert"
                                className="mt-1 block text-xs text-red-700"
                              >
                                {errors.stock}
                              </span>
                            )}
                          </Field>
                        </div>
                        <details className="mt-3 border border-[#E5D8C8] bg-[#FFFCF5] p-3">
                          <summary className="cursor-pointer text-[10px] font-bold tracking-[0.12em] text-[#6B5A4E]">
                            VARIANT SHIPPING INFORMATION (OPTIONAL)
                          </summary>
                          <p className="mt-2 text-xs text-[#6B5A4E]">
                            Leave blank to use the product&apos;s weight and dimensions.
                          </p>
                          <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_7rem] lg:grid-cols-[minmax(0,1fr)_7rem_repeat(3,minmax(0,1fr))]">
                            <Field label="Weight">
                              <Input
                                type="number"
                                min="0"
                                step="any"
                                inputMode="decimal"
                                value={variant.shipWeight}
                                onChange={(event) =>
                                  updateVariantField(variant.rowKey, "shipWeight", event.target.value)
                                }
                              />
                            </Field>
                            <Field label="Unit">
                              <Select
                                aria-label={`Weight unit for variant ${index + 1}`}
                                value={variant.shipWeightUnit}
                                onChange={(event) =>
                                  updateVariantField(variant.rowKey, "shipWeightUnit", event.target.value)
                                }
                              >
                                <option value="g">g</option>
                                <option value="kg">kg</option>
                              </Select>
                            </Field>
                            {[
                              ["shipLength", "Length (cm)"],
                              ["shipWidth", "Width (cm)"],
                              ["shipHeight", "Height (cm)"],
                            ].map(([key, label]) => (
                              <Field key={key} label={label}>
                                <Input
                                  type="number"
                                  min="0"
                                  step="any"
                                  inputMode="decimal"
                                  value={variant[key]}
                                  onChange={(event) =>
                                    updateVariantField(variant.rowKey, key, event.target.value)
                                  }
                                />
                              </Field>
                            ))}
                          </div>
                        </details>
                        <div className="mt-3">
                          <VariantImageField
                            label={`Images for variant ${index + 1}`}
                            images={variant.images}
                            disabled={isSaving}
                            onSelect={(files) =>
                              selectVariantImages(variant, files)
                            }
                            onRemove={(position) =>
                              changeVariantRows((rows) =>
                                removeRowImage(rows, variant.rowKey, position),
                              )
                            }
                            onMove={(position, offset) =>
                              changeVariantRows((rows) =>
                                moveRowImage(rows, variant.rowKey, position, offset),
                              )
                            }
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          </fieldset>
          <div className="border-t border-[#E5D8C8] pt-5">
            <SaveProgress isSaving={isSaving} label="Saving product and uploading images" />
            <SaveActions
              className="mt-5 flex justify-end gap-3"
              isSaving={isSaving}
              saveLabel="SAVE PRODUCT"
              onCancel={closeModal}
              saveDisabled={
                Boolean(isRemovingImage) ||
                !hasCurrentSkuAvailability ||
                displayedSkuStatus !== "available"
              }
              cancelDisabled={Boolean(isRemovingImage)}
            />
          </div>
        </form>
      </AdminModal>
      <ConfirmDialog
        open={Boolean(deleteId)}
        title={deleteBlocker ? "Product cannot be deleted" : "Delete product?"}
        description={deleteBlocker || "Permanently delete this product and its images? If it has order or review history, it will be retained and can be deactivated."}
        confirmLabel={
          isDeleting
            ? deleteBlocker
              ? "Deactivating..."
              : "Deleting..."
            : deleteBlocker
              ? "Deactivate Product"
              : "Delete"
        }
        confirmVariant={deleteBlocker ? "primary" : "danger"}
        onCancel={closeDeleteDialog}
        onConfirm={deleteBlocker ? deactivateProduct : remove}
      />
    </div>
  );
}
