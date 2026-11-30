"use client";

import { motion, useReducedMotion } from "framer-motion";

export default function SubcategoryNav({
  category,
  selectedSubcategory = null,
  onSelect,
}) {
  const shouldReduceMotion = useReducedMotion();
  const subcategories = category.subcategories || [];

  if (subcategories.length === 0) return null;

  const filters = [
    { id: "all", name: "All", slug: null },
    ...subcategories,
  ];

  return (
    <section className="border-y border-[#E5D8C8] bg-[#F5EBDD] py-12 sm:py-16">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-3 font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
              FIND YOUR STYLE
            </p>
            <h2 className="font-heading text-3xl leading-none text-[#21130D] sm:text-4xl">
              Shop by collection
            </h2>
          </div>
        </div>

        <div className="-mx-5 overflow-x-auto px-5 pb-2 scrollbar-none sm:mx-0 sm:overflow-visible sm:px-0">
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
            className="flex w-max min-w-full items-center gap-6 sm:w-full sm:flex-wrap sm:gap-8"
          >
            {filters.map((filter) => {
              const isSelected =
                filter.slug === null
                  ? !selectedSubcategory
                  : selectedSubcategory?.slug === filter.slug;

              return (
                <motion.button
                  key={filter.id}
                  type="button"
                  onClick={() => onSelect(filter.slug)}
                  aria-pressed={isSelected}
                  variants={{
                    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 8 },
                    visible: { opacity: 1, y: 0 },
                  }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
                  className={`shrink-0 border-b-2 pb-3 font-sans text-[10px] font-bold tracking-[0.18em] transition-colors sm:text-xs ${
                    isSelected
                      ? "border-[#C99524] text-[#21130D]"
                      : "border-transparent text-[#6B5A4E] hover:border-[#D9B76A] hover:text-[#21130D]"
                  }`}
                >
                  {filter.name}
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
