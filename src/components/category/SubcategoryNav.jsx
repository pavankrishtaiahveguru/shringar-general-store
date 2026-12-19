"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

const cardVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
};

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

export default function SubcategoryNav({
  subcategories = [],
  activeSubcategory = null,
  onSubcategoryChange,
}) {
  const shouldReduceMotion = useReducedMotionPreference();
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
            <h2 className="font-product font-medium text-3xl leading-tight tracking-[-0.03em] text-[#21130D] sm:text-4xl">
              Shop by collection
            </h2>
          </div>
          {allSubcategory && (
            <button
              type="button"
              onClick={() => onSubcategoryChange(allSubcategory.slug)}
              aria-pressed={activeSubcategory?.slug === null}
              className={`mb-1 shrink-0 rounded-lg border px-3 py-2 font-sans text-[9px] font-semibold tracking-[0.16em] transition-colors duration-300 sm:px-4 ${
                activeSubcategory?.slug === null
                  ? "border-[#C99524] bg-[#F5EBDD] text-[#21130D]"
                  : "border-[#E5D8C8] text-[#6B5A4E] hover:border-[#C99524] hover:text-[#C99524]"
              }`}
            >
              ALL
            </button>
          )}
        </div>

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
          className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:mt-6 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-5 lg:gap-x-7"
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
                whileTap={{ scale: 0.99 }}
                className="group flex min-w-0 flex-col items-center gap-2.5 rounded-2xl text-center sm:gap-3"
              >
                <span
                  className={`relative block aspect-square w-full overflow-hidden rounded-xl border bg-[#21130D] shadow-[0_5px_16px_rgba(74,46,24,0.08)] transition-[border-color,box-shadow] duration-300 group-hover:border-[#C99524] group-hover:shadow-[0_8px_20px_rgba(74,46,24,0.14)] ${
                    isSelected
                      ? "border-[#C99524] ring-2 ring-[#C99524]/20"
                      : "border-[#E5D8C8]"
                  }`}
                >
                  {subcategory.image && (
                    <Image
                      src={subcategory.image}
                      alt={`${subcategory.name} collection`}
                      fill
                      unoptimized={isRemoteImage(subcategory.image)}
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  )}
                </span>
                <span
                  className={`font-product font-semibold text-sm leading-tight tracking-[0.02em] transition-colors duration-300 sm:text-base lg:text-lg ${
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
    </section>
  );
}
