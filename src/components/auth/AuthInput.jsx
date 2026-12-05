import { FiMail, FiPhone, FiUser } from "react-icons/fi";

const fieldIcons = {
  name: FiUser,
  email: FiMail,
  mobile: FiPhone,
};

export default function AuthInput({
  id,
  name,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  onBlur,
}) {
  const Icon = fieldIcons[name];

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block font-sans text-[9px] font-bold tracking-[0.2em] text-[#6B5A4E]"
      >
        {label}
      </label>
      <div className="relative">
        <Icon
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8B7E]"
        />
        <input
          id={id}
          name={name}
          type={type}
          required
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-12 w-full rounded-control border bg-white pl-11 pr-3.5 font-sans text-sm text-[#21130D] outline-none transition-colors placeholder:text-[#B5A79B] focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30 ${
            error ? "border-[#A65346]" : "border-[#E5D8C8]"
          }`}
        />
      </div>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 font-sans text-[11px] leading-5 text-[#A65346]"
        >
          {error}
        </p>
      )}
    </div>
  );
}
