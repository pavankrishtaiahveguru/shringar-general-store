"use client";

import Link from "next/link";
import { FiArrowLeft, FiHome, FiShoppingBag } from "react-icons/fi";

export default function NotFound() {
  const handleGoBack = () => {
    window.history.back();
  };

  return (
    <main className="flex min-h-[calc(100dvh-82px)] items-center justify-center bg-[#FCF8F2] px-5 py-12 lg:min-h-[calc(100dvh-118px)] sm:py-20">
      <div className="mx-auto w-full max-w-3xl text-center">
        {/* Brand Label */}
        <div className="mb-8 flex items-center justify-center gap-2 sm:gap-4">
          <span className="h-px w-8 bg-[#C99524] sm:w-16" />

          <span className="font-sans text-[9px] font-semibold tracking-[0.2em] text-[#C99524] sm:text-[10px] sm:tracking-[0.35em]">
            SHRINGAR GENERAL STORE
          </span>

          <span className="h-px w-8 bg-[#C99524] sm:w-16" />
        </div>

        {/* 404 */}
        <div className="relative">
          <span className="font-heading text-[clamp(7rem,40vw,12.5rem)] font-medium leading-none tracking-[-0.06em] text-[#21130D] sm:text-[200px]">
            404
          </span>

          <span className="absolute left-1/2 top-1/2 h-px w-32 -translate-x-1/2 rotate-[-8deg] bg-[#C99524]" />
        </div>

        {/* Heading */}
        <h1 className="mt-2 font-heading text-[clamp(2rem,10vw,3rem)] leading-tight text-[#21130D] sm:text-5xl">
          Page Not Found
        </h1>

        {/* Description */}
        <p className="mx-auto mt-5 max-w-xl font-sans text-sm leading-7 text-[#6B5A4E] sm:text-base">
          The page you are looking for may have been moved, removed, or is
          temporarily unavailable. Let us help you find your way back.
        </p>

        {/* Actions */}
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {/* Home */}
          <Link
            href="/"
            className="inline-flex h-12 items-center justify-center gap-2 bg-[#21130D] px-7 font-sans text-[10px] font-bold tracking-[0.16em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D]"
          >
            <FiHome className="h-4 w-4" />
            BACK TO HOME
          </Link>

          {/* Shop */}
          <Link
            href="/category/imitation-jewellery"
            className="inline-flex h-12 items-center justify-center gap-2 border border-[#C99524] px-7 font-sans text-[10px] font-bold tracking-[0.16em] text-[#21130D] transition-all duration-300 hover:bg-[#C99524]"
          >
            <FiShoppingBag className="h-4 w-4" />
            SHOP COLLECTION
          </Link>
        </div>

        {/* Go Back */}
        <button
          type="button"
          onClick={handleGoBack}
          className="mt-7 inline-flex items-center gap-2 font-sans text-xs font-medium text-[#8F7D70] transition-colors hover:text-[#C99524]"
        >
          <FiArrowLeft className="h-4 w-4" />
          Go back to previous page
        </button>

        {/* Decorative Divider */}
        <div className="mx-auto mt-14 flex items-center justify-center gap-3">
          <span className="h-1 w-1 rotate-45 bg-[#C99524]" />

          <span className="h-px w-20 bg-[#E5D8C8]" />

          <span className="h-1.5 w-1.5 rotate-45 border border-[#C99524]" />

          <span className="h-px w-20 bg-[#E5D8C8]" />

          <span className="h-1 w-1 rotate-45 bg-[#C99524]" />
        </div>

        {/* Tagline */}
        <p className="mt-5 font-heading text-lg italic text-[#9A8B7E]">
          Tradition. Elegance. Everything you love.
        </p>
      </div>
    </main>
  );
}
