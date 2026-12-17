import Image from "next/image";
import { FiImage } from "react-icons/fi";

export default function VariantImageField({
  label,
  previewUrl,
  hasPendingFile = false,
  markedForRemoval = false,
  disabled = false,
  onSelect,
  onRemove,
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E5D8C8] bg-white">
        {previewUrl ? (
          <Image
            src={previewUrl}
            alt={`${label} preview`}
            fill
            sizes="64px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <FiImage aria-hidden="true" className="h-5 w-5 text-[#CDBBA5]" />
        )}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#6B5A4E]">Variant Image</p>
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          aria-label={label}
          disabled={disabled}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) onSelect(file);
          }}
          className="mt-1 block w-full max-w-xs text-xs text-[#6B5A4E] file:mr-3 file:min-h-9 file:border-0 file:bg-[#21130D] file:px-3 file:text-xs file:font-bold file:text-white disabled:opacity-50"
        />
        {(previewUrl || markedForRemoval) && (
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            {previewUrl && (
              <button
                type="button"
                onClick={onRemove}
                disabled={disabled}
                className="font-semibold text-[#9A5147] disabled:opacity-50"
              >
                {hasPendingFile ? "Discard selected image" : "Remove image"}
              </button>
            )}
            {markedForRemoval && (
              <span className="text-[#9A6E18]">
                Image will be removed when you save.
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
