"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

const cardVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
};

export default function SubcategoryNav({
  subcategories = [],
  activeSubcategory = null,
  onSubcategoryChange,
}) {
  const shouldReduceMotion = useReducedMotion();
  const allSubcategory = subcategories.find(
    (subcategory) => subcategory.slug === null,
  );
  const categoryCards = subcategories.filter(
    (subcategory) => subcategory.slug !== null,
  );

  if (categoryCards.length === 0) return null;

  return (
    <section className="border-b border-[#E5D8C8] bg-[#FCF8F2] py-7 sm:py-9">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="mb-2 font-sans text-[9px] font-bold tracking-[0.35em] text-[#C99524]">
              FIND YOUR STYLE
            </p>
            <h2 className="font-heading text-3xl leading-tight tracking-[-0.03em] text-[#21130D] sm:text-4xl">
              Shop by collection
            </h2>
          </div>
          {allSubcategory && (
            <button
              type="button"
              onClick={() => onSubcategoryChange(allSubcategory.slug)}
              aria-pressed={activeSubcategory?.slug === null}
              className={`mb-1 shrink-0 border px-3 py-2 font-sans text-[9px] font-semibold tracking-[0.16em] transition-colors duration-300 sm:px-4 ${
                activeSubcategory?.slug === null
                  ? "border-[#C99524] bg-[#F5EBDD] text-[#21130D]"
                  : "border-[#E5D8C8] text-[#6B5A4E] hover:border-[#C99524] hover:text-[#C99524]"
              }`}
            >
              ALL
            </button>
          )}
        </div>

        <div className="-mx-5 mt-5 overflow-x-auto px-5 pb-2 scrollbar-none sm:-mx-8 sm:px-8 sm:mt-6 lg:mx-0 lg:px-0">
          <motion.div
            role="group"
            aria-label="Filter products by collection"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={{
              hidden: {},
              visible: {
                transition: {
                  staggerChildren: shouldReduceMotion ? 0 : 0.07,
                },
              },
            }}
            className="mx-auto flex w-max gap-3 md:gap-4"
          >
            {categoryCards.map((subcategory) => {
              const isSelected = subcategory.slug === activeSubcategory?.slug;

              return (
                <motion.button
                  key={subcategory.id}
                  type="button"
                  onClick={() => onSubcategoryChange(subcategory.slug)}
                  aria-pressed={isSelected}
                  variants={cardVariants}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  className="group flex w-[132px] shrink-0 flex-col items-center gap-2.5 rounded-2xl px-1.5 py-2 text-center transition-colors duration-300 hover:bg-[#F5EBDD]/70 sm:w-[148px] sm:gap-3 sm:px-2"
                >
                  <span
                    className={`relative block h-[112px] w-[112px] rounded-full border bg-[#FCF8F2] p-1 shadow-[0_5px_16px_rgba(74,46,24,0.08)] transition-[border-color,box-shadow] duration-300 group-hover:border-[#E7B83E] group-hover:shadow-[0_8px_20px_rgba(74,46,24,0.12)] sm:h-[124px] sm:w-[124px] ${
                      isSelected
                        ? "border-[#C99524] ring-2 ring-[#C99524]/20"
                        : "border-[#C99524]/70"
                    }`}
                  >
                    <span className="relative block h-full w-full overflow-hidden rounded-full border border-[#E7B83E]/60">
                      <Image
                        src={subcategory.image}
                        alt={`${subcategory.name} collection`}
                        fill
                        sizes="(max-width: 640px) 112px, 124px"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    </span>
                  </span>
                  <span
                    className={`font-heading text-[15px] leading-tight transition-colors duration-300 sm:text-base ${
                      isSelected ? "text-[#A87916]" : "text-[#21130D]"
                    }`}
                  >
                    {subcategory.name}
                  </span>
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
