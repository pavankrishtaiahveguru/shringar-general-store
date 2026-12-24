// Small shared pieces for the Return and Exchange request forms.
export const inputClass =
  "w-full border bg-white px-4 py-3 font-sans text-sm text-[#21130D] outline-none transition-colors focus:border-[#C99524] rounded-control";
export const primaryButton =
  "inline-flex min-h-12 items-center justify-center bg-[#21130D] px-8 font-sans text-xs font-bold tracking-[0.18em] text-[#FCF8F2] transition-colors hover:bg-[#C99524] hover:text-[#21130D] disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButton =
  "inline-flex min-h-12 items-center justify-center border border-[#21130D] px-8 font-sans text-xs font-bold tracking-[0.18em] text-[#21130D] transition-colors hover:bg-[#F5EBDD]";

export function borderFor(error) {
  return error ? "border-[#E6C7C2]" : "border-[#E5D8C8]";
}

export function Field({ label, error, id, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-sans text-[11px] font-bold tracking-[0.18em] text-[#6B5A4E]">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-2 font-sans text-xs text-[#6B5A4E]">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 font-sans text-xs text-[#9A5147]">
          {error}
        </p>
      )}
    </div>
  );
}

export function Notice({ tone = "info", children }) {
  const tones = {
    info: "border-[#E6D5A9] bg-[#FBF5E6] text-[#6B5A4E]",
    danger: "border-[#E6C7C2] bg-[#FBF0EE] text-[#9A5147]",
    success: "border-[#C6D9C6] bg-[#EFF6EE] text-[#456B43]",
  };
  return (
    <p role={tone === "danger" ? "alert" : "status"} className={`rounded-control border p-3 font-sans text-xs leading-5 ${tones[tone]}`}>
      {children}
    </p>
  );
}
