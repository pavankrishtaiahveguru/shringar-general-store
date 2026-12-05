export function Field({ label, required, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-[9px] font-bold tracking-[0.16em] text-[#6B5A4E]">{label}{required ? " *" : ""}</span>
      {children}
    </label>
  );
}

const control = "min-h-11 w-full border border-[#E5D8D8] bg-white px-3 text-sm text-[#21130D] outline-none focus:border-[#C99524]";

export function Input(props) {
  return <input {...props} className={`${control} ${props.className || ""}`} />;
}

export function Select(props) {
  return <select {...props} className={`${control} ${props.className || ""}`} />;
}

export function Textarea(props) {
  return <textarea {...props} className={`min-h-24 w-full resize-y border border-[#E5D8C8] bg-white px-3 py-3 text-sm text-[#21130D] outline-none focus:border-[#C99524] ${props.className || ""}`} />;
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-4 border border-[#E5D8C8] bg-white px-3">
      <span className="text-sm text-[#21130D]">{label}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition-colors ${checked ? "bg-[#C99524]" : "bg-[#C9C1B8]"}`}>
        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${checked ? "left-6" : "left-1"}`} />
      </button>
    </label>
  );
}
