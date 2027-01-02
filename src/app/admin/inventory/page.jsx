"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FiEdit3 } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import AdminModal from "@/components/admin/common/AdminModal";
import AdminTable, { AdminSearch, StatusBadge } from "@/components/admin/common/AdminTable";
import { Field, Input, Select, Textarea } from "@/components/admin/common/AdminFormControls";
import VariantStockStatus from "@/components/product/VariantStockStatus";
import { ApiError, apiRequest } from "@/lib/apiClient";

function getErrorMessage(error, fallback) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 600 && error.status !== 500) {
    return error.message;
  }
  return fallback;
}

function getStatus(item, threshold) {
  const availableStock = Number(item.available_stock ?? item.stock ?? 0);
  if (!availableStock) return "Out of Stock";
  if (availableStock <= threshold) return "Low Stock";
  return "In Stock";
}

export default function InventoryPage() {
  const [threshold, setThreshold] = useState(10);
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isApplying, setIsApplying] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [adjusting, setAdjusting] = useState(null);
  const [stockForm, setStockForm] = useState({
    quantity: 1,
    type: "Add",
    reason: "",
    variant_id: "",
  });

  const loadInventory = useCallback(async () => {
    try {
      const response = await apiRequest("admin/inventory");
      setItems(response.data.inventory);
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to load inventory."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") loadInventory();
    };
    void Promise.resolve().then(loadInventory);
    window.addEventListener("sgs-inventory-updated", loadInventory);
    window.addEventListener("focus", loadInventory);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("sgs-inventory-updated", loadInventory);
      window.removeEventListener("focus", loadInventory);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [loadInventory]);

  const getSelectedStock = (item, variantId) => {
    if (!variantId) return Number(item.product_stock || 0);
    return Number(item.variants.find((variant) => variant.id === variantId)?.stock || 0);
  };

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matches = `${item.name} ${item.sku || ""}`
          .toLowerCase()
          .includes(search.toLowerCase());
        return matches && (!filter || getStatus(item, threshold) === filter);
      }),
    [items, search, filter, threshold],
  );

  const adjust = async (event) => {
    event.preventDefault();
    if (isApplying) return;
    const quantity = Number(stockForm.quantity);
    if (!Number.isInteger(quantity) || quantity < 0) {
      toast.error("Enter a valid quantity.");
      return;
    }

    const typeMap = {
      Add: "add",
      Remove: "remove",
      "Set Exact Quantity": "set",
    };

    setIsApplying(true);
    try {
      await apiRequest("admin/inventory/adjust", {
        method: "PATCH",
        body: {
          product_id: adjusting.product_id,
          variant_id: stockForm.variant_id || null,
          type: typeMap[stockForm.type],
          quantity,
          reason: stockForm.reason,
        },
      });
      toast.success("Stock updated successfully");
      setAdjusting(null);
      await loadInventory();
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to update stock"));
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div>
      <AdminBreadcrumbs title="Inventory" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">STOCK CONTROL</p>
          <h1 className="mt-1 font-heading text-3xl sm:text-4xl">Inventory</h1>
          <p className="mt-2 text-sm text-[#6B5A4E]">Track stock levels and adjustments.</p>
        </div>
        <label className="text-xs font-semibold text-[#6B5A4E]">
          Low-stock threshold
          <Input type="number" min="0" value={threshold} onChange={(event) => setThreshold(Number(event.target.value))} className="ml-2 inline-block w-20" />
        </label>
      </div>
      <div className="mt-6 border border-[#E5D8C8] bg-[#FCF8F2]">
        <div className="flex flex-col gap-3 border-b border-[#E5D8C8] p-4 md:flex-row">
          <AdminSearch value={search} onChange={setSearch} placeholder="Search inventory..." />
          <Select value={filter} onChange={(event) => setFilter(event.target.value)} className="md:w-44">
            <option value="">All statuses</option><option>In Stock</option><option>Low Stock</option><option>Out of Stock</option>
          </Select>
        </div>
        {isLoading ? (
          <p className="px-4 py-12 text-center text-sm text-[#6B5A4E]">Loading inventory...</p>
        ) : (
          <AdminTable
            columns={["Product", "SKU", "Variant", "Catalog", "Current Stock", "Reserved", "Available", "Status", "Updated", "Action"]}
            emptyTitle="No inventory records"
            rows={filtered.map((item) => (
              <tr key={item.product_id} className="border-b border-[#E5D8C8]">
                <td className="px-4 py-4"><p className="max-w-48 font-heading">{item.name}</p></td>
                <td className="px-4 py-4 text-xs">{item.sku || "-"}</td>
                <td className="px-4 py-4 text-xs">{item.variants?.length ? `${item.variants.length} variant(s)` : "-"}</td>
                <td className="px-4 py-4"><StatusBadge status={item.active ? "Active" : "Inactive"} /></td>
                <td className="px-4 py-4 text-sm font-bold">{item.stock}</td>
                <td className="px-4 py-4 text-sm">{item.reserved_stock || 0}</td>
                <td className="px-4 py-4 text-sm">{item.available_stock ?? item.stock}</td>
                <td className="px-4 py-4"><StatusBadge status={getStatus(item, threshold)} /></td>
                <td className="px-4 py-4 text-xs">{item.updated_at ? new Date(item.updated_at).toLocaleDateString("en-IN") : "-"}</td>
                <td className="px-4 py-4">
                  <button type="button" onClick={() => {
                    setAdjusting(item);
                    setStockForm({
                      quantity: 1,
                      type: "Add",
                      reason: "",
                      variant_id: "",
                    });
                  }} className="flex h-9 items-center gap-2 border border-[#E5D8C8] px-3 text-xs hover:border-[#C99524]"><FiEdit3 /> ADJUST</button>
                </td>
              </tr>
            ))}
          />
        )}
      </div>
      <AdminModal open={Boolean(adjusting)} title={`Adjust Stock — ${adjusting?.name || ""}`} onClose={() => { if (!isApplying) setAdjusting(null); }}>
        <form onSubmit={adjust} className="p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {adjusting?.variants?.length > 0 && (
              <Field label="Variant" className="sm:col-span-2">
                <Select value={stockForm.variant_id} onChange={(event) => setStockForm({ ...stockForm, variant_id: event.target.value })}>
                  <option value="">Main product (Stock: {adjusting.product_stock})</option>
                  {adjusting.variants.map((variant) => (
                    <option key={variant.id} value={variant.id}>{variant.variant_name}{variant.size ? ` — ${variant.size}` : ""} (Stock: {variant.stock})</option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Adjustment Type">
              <Select value={stockForm.type} onChange={(event) => setStockForm({ ...stockForm, type: event.target.value })}><option>Add</option><option>Remove</option><option>Set Exact Quantity</option></Select>
            </Field>
            <Field label="Quantity"><Input type="number" min="0" value={stockForm.quantity} onChange={(event) => setStockForm({ ...stockForm, quantity: event.target.value })} /></Field>
            {adjusting && (
              <p className="text-xs text-[#6B5A4E] sm:col-span-2">
                Current stock: {getSelectedStock(adjusting, stockForm.variant_id)}
              </p>
            )}
            {adjusting?.variants
              ?.filter((variant) => variant.id === stockForm.variant_id)
              .map((variant) => (
                <VariantStockStatus
                  key={variant.id}
                  item={variant}
                  audience="admin"
                  className="sm:col-span-2"
                />
              ))}
            <Field label="Reason" className="sm:col-span-2"><Textarea value={stockForm.reason} onChange={(event) => setStockForm({ ...stockForm, reason: event.target.value })} /></Field>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => setAdjusting(null)} disabled={isApplying} className="min-h-11 border border-[#E5D8C8] px-4 text-xs font-bold disabled:opacity-50">CANCEL</button>
            <button type="submit" disabled={isApplying} className="min-h-11 bg-[#21130D] px-5 text-xs font-bold text-white disabled:opacity-50">{isApplying ? "APPLYING..." : "APPLY"}</button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
