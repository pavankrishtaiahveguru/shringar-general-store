"use client";

import { motion, useReducedMotion } from "framer-motion";

export default function SubcategoryNav({
  subcategories = [],
  activeSubcategory = null,
  onSubcategoryChange,
}) {
  const shouldReduceMotion = useReducedMotion();

  if (subcategories.length === 0) return null;

  return (
    <section className="border-b border-[#E5D8C8] bg-[#FCF8F2] py-5 lg:py-6">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div>
          <p className="mb-2 font-sans text-[9px] font-bold tracking-[0.35em] text-[#C99524]">
            FIND YOUR STYLE
          </p>
          <h2 className="font-heading text-3xl leading-tight tracking-[-0.03em] text-[#21130D] sm:text-4xl">
            Shop by collection
          </h2>
        </div>

        <div className="-mx-5 mt-5 overflow-x-auto px-5 scrollbar-none sm:mx-0 sm:mt-6 sm:overflow-visible sm:px-0">
          <motion.div
            role="group"
            aria-label="Filter products by collection"
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={{
              hidden: {},
              visible: {
                transition: { staggerChildren: shouldReduceMotion ? 0 : 0.06 },
              },
            }}
            className="flex w-max items-center gap-2.5 sm:w-auto sm:flex-wrap sm:gap-3"
          >
            {subcategories.map((subcategory) => {
              const isSelected =
                subcategory.slug === (activeSubcategory?.slug ?? null);

              return (
                <motion.button
                  key={subcategory.id}
                  type="button"
                  onClick={() => onSubcategoryChange(subcategory.slug)}
                  aria-pressed={isSelected}
                  variants={{
                    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 8 },
                    visible: { opacity: 1, y: 0 },
                  }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
                  className={`relative flex h-11 shrink-0 items-center justify-center border px-4 font-sans text-[9px] font-semibold tracking-[0.2em] transition-colors duration-300 sm:px-5 sm:text-[10px] ${
                    isSelected
                      ? "border-[#C99524] bg-[#F5EBDD] text-[#21130D]"
                      : "border-[#E5D8C8] bg-transparent text-[#6B5A4E] hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524]"
                  }`}
                >
                  {subcategory.name}
                  {isSelected && (
                    <motion.span
                      layoutId="subcategory-active-accent"
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0 h-0.5 bg-[#C99524]"
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.25,
                      }}
                    />
                  )}
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
