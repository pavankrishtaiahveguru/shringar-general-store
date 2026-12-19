"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { useCategories } from "@/context/CategoriesContext";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

function CornerFlourish({ className }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 180 180" fill="none" stroke="currentColor" strokeWidth="1.1">
      <path d="M178 3C134 15 112 44 99 81c-13 37-34 68-96 96" />
      <path d="M151 20c-18-6-31 1-37 17 17 6 30 0 37-17ZM132 41c-18-6-31 1-37 17 17 6 30 0 37-17ZM111 65c-18-6-31 1-37 17 17 6 30 0 37-17ZM88 91c-18-6-31 1-37 17 17 6 30 0 37-17ZM62 120c-18-6-31 1-37 17 17 6 30 0 37-17Z" />
      <path d="M156 23c-7 12-17 19-30 21M136 45c-7 12-17 19-30 21M115 69c-7 12-17 19-30 21M92 95c-7 12-17 19-30 21" />
    </svg>
  );
}

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

function CategoryCard({ category, shouldReduceMotion }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 16 },
        visible: { opacity: 1, y: 0 },
      }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.4 }}
      className="min-w-0"
    >
      <Link
        href={category.href}
        aria-label={`Explore ${category.name}`}
        className="group flex min-w-0 flex-col rounded-[20px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C99524]"
      >
        <div className="relative aspect-square overflow-hidden rounded-[20px] border border-[#C99524]/20 bg-[#F5EBDD] shadow-[0_5px_16px_rgba(80,48,16,0.08)] transition-[border-color,box-shadow] duration-300 group-hover:border-[#C99524]/60 group-hover:shadow-[0_10px_24px_rgba(80,48,16,0.14)]">
          {category.image && (
            <Image
              src={category.image}
              alt={`${category.name} collection`}
              fill
              sizes="(max-width: 639px) 48vw, (max-width: 1023px) 46vw, 32vw"
              unoptimized={isRemoteImage(category.image)}
              className={`object-cover transition-transform duration-700 ease-out ${
                shouldReduceMotion ? "" : "group-hover:scale-105"
              }`}
            />
          )}
          {category.image && (
            <div className="absolute inset-0 bg-[#21130D]/[0.04]" />
          )}
        </div>

        <div className="mt-3 flex h-[52px] items-center justify-center px-1 text-center sm:mt-4 sm:h-[58px]">
          <h3 className="line-clamp-2 w-full font-product font-semibold text-[clamp(0.8rem,3.8vw,1.35rem)] leading-[1.2] tracking-[0.08em] text-[#21130D] uppercase sm:text-xl lg:text-[1.35rem]">
            {category.name}
          </h3>
        </div>
      </Link>
    </motion.div>
  );
}

export default function Categories() {
  const shouldReduceMotion = useReducedMotionPreference();
  const { categories, status, error } = useCategories();

  return (
    <section id="categories" className="relative isolate overflow-hidden bg-[#FCF8F2] py-14 sm:py-18 lg:py-20">
      <CornerFlourish className="pointer-events-none absolute -right-10 -top-8 z-0 hidden w-52 text-[#C99524]/20 sm:block lg:w-64" />
      <CornerFlourish className="pointer-events-none absolute -bottom-10 -left-10 z-0 hidden w-48 rotate-180 text-[#C99524]/20 sm:block lg:w-60" />

      <div className="relative z-10 mx-auto max-w-[1280px] px-4 sm:px-8 lg:px-12">
        <header className="mb-8 text-center sm:mb-10 lg:mb-12">
          <div className="mb-3 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-[#C99524]" />
            <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#6B5A4E] sm:text-[10px]">OUR COLLECTIONS</span>
            <span className="h-px w-8 bg-[#C99524]" />
          </div>

          <h2 className="font-product font-medium text-[clamp(2rem,7.5vw,3.8rem)] leading-none tracking-[-0.03em] text-[#21130D]">
            Shop by <span className="italic text-[#C99524]">Category</span>
          </h2>
          <p className="mt-3 font-heading text-sm text-[#6B5A4E] sm:mt-4 sm:text-lg">Discover handpicked collections for you and your family.</p>
          <div aria-hidden="true" className="mx-auto mt-4 flex w-28 items-center gap-2 sm:mt-5">
            <span className="h-px flex-1 bg-[#C99524]/65" />
            <svg viewBox="0 0 24 16" className="h-4 w-6 text-[#C99524]" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M12 14C8 10 5 7 6 4c2-1 4 1 6 4 2-3 4-5 6-4 1 3-2 6-6 10ZM12 8V2M2 8h4m12 0h4" />
            </svg>
            <span className="h-px flex-1 bg-[#C99524]/65" />
          </div>
        </header>

        {status === "loading" ? (
          <div
            role="status"
            aria-label="Loading categories"
            className="mx-auto grid max-w-[1100px] grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-6 sm:gap-y-7 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-8"
          >
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="min-w-0"
              >
                <div className="aspect-square animate-pulse rounded-[20px] border border-[#C99524]/20 bg-[#F5EBDD]" />
                <div className="mt-3 flex h-[52px] items-center justify-center sm:mt-4 sm:h-[58px]">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-[#F5EBDD]" />
                </div>
              </div>
            ))}
          </div>
        ) : status === "error" ? (
          <p role="alert" className="text-center font-sans text-sm text-[#6B5A4E]">
            {error?.message || "Categories are unavailable right now."}
          </p>
        ) : categories.length === 0 ? (
          <p role="status" className="text-center font-sans text-sm text-[#6B5A4E]">
            No active categories are available.
          </p>
        ) : (
          <motion.div
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: shouldReduceMotion ? 0 : 0.08 } },
            }}
            className="mx-auto grid max-w-[1100px] grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-6 sm:gap-y-7 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-8"
          >
            {categories.map((category) => (
              <CategoryCard
                key={category.id}
                category={{
                  ...category,
                  href: `/category/${category.slug}`,
                }}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </motion.div>
        )}
      </div>
    </section>
  );
}
