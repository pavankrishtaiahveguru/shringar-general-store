"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

function NestedImage({ nested }) {
  if (nested.image) {
    return (
      <Image
        src={nested.image}
        alt={`${nested.name} style`}
        fill
        unoptimized={isRemoteImage(nested.image)}
        sizes="(max-width: 640px) 34vw, (max-width: 1024px) 22vw, 14vw"
        className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
      />
    );
  }
  // Consistent fallback when no image has been uploaded yet.
  return (
    <span
      aria-hidden="true"
      className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F5EBDD] to-[#E9D9C2] font-product text-3xl text-[#C99524]"
    >
      {nested.name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

// "Shop by Style": the third level of the hierarchy. Rendered only when the
// selected subcategory has active nested subcategories.
export default function NestedSubcategoryNav({
  subcategory,
  nestedSubcategories = [],
  activeNested = null,
  onSelect,
  sectionRef,
}) {
  const shouldReduceMotion = useReducedMotionPreference();

  if (!subcategory || nestedSubcategories.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      aria-label={`${subcategory.name} styles`}
      className="scroll-mt-24 sm:scroll-mt-32 border-b border-[#E5D8C8] bg-[#FCF8F2] py-6 sm:py-8"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-2 font-sans text-[9px] font-bold tracking-[0.35em] text-[#C99524]">
              SHOP BY STYLE
            </p>
            <h2 className="font-product text-2xl font-medium leading-tight tracking-[-0.02em] text-[#21130D] sm:text-3xl">
              {subcategory.name} – Explore Styles
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            aria-pressed={!activeNested}
            className={`mb-1 min-h-10 shrink-0 rounded-lg border px-3 py-2 font-sans text-[9px] font-semibold tracking-[0.16em] transition-colors duration-300 sm:px-4 ${
              !activeNested
                ? "border-[#C99524] bg-[#F5EBDD] text-[#21130D]"
                : "border-[#E5D8C8] text-[#6B5A4E] hover:border-[#C99524] hover:text-[#C99524]"
            }`}
          >
            ALL
          </button>
        </div>

        <div
          role="group"
          aria-label={`Filter ${subcategory.name} by style`}
          className="-mx-5 mt-4 flex scroll-pl-5 snap-x gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:mt-5 sm:grid sm:grid-cols-4 sm:gap-x-5 sm:gap-y-6 sm:overflow-visible sm:px-0 md:grid-cols-5 lg:grid-cols-6 [&::-webkit-scrollbar]:hidden"
        >
          {nestedSubcategories.map((nested, index) => {
            const isSelected = activeNested?.id === nested.id;
            return (
              <motion.button
                key={nested.id}
                type="button"
                onClick={() => onSelect(nested.slug)}
                aria-pressed={isSelected}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.3,
                  delay: shouldReduceMotion ? 0 : Math.min(index, 8) * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileTap={{ scale: 0.98 }}
                className="group flex w-[34%] min-w-[104px] shrink-0 snap-start flex-col items-center gap-2 rounded-2xl text-center sm:w-auto sm:min-w-0"
              >
                <span
                  className={`relative block aspect-square w-full overflow-hidden rounded-full border bg-[#F5EBDD] shadow-[0_4px_14px_rgba(74,46,24,0.07)] transition-[border-color,box-shadow] duration-300 group-hover:border-[#C99524] group-hover:shadow-[0_8px_20px_rgba(74,46,24,0.14)] ${
                    isSelected
                      ? "border-[#C99524] ring-2 ring-[#C99524]/25"
                      : "border-[#E5D8C8]"
                  }`}
                >
                  <NestedImage nested={nested} />
                </span>
                <span
                  className={`type-name line-clamp-2 text-sm leading-snug transition-colors duration-300 sm:text-base ${
                    isSelected ? "text-[#A87916]" : "text-[#21130D]"
                  }`}
                >
                  {nested.name}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
