"use client";

import AdminModal from "./AdminModal";

export default function ConfirmDialog({
  open,
  title = "Are you sure?",
  description = "This action cannot be undone.",
  confirmLabel = "Delete",
  confirmVariant = "danger",
  onCancel,
  onConfirm,
}) {
  const confirmStyle =
    confirmVariant === "primary"
      ? "bg-[#21130D] text-[#FCF8F2] hover:bg-[#C99524] hover:text-[#21130D]"
      : "bg-[#A65346] text-white hover:bg-[#874239]";

  return (
    <AdminModal open={open} title={title} description={description} onClose={onCancel} size="max-w-md">
      <div className="flex justify-end gap-3 px-5 py-5 sm:px-6">
        <button type="button" onClick={onCancel} className="min-h-10 border border-[#E5D8C8] px-4 text-xs font-bold tracking-wide text-[#21130D] hover:border-[#C99524]">
          Cancel
        </button>
        <button type="button" onClick={onConfirm} className={`min-h-10 px-4 text-xs font-bold tracking-wide ${confirmStyle}`}>
          {confirmLabel}
        </button>
      </div>
    </AdminModal>
  );
}
