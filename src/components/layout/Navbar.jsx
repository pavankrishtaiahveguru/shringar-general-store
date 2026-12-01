"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import ScrollLink from "@/components/common/ScrollLink";
import {
  Search,
  UserRound,
  Heart,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";
import CartDrawer from "@/components/cart/CartDrawer";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

const categories = [
  {
    name: "Imitation Jewellery",
    href: "/category/imitation-jewellery",
  },
  {
    name: "Baby Cradles",
    href: "/category/baby-cradles",
  },
  {
    name: "Fancy Costumes",
    href: "/category/fancy-costumes",
  },
  {
    name: "Cosmetics",
    href: "/category/cosmetics",
  },
  {
    name: "General Store",
    href: "/category/general-store",
  },
  {
    name: "Glass Bangles",
    href: "/category/glass-bangles",
  },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const { getCartItemCount, isCartDrawerOpen, openCartDrawer } = useCart();
  const { wishlistItems } = useWishlist();
  const cartItemCount = getCartItemCount();
  const wishlistCount = wishlistItems.length;
  const hasWishlistItems = wishlistCount > 0;

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const body = document.body;
    const html = document.documentElement;
    const scrollY = window.scrollY;
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    const originalStyles = {
      bodyOverflow: body.style.getPropertyValue("overflow"),
      bodyPosition: body.style.getPropertyValue("position"),
      bodyTop: body.style.getPropertyValue("top"),
      bodyLeft: body.style.getPropertyValue("left"),
      bodyRight: body.style.getPropertyValue("right"),
      bodyWidth: body.style.getPropertyValue("width"),
      bodyPaddingRight: body.style.getPropertyValue("padding-right"),
      htmlOverflow: html.style.getPropertyValue("overflow"),
    };

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";

    if (scrollbarWidth > 0) {
      body.style.paddingRight = `calc(${window.getComputedStyle(body).paddingRight} + ${scrollbarWidth}px)`;
    }

    return () => {
      body.style.overflow = originalStyles.bodyOverflow;
      body.style.position = originalStyles.bodyPosition;
      body.style.top = originalStyles.bodyTop;
      body.style.left = originalStyles.bodyLeft;
      body.style.right = originalStyles.bodyRight;
      body.style.width = originalStyles.bodyWidth;
      body.style.paddingRight = originalStyles.bodyPaddingRight;
      html.style.overflow = originalStyles.htmlOverflow;
      window.scrollTo({ top: scrollY, left: 0, behavior: "instant" });
    };
  }, [mobileMenuOpen]);

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setCategoryOpen(false);
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen((prev) => !prev);
    setCategoryOpen(false);
  };

  return (
    <>
    <header
      className={`${
        mobileMenuOpen ? "fixed lg:sticky" : "sticky"
      } top-0 z-50 w-full bg-[#FCF8F2] text-[#21130D] shadow-[0_1px_12px_rgba(33,19,13,0.08)]`}
    >
      {/* =========================================================
          TOP ANNOUNCEMENT BAR
      ========================================================= */}
      <div className="hidden bg-[#21130D] text-[#F5EBDD] lg:block">
        <div className="mx-auto flex h-9 max-w-[1600px] items-center justify-center px-6">
          <div className="flex items-center gap-6 text-[11px] font-medium tracking-[0.12em]">
            <span className="flex items-center gap-2">
              <span className="text-[#C99524]">✦</span>
              ESTABLISHED IN 1989
            </span>

            <span className="h-3 w-px bg-[#C99524]/50" />

            <span>TRUSTED FAMILY STORE</span>

            <span className="h-3 w-px bg-[#C99524]/50" />

            <span>PREMIUM QUALITY</span>

            <span className="h-3 w-px bg-[#C99524]/50" />

            <span>SHOP WITH CONFIDENCE</span>
          </div>
        </div>
      </div>

      {/* =========================================================
          MAIN NAVBAR
      ========================================================= */}
      <div className="border-b border-[#E5D8C8]">
        <div className="mx-auto flex h-[82px] max-w-[1600px] items-center px-5 sm:px-8 lg:px-12">
          {/* =====================================================
              MOBILE MENU BUTTON
          ===================================================== */}
          <button
            type="button"
            onClick={toggleMobileMenu}
            className="mr-3 flex h-10 w-10 shrink-0 items-center justify-center text-[#21130D] lg:hidden"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="h-6 w-6" strokeWidth={1.7} />
            ) : (
              <Menu className="h-6 w-6" strokeWidth={1.7} />
            )}
          </button>

          {/* =====================================================
              LOGO
          ===================================================== */}
          <ScrollLink
            href="/"
            className="group shrink-0"
            aria-label="Shringar General Store"
            onClick={closeMobileMenu}
          >
            <div className="flex items-center gap-3">
              <Image
                src="/logo/sgs-logo.png"
                alt="Shringar General Store"
                width={58}
                height={58}
                priority
                className="h-20 w-20 object-contain transition-transform duration-300 group-hover:scale-105 sm:h-20 sm:w-20"
              />

              <div className="hidden sm:block">
                <div className="font-heading text-4xl font-bold leading-none tracking-[-0.03em] text-[#C99524]">
                  Shringar
                </div>

                <div className="mt-1 flex items-center gap-2">
                  <span className="h-px w-5 bg-[#C99524]" />

                  <span className="font-sans text-[9px] font-semibold tracking-[0.34em] text-[#6B5A4E]">
                    GENERAL STORE
                  </span>

                  <span className="h-px w-5 bg-[#C99524]" />
                </div>
              </div>
            </div>
          </ScrollLink>

          {/* =====================================================
              DESKTOP NAVIGATION
          ===================================================== */}
          <nav className="ml-auto hidden items-center gap-8 lg:flex xl:gap-10">
            {/* HOME */}
            <ScrollLink
              href="/"
              className="group relative py-7 font-sans text-[12px] font-semibold tracking-[0.12em] text-[#21130D] transition-colors hover:text-[#C99524]"
            >
              HOME
              <span className="absolute bottom-[18px] left-0 h-[2px] w-full origin-left scale-x-0 bg-[#C99524] transition-transform duration-300 group-hover:scale-x-100" />
            </ScrollLink>

            {/* COLLECTIONS */}
            <div
              className="relative"
              onMouseEnter={() => setCategoryOpen(true)}
              onMouseLeave={() => setCategoryOpen(false)}
            >
              <button
                type="button"
                className="group relative flex items-center gap-1.5 py-7 font-sans text-[12px] font-semibold tracking-[0.12em] text-[#21130D] transition-colors hover:text-[#C99524]"
              >
                COLLECTIONS
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${
                    categoryOpen ? "rotate-180" : ""
                  }`}
                />
                <span className="absolute bottom-[18px] left-0 h-[2px] w-full origin-left scale-x-0 bg-[#C99524] transition-transform duration-300 group-hover:scale-x-100" />
              </button>

              {/* Desktop Collections Dropdown */}
              <div
                className={`absolute left-1/2 top-full w-[280px] -translate-x-1/2 border border-[#E5D8C8] bg-[#FCF8F2] p-3 shadow-[0_15px_45px_rgba(33,19,13,0.12)] transition-all duration-200 ${
                  categoryOpen
                    ? "visible translate-y-0 opacity-100"
                    : "invisible -translate-y-2 opacity-0"
                }`}
              >
                <div className="mb-2 border-b border-[#E5D8C8] px-4 pb-3">
                  <span className="font-heading text-xl italic text-[#21130D]">
                    Our Collections
                  </span>
                </div>

                <div className="space-y-1">
                  {categories.map((category) => (
                    <ScrollLink
                      key={category.href}
                      href={category.href}
                      className="group flex items-center justify-between px-4 py-3 font-sans text-[12px] font-medium text-[#6B5A4E] transition-colors hover:bg-[#F5EBDD] hover:text-[#21130D]"
                    >
                      <span>{category.name}</span>

                      <span className="translate-x-[-4px] text-[#C99524] opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100">
                        →
                      </span>
                    </ScrollLink>
                  ))}
                </div>
              </div>
            </div>

            {/* ABOUT */}
            <ScrollLink
              href="/about"
              className="group relative py-7 font-sans text-[12px] font-semibold tracking-[0.12em] text-[#21130D] transition-colors hover:text-[#C99524]"
            >
              ABOUT
              <span className="absolute bottom-[18px] left-0 h-[2px] w-full origin-left scale-x-0 bg-[#C99524] transition-transform duration-300 group-hover:scale-x-100" />
            </ScrollLink>

            {/* CONTACT */}
            <ScrollLink
              href="/contact"
              className="group relative py-7 font-sans text-[12px] font-semibold tracking-[0.12em] text-[#21130D] transition-colors hover:text-[#C99524]"
            >
              CONTACT
              <span className="absolute bottom-[18px] left-0 h-[2px] w-full origin-left scale-x-0 bg-[#C99524] transition-transform duration-300 group-hover:scale-x-100" />
            </ScrollLink>
          </nav>

          {/* =====================================================
              RIGHT ACTIONS
          ===================================================== */}
          <div className="ml-auto flex items-center gap-0.5 sm:gap-1 lg:ml-8 lg:gap-2">
            {/* SEARCH */}
            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              className="flex h-10 w-10 items-center justify-center text-[#21130D] transition-colors hover:text-[#C99524] sm:h-11 sm:w-11"
              aria-label="Search"
              aria-expanded={searchOpen}
            >
              <Search className="h-[21px] w-[21px] stroke-[1.5]" />
            </button>

            {/* ACCOUNT - DESKTOP */}
            <ScrollLink
              href="/account"
              className="hidden h-11 w-11 items-center justify-center text-[#21130D] transition-colors hover:text-[#C99524] lg:flex"
              aria-label="Account"
            >
              <UserRound className="h-[21px] w-[21px] stroke-[1.5]" />
            </ScrollLink>

            {/* WISHLIST - DESKTOP + MOBILE */}
            <ScrollLink
              href="/wishlist"
              onClick={closeMobileMenu}
              className={`relative flex h-10 w-10 items-center justify-center transition-colors hover:text-[#C99524] sm:h-11 sm:w-11 ${
                hasWishlistItems ? "text-[#C99524]" : "text-[#21130D]"
              }`}
              aria-label={
                wishlistCount > 0
                  ? `Wishlist, ${wishlistCount} ${
                      wishlistCount === 1 ? "item" : "items"
                    }`
                  : "Wishlist"
              }
            >
              <Heart
                className="h-[21px] w-[21px] stroke-[1.5]"
                fill={hasWishlistItems ? "currentColor" : "none"}
              />

              {wishlistCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#C99524] px-1 font-sans text-[9px] font-bold text-[#21130D]"
                >
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              )}
            </ScrollLink>

            {/* CART */}
            <button
              type="button"
              onClick={() => {
                closeMobileMenu();
                openCartDrawer();
              }}
              className="relative flex h-10 w-10 items-center justify-center text-[#21130D] transition-colors hover:text-[#C99524] sm:h-11 sm:w-11"
              aria-label="Shopping cart"
              aria-haspopup="dialog"
              aria-expanded={isCartDrawerOpen}
            >
              <ShoppingBag className="h-[21px] w-[21px] stroke-[1.5]" />

              {cartItemCount > 0 && (
                <span className="absolute right-0 top-0 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#C99524] px-1 font-sans text-[9px] font-bold text-[#21130D]">
                  {cartItemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================
          SEARCH PANEL
      ========================================================= */}
      <div
        className={`overflow-hidden border-b border-[#E5D8C8] bg-[#F5EBDD] transition-all duration-300 ${
          searchOpen ? "max-h-24 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="mx-auto flex max-w-[900px] items-center gap-3 px-5 py-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8B7E]" />

            <input
              type="search"
              placeholder="Search jewellery, costumes, cosmetics and more..."
              className="h-12 w-full border border-[#D9C9B8] bg-[#FCF8F2] pl-11 pr-4 font-sans text-sm text-[#21130D] outline-none placeholder:text-[#9A8B7E] focus:border-[#C99524]"
            />
          </div>

          <button
            type="button"
            className="h-12 bg-[#21130D] px-6 font-sans text-[11px] font-semibold tracking-[0.14em] text-[#F5EBDD] transition-colors hover:bg-[#C99524] hover:text-[#21130D]"
          >
            SEARCH
          </button>
        </div>
      </div>

      {/* =========================================================
          MOBILE NAVIGATION
      ========================================================= */}
      <div
        className={`overflow-hidden border-b border-[#E5D8C8] bg-[#FCF8F2] transition-all duration-300 lg:hidden ${
          mobileMenuOpen
            ? "max-h-[calc(100dvh-82px)] opacity-100"
            : "max-h-0 opacity-0"
        }`}
      >
        <nav className="max-h-[calc(100dvh-82px)] touch-pan-y overflow-y-auto overscroll-y-contain px-5 py-5">
          {/* =====================================================
              MAIN NAVIGATION LINKS
          ===================================================== */}

          {/* HOME */}
          <ScrollLink
            href="/"
            onClick={closeMobileMenu}
            className="flex items-center justify-between border-b border-[#E5D8C8] py-4 font-sans text-sm font-semibold tracking-[0.08em] text-[#21130D] transition-colors hover:text-[#C99524]"
          >
            <span>HOME</span>

            <span className="text-[#C99524]">→</span>
          </ScrollLink>

          {/* =====================================================
              COLLECTIONS
          ===================================================== */}
          <button
            type="button"
            onClick={() => setCategoryOpen((prev) => !prev)}
            className="flex w-full items-center justify-between border-b border-[#E5D8C8] py-4 font-sans text-sm font-semibold tracking-[0.08em] text-[#21130D] transition-colors hover:text-[#C99524]"
            aria-expanded={categoryOpen}
          >
            <span>COLLECTIONS</span>

            <ChevronDown
              className={`h-4 w-4 text-[#C99524] transition-transform duration-300 ${
                categoryOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* =====================================================
              MOBILE CATEGORY DROPDOWN
          ===================================================== */}
          <div
            className={`overflow-hidden transition-all duration-300 ${
              categoryOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
            }`}
          >
            <div className="ml-3 border-l border-[#E5D8C8] pl-4">
              {categories.map((category) => (
                <ScrollLink
                  key={category.href}
                  href={category.href}
                  onClick={closeMobileMenu}
                  className="group flex items-center justify-between border-b border-[#E5D8C8]/60 py-3.5 font-sans text-[13px] font-medium text-[#6B5A4E] transition-colors hover:text-[#C99524]"
                >
                  <span>{category.name}</span>

                  <span className="text-[#C99524] transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </ScrollLink>
              ))}
            </div>
          </div>

          {/* ABOUT */}
          <ScrollLink
            href="/about"
            onClick={closeMobileMenu}
            className="flex items-center justify-between border-b border-[#E5D8C8] py-4 font-sans text-sm font-semibold tracking-[0.08em] text-[#21130D] transition-colors hover:text-[#C99524]"
          >
            <span>ABOUT</span>

            <span className="text-[#C99524]">→</span>
          </ScrollLink>

          {/* CONTACT */}
          <ScrollLink
            href="/contact"
            onClick={closeMobileMenu}
            className="flex items-center justify-between border-b border-[#E5D8C8] py-4 font-sans text-sm font-semibold tracking-[0.08em] text-[#21130D] transition-colors hover:text-[#C99524]"
          >
            <span>CONTACT</span>

            <span className="text-[#C99524]">→</span>
          </ScrollLink>

          {/* =====================================================
              ACCOUNT
          ===================================================== */}
          <div className="mt-5">
            <ScrollLink
              href="/account"
              onClick={closeMobileMenu}
              className="flex w-full items-center justify-center gap-2 border border-[#D9C9B8] py-3.5 font-sans text-[11px] font-semibold tracking-[0.12em] text-[#21130D] transition-colors hover:border-[#C99524] hover:text-[#C99524]"
            >
              <UserRound className="h-4 w-4" />
              ACCOUNT
            </ScrollLink>
          </div>
        </nav>
      </div>
    </header>
    <CartDrawer />
    </>
  );
}
