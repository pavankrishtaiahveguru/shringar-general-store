"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, House, ShoppingBag, UserRound } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useGuestSession } from "@/context/GuestSessionContext";
import { WHATSAPP_CHAT_URL } from "@/lib/whatsapp";

const navItemClassName =
  "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-action px-1 text-[#6B5A4E] transition-colors duration-200 hover:bg-[#F5EBDD] hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C99524]";
const iconClassName = "h-5 w-5 shrink-0 transition-all duration-200";
const labelClassName =
  "font-sans text-[9px] font-semibold tracking-[0.04em] transition-colors duration-200";

function isRouteOrChild(pathname, route) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

function ActiveIndicator({ active }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-1 h-1 w-1 rounded-full bg-[#C99524] transition-[opacity,transform] duration-200 ease-out ${
        active ? "scale-100 opacity-100" : "scale-0 opacity-0"
      }`}
    />
  );
}

export default function MobileBottomNav() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const { status } = useCustomerAuth();
  const { guest, ready: guestReady } = useGuestSession();
  const isGuestMode =
    status !== "authenticated" && guestReady && Boolean(guest);
  const isHomeActive = pathname === "/";
  const isShopActive = ["/shop", "/products", "/category", "/product"].some(
    (route) => isRouteOrChild(pathname, route),
  );
  const isAccountActive = ["/account", "/login", "/signup"].some((route) =>
    isRouteOrChild(pathname, route),
  );
  const isWishlistActive = isRouteOrChild(pathname, "/wishlist");

  const navigateToAccount = () => {
    if (status === "loading" || !guestReady) return;
    router.push(
      status === "authenticated" || guest
        ? "/account"
        : "/login?redirect=%2Faccount",
    );
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5D8C8]/70 bg-[#FCF8F2]/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_18px_rgba(33,19,13,0.06)] backdrop-blur-sm lg:hidden"
    >
      <div className="flex h-16 w-full items-center justify-around px-1.5">
        <Link
          href="/"
          aria-label="Home"
          aria-current={isHomeActive ? "page" : undefined}
          className={`${navItemClassName} ${
            isHomeActive ? "text-[#C99524]" : ""
          }`}
        >
          <ActiveIndicator active={isHomeActive} />
          <House
            aria-hidden="true"
            className={iconClassName}
            strokeWidth={isHomeActive ? 2.3 : 1.8}
          />
          <span className={labelClassName}>Home</span>
        </Link>

        <Link
          href="/shop"
          aria-label="Shop"
          aria-current={isShopActive ? "page" : undefined}
          className={`${navItemClassName} ${
            isShopActive ? "text-[#C99524]" : ""
          }`}
        >
          <ActiveIndicator active={isShopActive} />
          <ShoppingBag
            aria-hidden="true"
            className={iconClassName}
            strokeWidth={isShopActive ? 2.3 : 1.8}
          />
          <span className={labelClassName}>Shop</span>
        </Link>

        <button
          type="button"
          onClick={navigateToAccount}
          disabled={status === "loading" || !guestReady}
          aria-label={isGuestMode ? "Guest account options" : "Account"}
          aria-current={isAccountActive ? "page" : undefined}
          className={`${navItemClassName} ${
            isAccountActive ? "text-[#C99524]" : ""
          } disabled:cursor-wait disabled:opacity-60`}
        >
          <ActiveIndicator active={isAccountActive} />
          <UserRound
            aria-hidden="true"
            className={iconClassName}
            strokeWidth={isAccountActive ? 2.3 : 1.8}
          />
          <span className={labelClassName}>
            {isGuestMode ? "Guest" : "Account"}
          </span>
        </button>

        <Link
          href="/wishlist"
          aria-label="Wishlist"
          aria-current={isWishlistActive ? "page" : undefined}
          className={`${navItemClassName} ${
            isWishlistActive ? "text-[#C99524]" : ""
          }`}
        >
          <ActiveIndicator active={isWishlistActive} />
          <Heart
            aria-hidden="true"
            className={iconClassName}
            strokeWidth={isWishlistActive ? 2.3 : 1.8}
            fill={isWishlistActive ? "currentColor" : "none"}
          />
          <span className={labelClassName}>Wishlist</span>
        </Link>

        <a
          href={WHATSAPP_CHAT_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Shringar General Store on WhatsApp"
          className={navItemClassName}
        >
          <FaWhatsapp aria-hidden="true" className="h-5 w-5 shrink-0 text-[#25D366]" />
          <span className={labelClassName}>WhatsApp</span>
        </a>
      </div>
    </nav>
  );
}
