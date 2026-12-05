"use client";

import Link from "next/link";

export default function AdminBreadcrumbs({ title }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-[#9A8B7E]">
      <Link href="/admin" className="hover:text-[#C99524]">Admin</Link>
      <span>/</span>
      <span className="text-[#6B5A4E]">{title}</span>
    </nav>
  );
}
