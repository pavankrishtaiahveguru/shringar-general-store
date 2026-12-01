"use client";

import Link from "next/link";
import { FiArrowLeft, FiArrowRight, FiMail } from "react-icons/fi";

export default function AccountNotFound({ onTryAnotherEmail }) {
  return (
    <div>
      <div className="mb-5 flex h-11 w-11 items-center justify-center border border-[#D9B76A] bg-[#F5EBDD] text-[#A36D29]">
        <FiMail aria-hidden="true" className="h-5 w-5" />
      </div>
      <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
        SHRINGAR GENERAL STORE
      </p>
      <h1 className="mt-2 font-heading text-3xl leading-tight text-[#21130D] sm:text-4xl">
        Email Not Found
      </h1>
      <p className="mt-3 font-sans text-sm leading-6 text-[#6B5A4E]">
        We couldn&apos;t find an account with this email.
      </p>
      <p className="mt-1 font-sans text-sm leading-6 text-[#6B5A4E]">
        Create an account to continue shopping.
      </p>

      <Link
        href="/signup"
        className="group mt-7 inline-flex min-h-12 w-full items-center justify-between gap-3 bg-[#21130D] px-5 font-sans text-[9px] font-bold tracking-[0.17em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
      >
        CREATE ACCOUNT
        <FiArrowRight
          aria-hidden="true"
          className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
        />
      </Link>

      <button
        type="button"
        onClick={onTryAnotherEmail}
        className="mt-4 inline-flex min-h-11 items-center gap-2 font-sans text-xs font-semibold text-[#6B5A4E] transition-colors hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
      >
        <FiArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        Try another email
      </button>
    </div>
  );
}
