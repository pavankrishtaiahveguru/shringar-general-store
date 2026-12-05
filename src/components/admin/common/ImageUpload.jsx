"use client";

import Image from "next/image";
import { FiX } from "react-icons/fi";
import { Field } from "./AdminFormControls";

const DEFAULT_IMAGE_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

function formatFileSize(size) {
  return size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(2)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;
}

function getFileError(file, acceptedTypes, maxFileSizeBytes, messages) {
  const extension = `.${file.name.split(".").pop().toLowerCase()}`;
  if (!acceptedTypes[extension] || file.type !== acceptedTypes[extension]) {
    return messages.invalidType;
  }
  if (file.size > maxFileSizeBytes) return messages.invalidSize;
  return null;
}

export default function ImageUpload({
  label,
  accept = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
  acceptedTypes = DEFAULT_IMAGE_TYPES,
  formatLabel = "JPG, JPEG, PNG or WebP",
  maxFileSizeBytes = 5 * 1024 * 1024,
  maxImages = 1,
  multiple = false,
  selectedImages = [],
  existingImages = [],
  onSelectFiles,
  onValidationError,
  onRemoveSelected,
  onRemoveExisting,
  isSaving = false,
  isRemoving = false,
  removingId = null,
  uploadStatus = "",
  helpText,
  replacementText,
  emptyStatusText = "",
  className = "sm:col-span-2",
  invalidTypeMessage = `Only ${formatLabel} images are allowed.`,
  invalidSizeMessage = `Image size must not exceed ${formatFileSize(maxFileSizeBytes)}.`,
  maxImagesMessage = `A maximum of ${maxImages} images is allowed.`,
}) {
  const selectedCount = selectedImages.length;
  const existingCount = existingImages.length;
  const totalCount = selectedCount + existingCount;
  const limitReached = multiple && totalCount >= maxImages;
  const selectedPreview = selectedImages[0] || null;
  const currentPreview =
    !selectedPreview && existingImages.length ? existingImages[0] : null;
  const preview = selectedPreview || currentPreview;

  const selectFiles = (event) => {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    if (!files.length) return;

    if (!multiple && files.length > 1) {
      onValidationError?.(maxImagesMessage);
      return;
    }
    if (multiple && totalCount + files.length > maxImages) {
      onValidationError?.(maxImagesMessage);
      return;
    }

    const fileError = files
      .map((file) =>
        getFileError(file, acceptedTypes, maxFileSizeBytes, {
          invalidType: invalidTypeMessage,
          invalidSize: invalidSizeMessage,
        }),
      )
      .find(Boolean);
    if (fileError) {
      onValidationError?.(fileError);
      return;
    }

    onSelectFiles?.(files);
  };

  const renderPreview = (src, alt, labelText) =>
    src ? (
      <Image
        src={src}
        alt={alt || ""}
        fill
        sizes="80px"
        unoptimized
        className="object-cover"
      />
    ) : (
      <span className="flex h-full items-center justify-center text-xs text-[#9A8B7E]">
        {labelText || "No image"}
      </span>
    );

  return (
    <Field label={label} className={className}>
      {!multiple ? (
        <div className="flex flex-wrap items-center gap-4">
          <span className="relative block h-20 w-20 shrink-0 overflow-hidden border border-[#E5D8C8] bg-white">
            {renderPreview(preview?.previewUrl || preview?.src, preview?.alt, "No image")}
          </span>
          <div className="min-w-0 flex-1">
            <input
              type="file"
              accept={accept}
              onChange={selectFiles}
              disabled={isSaving || isRemoving}
              aria-label={label}
              className="block w-full text-sm text-[#6B5A4E] file:mr-3 file:min-h-10 file:border-0 file:bg-[#21130D] file:px-3 file:text-xs file:font-bold file:text-white disabled:opacity-50"
            />
            {selectedPreview?.file && (
              <p
                className="mt-2 truncate text-xs text-[#6B5A4E]"
                title={selectedPreview.file.name}
              >
                {selectedPreview.file.name} · {formatFileSize(selectedPreview.file.size)}
              </p>
            )}
            {isSaving && selectedPreview && uploadStatus && (
              <p className="mt-2 text-xs text-[#9A6E18]" role="status">
                {uploadStatus}
              </p>
            )}
            {helpText && (
              <p className="mt-2 text-xs text-[#9A8B7E]">{helpText}</p>
            )}
            {selectedPreview && existingCount > 0 && replacementText && (
              <p className="mt-2 text-xs text-[#9A6E18]">{replacementText}</p>
            )}
            {!preview && emptyStatusText && (
              <p className="mt-2 text-xs text-[#9A6E18]">{emptyStatusText}</p>
            )}
            {(selectedPreview || currentPreview) && (
              <button
                type="button"
                onClick={() =>
                  selectedPreview
                    ? onRemoveSelected?.(0)
                    : onRemoveExisting?.(currentPreview)
                }
                disabled={isSaving || isRemoving}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#9A5147] disabled:opacity-50"
              >
                <FiX />
                {isRemoving
                  ? "Removing..."
                  : selectedPreview
                    ? "Remove selected image"
                    : "Remove current image"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="file"
              accept={accept}
              multiple
              onChange={selectFiles}
              disabled={isSaving || isRemoving || limitReached}
              aria-label={label}
              className="block min-w-0 flex-1 text-sm text-[#6B5A4E] file:mr-3 file:min-h-10 file:border-0 file:bg-[#21130D] file:px-3 file:text-xs file:font-bold file:text-white disabled:opacity-50"
            />
            <span className="text-xs text-[#6B5A4E]" aria-live="polite">
              {totalCount} / {maxImages} images
            </span>
          </div>
          {helpText && (
            <p className="mt-2 text-xs text-[#9A8B7E]">{helpText}</p>
          )}
          {isSaving && selectedCount > 0 && uploadStatus && (
            <p className="mt-2 text-xs text-[#9A6E18]" role="status">
              {uploadStatus}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-3">
            {existingImages.map((image, index) => (
              <figure
                key={image.id || `${image.src}-${index}`}
                className="w-20 min-w-0"
              >
                <span className="relative block h-20 w-20 overflow-hidden border border-[#E5D8C8] bg-white">
                  {renderPreview(image.src, image.alt, "No image")}
                  {image.is_primary && (
                    <span className="absolute bottom-1 left-1 bg-[#21130D]/85 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      Primary
                    </span>
                  )}
                  {onRemoveExisting && (
                    <button
                      type="button"
                      onClick={() => onRemoveExisting(image)}
                      disabled={isSaving || isRemoving}
                      aria-label={`Remove existing image ${index + 1}`}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center bg-white text-[#A65346] disabled:opacity-50"
                    >
                      {removingId === image.id ? (
                        <span className="text-[9px]">...</span>
                      ) : (
                        <FiX />
                      )}
                    </button>
                  )}
                </span>
                <figcaption className="mt-1 truncate text-[10px] text-[#6B5A4E]">
                  Image {index + 1}
                  {image.is_primary ? " · Primary" : ""}
                </figcaption>
              </figure>
            ))}
            {selectedImages.map((image, index) => (
              <figure
                key={`${image.file.name}-${image.file.lastModified}-${index}`}
                className="w-20 min-w-0"
              >
                <span className="relative block h-20 w-20 overflow-hidden border border-[#E5D8C8] bg-white">
                  {renderPreview(image.previewUrl, image.file.name)}
                  <button
                    type="button"
                    onClick={() => onRemoveSelected?.(index)}
                    disabled={isSaving || isRemoving}
                    aria-label={`Remove selected image ${image.file.name}`}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center bg-white text-[#A65346] disabled:opacity-50"
                  >
                    <FiX />
                  </button>
                </span>
                <figcaption
                  className="mt-1 truncate text-[10px] text-[#6B5A4E]"
                  title={image.file.name}
                >
                  {image.file.name}
                </figcaption>
                <p className="text-[10px] text-[#9A8B7E]">
                  {formatFileSize(image.file.size)}
                </p>
              </figure>
            ))}
            {totalCount === 0 && (
              <span className="flex h-20 w-20 items-center justify-center border border-dashed border-[#CDBBA5] text-xs text-[#9A8B7E]">
                No images
              </span>
            )}
          </div>
        </div>
      )}
    </Field>
  );
}
