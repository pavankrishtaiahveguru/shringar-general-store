"use client";

import { motion, useReducedMotion } from "framer-motion";

export default function TrackOrderShell({ title, subtitle, children, width = "max-w-3xl" }) {
  const reduceMotion = useReducedMotion();
  return (
    <main className="min-h-dvh bg-[#FCF8F2] px-4 py-10 sm:px-8 lg:py-16">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className={`mx-auto ${width}`}
      >
        <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">SHRINGAR GENERAL STORE</p>
        <h1 className="mt-2 break-words font-heading text-4xl text-[#21130D] sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 font-sans text-sm leading-6 text-[#6B5A4E]">{subtitle}</p>}
        <div className="mt-7">{children}</div>
      </motion.div>
    </main>
  );
}
