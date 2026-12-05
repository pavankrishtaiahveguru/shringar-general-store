export default function SaveProgress({ isSaving, label = "saving changes" }) {
  if (!isSaving) return null;

  return (
    <div
      className="mt-4 h-1 overflow-hidden bg-[#E5D8C8]"
      role="progressbar"
      aria-label={label}
    >
      <div className="h-full w-1/3 animate-pulse bg-[#C99524]" />
    </div>
  );
}
