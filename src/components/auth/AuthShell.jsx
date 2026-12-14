"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

export default function AuthShell({
  children,
  imageSrc = "/images/hero-bg.png",
}) {
  const reduceMotion = useReducedMotionPreference();

  return (
    <div className="flex w-full flex-1 flex-col bg-[#FCF8F2] px-4 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto grid w-full max-w-[1440px] flex-1 overflow-hidden rounded-feature border border-[#E5D8C8] bg-[#FCF8F2] shadow-[0_16px_50px_rgba(33,19,13,0.06)] md:min-h-[620px] md:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        <aside className="relative hidden min-h-[620px] overflow-hidden bg-[#21130D] md:block">
          <Image
            src={imageSrc}
            alt=""
            fill
            sizes="(max-width: 1023px) 40vw, 45vw"
            loading="eager"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#21130D]/70" />
          <div className="pointer-events-none absolute inset-6 border border-[#D9B76A]/35 sm:inset-8" />

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.55, ease: "easeOut" }}
            className="relative z-10 flex min-h-[620px] flex-col justify-between p-9 pt-64 text-[#FCF8F2] lg:px-14 lg:pb-14 lg:pt-64"
          >
            <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#E7B83E]">
              A FAMILY TRADITION · 1989
            </p>

            <div className="max-w-lg">
              <span className="mb-5 block h-px w-14 bg-[#C99524]" />
              <h2 className="font-heading text-5xl leading-[0.94] tracking-[-0.04em] lg:text-7xl">
                Tradition
                <br />
                Meets <span className="italic text-[#E7B83E]">Beauty</span>
              </h2>
              <p className="mt-6 max-w-sm font-sans text-sm leading-7 text-[#E2D6CA]">
                A trusted family store bringing timeless style and everyday
                essentials closer to you.
              </p>
            </div>

            <p className="font-heading text-lg italic text-[#D9B76A]">
              Tradition. Elegance. Everything you love.
            </p>
          </motion.div>
        </aside>

        <div className="flex min-w-0 items-center justify-center px-5 py-8 sm:px-10 md:px-8 lg:px-14">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
