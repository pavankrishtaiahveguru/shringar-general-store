"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { FiChevronRight, FiHome } from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

export default function CategoryBreadcrumb({ category }) {
  const shouldReduceMotion = useReducedMotionPreference();

  return (
    <motion.nav
      aria-label="Breadcrumb"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.35 }}
      className="mx-auto w-full max-w-[1600px] px-5 pt-6 sm:px-8 lg:px-12"
    >
      <ol className="flex flex-wrap items-center gap-2 font-sans text-[10px] font-semibold tracking-[0.08em] text-[#8F7D70] sm:text-xs">
        <li>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-[#C99524]"
          >
            <FiHome className="h-3.5 w-3.5" />
            HOME
          </Link>
        </li>
        <li aria-hidden="true">
          <FiChevronRight className="h-3.5 w-3.5 text-[#C99524]" />
        </li>
        <li>
          <Link
            href="/#categories"
            className="transition-colors hover:text-[#C99524]"
          >
            COLLECTIONS
          </Link>
        </li>
        <li aria-hidden="true">
          <FiChevronRight className="h-3.5 w-3.5 text-[#C99524]" />
        </li>
        <li aria-current="page" className="text-[#21130D]">
          {category.name.toUpperCase()}
        </li>
      </ol>
    </motion.nav>
  );
}
