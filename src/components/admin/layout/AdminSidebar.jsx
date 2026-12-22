"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  FiBarChart2, FiBox, FiGrid, FiLayers, FiPackage, FiShoppingBag,
  FiUsers, FiStar, FiTag, FiImage, FiInstagram,
  FiExternalLink, FiLogOut, FiX, FiBell, FiRotateCcw, FiMail,
} from "react-icons/fi";
import { toast } from "sonner";
import { apiRequest } from "@/lib/apiClient";

const items = [
  { label: "Dashboard", href: "/admin", icon: FiBarChart2 },
  { label: "Products", href: "/admin/products", icon: FiBox },
  { label: "Categories", href: "/admin/categories", icon: FiGrid },
  { label: "Subcategories", href: "/admin/subcategories", icon: FiLayers },
  { label: "Nested Subcategories", href: "/admin/nested-subcategories", icon: FiLayers },
  { label: "Inventory", href: "/admin/inventory", icon: FiPackage },
  { label: "Orders", href: "/admin/orders", icon: FiShoppingBag },
  { label: "Returns & Exchanges", href: "/admin/returns-exchanges", icon: FiRotateCcw },
  { label: "Email Templates", href: "/admin/email-templates", icon: FiMail },
  { label: "Customers", href: "/admin/customers", icon: FiUsers },
  { label: "Reviews", href: "/admin/reviews", icon: FiStar },
  { label: "Coupons", href: "/admin/coupons", icon: FiTag },
  { label: "Important Notices", href: "/admin/notices", icon: FiBell },
  { label: "Banners", href: "/admin/banners", icon: FiImage },
  { label: "Instagram Reels", href: "/admin/instagram-reels", icon: FiInstagram },
];

export default function AdminSidebar({ open, onClose, onLoggedOut }) {
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    try {
      await apiRequest("admin/auth/logout", { method: "POST" });
      onLoggedOut();
      router.replace("/admin/login");
    } catch {
      toast.error("Unable to log out right now. Please try again.");
    }
  };

  return (
    <>
      {open && <button type="button" aria-label="Close sidebar" onClick={onClose} className="fixed inset-0 z-[59] bg-[#21130D]/40 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-[60] flex w-[260px] flex-col bg-[#21130D] text-[#FCF8F2] transition-transform duration-300 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link href="/admin" onClick={onClose} className="flex items-center gap-3">
            <Image
              src="/logo/sgs-logo.png"
              alt="Shringar General Store logo"
              width={40}
              height={40}
              priority
              className="h-10 w-10 shrink-0 object-contain"
            />
            <div>
              <p className="font-heading text-lg leading-none">Shringar</p>
              <p className="mt-1 text-[8px] font-bold tracking-[0.22em] text-[#C99524]">ADMIN PANEL</p>
            </div>
          </Link>
          <button type="button" onClick={onClose} aria-label="Close menu" className="flex h-9 w-9 items-center justify-center lg:hidden"><FiX /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-none" aria-label="Admin navigation">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} onClick={onClose} className={`mb-1 flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${active ? "bg-[#C99524] text-[#21130D]" : "text-[#C9B9AA] hover:bg-white/5 hover:text-[#F5EBDD]"}`}>
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <Link href="/" className="flex min-h-11 items-center gap-3 px-3 text-sm text-[#C9B9AA] hover:text-[#F5EBDD]"><FiExternalLink className="h-4 w-4" /> View Store</Link>
          <button type="button" onClick={logout} className="flex min-h-11 w-full items-center gap-3 px-3 text-sm text-[#C9B9AA] hover:text-white"><FiLogOut className="h-4 w-4" /> Logout</button>
        </div>
      </aside>
    </>
  );
}
