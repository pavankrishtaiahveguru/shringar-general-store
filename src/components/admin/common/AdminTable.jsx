"use client";

import { FiSearch } from "react-icons/fi";

export function AdminEmptyState({ title = "No records found", description = "Try changing the filters or add a new record." }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center px-6 py-10 text-center">
      <p className="font-heading text-xl text-[#21130D]">{title}</p>
      <p className="mt-2 max-w-sm text-sm leading-6 text-[#6B5A4E]">{description}</p>
    </div>
  );
}

export function AdminSearch({ value, onChange, placeholder = "Search..." }) {
  return (
    <label className="relative block min-w-0 flex-1 md:max-w-sm">
      <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8B7E]" />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="min-h-10 w-full border border-[#E5D8C8] bg-white pl-10 pr-3 text-sm text-[#21130D] outline-none focus:border-[#C99524]" />
    </label>
  );
}

export function StatusBadge({ status }) {
  const normalized = String(status || "").toLowerCase();
  const colors =
    ["active", "available", "approved", "paid", "delivered", "in stock", "confirmed"].includes(normalized)
      ? "border-[#C6D9C6] bg-[#EFF6EE] text-[#456B43]"
      : ["pending", "processing", "draft", "low stock"].includes(normalized)
        ? "border-[#E6D5A9] bg-[#FBF5E6] text-[#8B681B]"
        : "border-[#E6C7C2] bg-[#FBF0EE] text-[#9A5147]";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${colors}`}>{status}</span>;
}

export default function AdminTable({ columns, rows, emptyTitle, emptyDescription }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#E5D8C8] bg-[#F5EBDD]/60">
            {columns.map((column) => <th key={column} className="px-4 py-3 text-[9px] font-bold tracking-[0.16em] text-[#6B5A4E]">{column}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length ? rows : (
            <tr>
              <td colSpan={columns.length}>
                <AdminEmptyState title={emptyTitle} description={emptyDescription} />
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
