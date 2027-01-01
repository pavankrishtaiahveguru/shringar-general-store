import Image from "next/image";
import { FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";
import { MAX_VARIANT_IMAGES } from "@/lib/admin/variantRows";

const controlClass =
  "flex h-7 w-7 items-center justify-center border border-[#E5D8C8] bg-white disabled:opacity-30";

export default function VariantImageField({
  label,
  images,
  disabled = false,
  onSelect,
  onRemove,
  onMove,
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#6B5A4E]">Variant Images</p>
        <span className="text-xs text-[#6B5A4E]" aria-live="polite">
          {images.length}/{MAX_VARIANT_IMAGES} images
        </span>
      </div>
      <input
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        aria-label={label}
        disabled={disabled || images.length >= MAX_VARIANT_IMAGES}
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files || []);
          event.currentTarget.value = "";
          if (files.length) onSelect(files);
        }}
        className="mt-1 block w-full max-w-xs text-xs text-[#6B5A4E] file:mr-3 file:min-h-9 file:border-0 file:bg-[#21130D] file:px-3 file:text-xs file:font-bold file:text-white disabled:opacity-50"
      />
      <p className="mt-1 text-xs text-[#9A8B7E]">
        The first image is the primary one. Without any, the product images are
        shown. Changes apply when you save.
      </p>
      {images.length > 0 && (
        <ol className="mt-2 flex flex-wrap gap-3">
          {images.map((image, index) => (
            <li key={image.preview || image.url} className="w-[88px]">
              <span className="relative block h-[88px] w-[88px] overflow-hidden border border-[#E5D8C8] bg-white">
                <Image
                  src={image.preview || image.url}
                  alt={`${label} ${index + 1}`}
                  fill
                  sizes="88px"
                  unoptimized
                  className="object-cover"
                />
                {index === 0 && (
                  <span className="absolute bottom-1 left-1 bg-[#21130D]/85 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    Primary
                  </span>
                )}
              </span>
              <span className="mt-1 flex justify-between">
                <button
                  type="button"
                  onClick={() => onMove(index, -1)}
                  disabled={disabled || index === 0}
                  aria-label={`Move image ${index + 1} earlier (${label})`}
                  className={controlClass}
                >
                  <FiChevronLeft aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(index)}
                  disabled={disabled}
                  aria-label={`Remove image ${index + 1} (${label})`}
                  className={`${controlClass} text-[#A65346]`}
                >
                  <FiX aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onMove(index, 1)}
                  disabled={disabled || index === images.length - 1}
                  aria-label={`Move image ${index + 1} later (${label})`}
                  className={controlClass}
                >
                  <FiChevronRight aria-hidden="true" />
                </button>
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
