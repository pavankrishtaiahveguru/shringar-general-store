"use client";

import { FiMenu } from "react-icons/fi";

export default function AdminHeader({ onMenu, adminName }) {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#E5D8C8] bg-[#FCF8F2]/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <button type="button" onClick={onMenu} aria-label="Open admin menu" className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5D8C8] lg:hidden"><FiMenu className="h-5 w-5" /></button>
      <div className="hidden sm:block">
        <p className="text-[9px] font-bold tracking-[0.18em] text-[#9A8B7E]">SHRINGAR GENERAL STORE</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex h-10 items-center gap-2 rounded-xl border border-[#E5D8C8] px-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5EBDD] text-xs font-bold text-[#C99524]">A</span>
          <span className="hidden text-xs font-semibold text-[#21130D] sm:block">{adminName}</span>
        </div>
      </div>
    </header>
  );
}
