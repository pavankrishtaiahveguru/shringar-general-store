import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";

export default function CTA({
  eyebrow = "DISCOVER SHRINGAR",
  title = "Find something beautiful.",
  description = "Explore our collections, thoughtfully selected for every occasion.",
  buttonText = "EXPLORE COLLECTION",
  buttonLink = "/products",
  variant = "dark",
}) {
  const isDark = variant === "dark";

  return (
    <section
      className={`relative overflow-hidden ${
        isDark ? "bg-[#21130D]" : "bg-[#F5EBDD]"
      }`}
    >
      {/* Decorative Elements */}
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-[#C99524]/20" />
      <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full border border-[#C99524]/10" />

      <div className="relative mx-auto max-w-[1600px] px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="mx-auto max-w-4xl text-center">
          {/* Eyebrow */}
          <div className="mb-6 flex items-center justify-center gap-4">
            <span className="h-px w-12 bg-[#C99524]" />

            <span
              className={`font-sans text-[10px] font-bold tracking-[0.35em] ${
                isDark ? "text-[#D9B76A]" : "text-[#C99524]"
              }`}
            >
              {eyebrow}
            </span>

            <span className="h-px w-12 bg-[#C99524]" />
          </div>

          {/* Title */}
          <h2
            className={`font-heading text-5xl leading-[0.95] tracking-[-0.03em] sm:text-6xl lg:text-7xl ${
              isDark ? "text-[#FCF8F2]" : "text-[#21130D]"
            }`}
          >
            {title}
          </h2>

          {/* Description */}
          <p
            className={`mx-auto mt-6 max-w-xl font-sans text-sm leading-7 sm:text-base ${
              isDark ? "text-[#C9B9AA]" : "text-[#6B5A4E]"
            }`}
          >
            {description}
          </p>

          {/* Button */}
          <div className="mt-9 flex justify-center">
            <Link
              href={buttonLink}
              className={`group inline-flex h-13 items-center gap-4 px-8 font-sans text-[10px] font-bold tracking-[0.2em] transition-all duration-300 ${
                isDark
                  ? "bg-[#C99524] text-[#21130D] hover:bg-[#E7B83E]"
                  : "bg-[#21130D] text-[#F5EBDD] hover:bg-[#C99524] hover:text-[#21130D]"
              }`}
            >
              {buttonText}

              <FiArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Decorative Divider */}
          <div className="mx-auto mt-12 flex items-center justify-center gap-3">
            <span
              className={`h-px w-16 ${
                isDark ? "bg-[#C99524]/30" : "bg-[#E5D8C8]"
              }`}
            />

            <span className="h-1.5 w-1.5 rotate-45 border border-[#C99524]" />

            <span
              className={`h-px w-16 ${
                isDark ? "bg-[#C99524]/30" : "bg-[#E5D8C8]"
              }`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
