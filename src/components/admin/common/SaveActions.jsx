import { FiUpload } from "react-icons/fi";

export default function SaveActions({
  isSaving,
  saveLabel,
  onCancel,
  saveDisabled = false,
  cancelDisabled = false,
  className = "mt-6 flex justify-end gap-3",
}) {
  return (
    <div className={className}>
      <button
        type="button"
        onClick={onCancel}
        disabled={isSaving || cancelDisabled}
        className="min-h-11 border border-[#E5D8C8] px-4 text-xs font-bold disabled:opacity-50"
      >
        CANCEL
      </button>
      <button
        type="submit"
        disabled={isSaving || saveDisabled}
        className="flex min-h-11 items-center gap-2 bg-[#21130D] px-5 text-xs font-bold text-white disabled:opacity-50"
      >
        {isSaving && <FiUpload className="animate-pulse" />}
        {isSaving ? "SAVING..." : saveLabel}
      </button>
    </div>
  );
}
