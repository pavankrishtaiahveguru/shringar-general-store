"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { FiArrowRight } from "react-icons/fi";
import categories from "@/data/categories";

const categoryCards = Object.values(categories).map((category) => ({
  name: category.name,
  image: category.products[0]?.image || "/images/product.png",
  href: `/category/${category.slug}`,
}));

const cardShape =
  "M.5 .015 C.52 .015 .54 .025 .56 .04 L.94 .23 C.98 .25 .99 .28 .99 .32 V.68 C.99 .72 .98 .75 .94 .77 L.56 .96 C.54 .975 .52 .985 .5 .985 C.48 .985 .46 .975 .44 .96 L.06 .77 C.02 .75 .01 .72 .01 .68 V.32 C.01 .28 .02 .25 .06 .23 L.44 .04 C.46 .025 .48 .015 .5 .015 Z";

const imageShape =
  "M0 0 H1 V.67 C.82 .65 .69 .62 .5 .63 C.31 .64 .18 .69 0 .67 Z";

function CornerFlourish({ className }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 180 180" fill="none" stroke="currentColor" strokeWidth="1.1">
      <path d="M178 3C134 15 112 44 99 81c-13 37-34 68-96 96" />
      <path d="M151 20c-18-6-31 1-37 17 17 6 30 0 37-17ZM132 41c-18-6-31 1-37 17 17 6 30 0 37-17ZM111 65c-18-6-31 1-37 17 17 6 30 0 37-17ZM88 91c-18-6-31 1-37 17 17 6 30 0 37-17ZM62 120c-18-6-31 1-37 17 17 6 30 0 37-17Z" />
      <path d="M156 23c-7 12-17 19-30 21M136 45c-7 12-17 19-30 21M115 69c-7 12-17 19-30 21M92 95c-7 12-17 19-30 21" />
    </svg>
  );
}

function CategoryCard({ category, shouldReduceMotion }) {
  const shapeId = `category-card-${category.href.split("/").pop()}`;
  const imageShapeId = `${shapeId}-image`;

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
        className="group relative block aspect-[5/6] bg-[#C99524] drop-shadow-[0_6px_10px_rgba(80,48,16,0.12)] transition-[filter,transform,background-color] duration-300 hover:-translate-y-1 hover:bg-[#E7B83E] hover:drop-shadow-[0_10px_16px_rgba(80,48,16,0.18)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C99524]"
        style={{ clipPath: `url(#${shapeId})` }}
      >
        <svg aria-hidden="true" className="pointer-events-none absolute h-0 w-0">
          <defs>
            <clipPath id={shapeId} clipPathUnits="objectBoundingBox">
              <path d={cardShape} />
            </clipPath>
            <clipPath id={imageShapeId} clipPathUnits="objectBoundingBox">
              <path d={imageShape} />
            </clipPath>
          </defs>
        </svg>

        <div className="absolute inset-[1.5px] overflow-hidden bg-[#FCF8F2]" style={{ clipPath: `url(#${shapeId})` }}>
          <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04]" style={{ clipPath: `url(#${imageShapeId})` }}>
            <Image src={category.image} alt={`${category.name} collection`} fill sizes="(max-width: 1023px) 50vw, 33vw" className="object-cover" />
            <div className="absolute inset-0 bg-[#21130D]/[0.04]" />
          </div>

          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M100 67 C82 65 69 62 50 63 C31 64 18 69 0 67" fill="none" stroke="#C99524" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
          </svg>

          <div className="absolute inset-x-0 bottom-[4%] z-10 flex h-[31%] flex-col items-center justify-end px-1 pb-[2%] text-center">
            <h3 className="line-clamp-2 max-w-[9ch] font-heading text-[clamp(0.78rem,3.8vw,1.55rem)] leading-[0.96] text-[#21130D] sm:text-2xl lg:text-[1.65rem]">{category.name}</h3>
            <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#C99524] text-[#21130D] transition-colors duration-300 group-hover:border-[#E7B83E] group-hover:bg-[#C99524] sm:mt-2 sm:h-7 sm:w-7">
              <FiArrowRight className="h-2.5 w-2.5 transition-transform duration-300 group-hover:translate-x-0.5 sm:h-3.5 sm:w-3.5" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export default function Categories() {
  const shouldReduceMotion = useReducedMotion();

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

          <h2 className="font-heading text-[clamp(2rem,7.5vw,3.8rem)] leading-none tracking-[-0.03em] text-[#21130D]">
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

        <motion.div
          initial={shouldReduceMotion ? false : "hidden"}
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: shouldReduceMotion ? 0 : 0.08 } },
          }}
          className="mx-auto grid max-w-[1000px] grid-cols-2 gap-x-4 gap-y-5 sm:gap-x-6 sm:gap-y-7 lg:grid-cols-3 lg:gap-x-9 lg:gap-y-8"
        >
          {categoryCards.map((category) => (
            <CategoryCard key={category.href} category={category} shouldReduceMotion={shouldReduceMotion} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
