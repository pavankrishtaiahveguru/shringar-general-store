"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import AnimatedElement from "@/components/common/AnimatedElement";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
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
import SearchBox from "@/components/layout/SearchBox";
import CartDrawer from "@/components/cart/CartDrawer";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useCustomerAuth } from "@/context/CustomerAuthContext";
import { useGuestSession } from "@/context/GuestSessionContext";
import { useCategories } from "@/context/CategoriesContext";

export default function Navbar() {
  const shouldReduceMotion = useReducedMotionPreference();
  const router = useRouter();
  const { status } = useCustomerAuth();
  const { guest, ready: guestReady } = useGuestSession();
  const { categories, status: categoriesStatus } = useCategories();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const mobileMenuTriggerRef = useRef(null);
  const drawerRef = useRef(null);
  const { getCartItemCount, isCartDrawerOpen, openCartDrawer } = useCart();
  const { wishlistItems } = useWishlist();
  const cartItemCount = getCartItemCount();
  const wishlistCount = wishlistItems.length;
  const hasWishlistItems = wishlistCount > 0;
  const isGuestMode =
    status !== "authenticated" && guestReady && Boolean(guest);

  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY > 20;
      setIsScrolled((current) => (current === scrolled ? current : scrolled));
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
    setCategoryOpen(false);
  }, []);

  const navigateToAccount = () => {
    if (status === "loading" || !guestReady) {
      return;
    }
    if (status === "authenticated" || guest) {
      router.push("/account");
      return;
    }
    router.push("/login?redirect=%2Faccount");
  };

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

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const menuTrigger = mobileMenuTriggerRef.current;
    menuTrigger?.focus({ preventScroll: true });
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMobileMenu();
        return;
      }

      if (event.key !== "Tab") return;
      const focusableSelector =
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
      const focusableElements = [
        ...Array.from(
          menuTrigger?.closest("header")?.querySelectorAll(focusableSelector) ||
            [],
        ),
        ...Array.from(
          drawerRef.current?.querySelectorAll(focusableSelector) || [],
        ),
      ].filter(
        (element) =>
          element.getClientRects().length > 0 && !element.closest("[inert]"),
      );
      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      menuTrigger?.focus({ preventScroll: true });
    };
  }, [mobileMenuOpen, closeMobileMenu]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktopQuery.matches) closeMobileMenu();
    };
    desktopQuery.addEventListener("change", closeOnDesktop);
    return () => desktopQuery.removeEventListener("change", closeOnDesktop);
  }, [closeMobileMenu]);

  const toggleMobileMenu = () => {
    setMobileMenuOpen((prev) => !prev);
    setCategoryOpen(false);
    setSearchOpen(false);
  };

  return (
    <>
      <header
        className={`${
          mobileMenuOpen ? "fixed lg:sticky" : "sticky"
        } left-0 top-0 z-50 w-full text-[#21130D]`}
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
        <div
          className="sgs-nav-glass border-b border-white/[0.18] bg-[rgba(251,248,242,0.10)] backdrop-blur-[20px] backdrop-saturate-[1.6] max-lg:rounded-b-[24px] max-lg:shadow-[0_6px_18px_rgba(33,19,13,0.10)]"
        >
          <div className="mx-auto flex h-[82px] max-w-[1600px] items-center px-5 sm:px-8 lg:px-12">
            {/* =====================================================
              MOBILE MENU BUTTON
          ===================================================== */}
            <button
              type="button"
              onClick={toggleMobileMenu}
              ref={mobileMenuTriggerRef}
              className="mr-3 flex h-10 w-10 shrink-0 items-center justify-center text-[#21130D] lg:hidden"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={mobileMenuOpen ? "close" : "menu"}
                  initial={
                    shouldReduceMotion ? false : { rotate: -90, opacity: 0 }
                  }
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={
                    shouldReduceMotion ? undefined : { rotate: 90, opacity: 0 }
                  }
                  transition={{ duration: shouldReduceMotion ? 0 : 0.16 }}
                  className="flex items-center justify-center"
                >
                  {mobileMenuOpen ? (
                    <X className="h-6 w-6" strokeWidth={1.7} />
                  ) : (
                    <Menu className="h-6 w-6" strokeWidth={1.7} />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>

            {/* =====================================================
              LOGO
          ===================================================== */}
            <ScrollLink
              href="/"
              className="group flex min-w-0 flex-1 items-center justify-center lg:flex-none lg:justify-start"
              aria-label="Shringar General Store"
              onClick={closeMobileMenu}
            >
              <AnimatedElement
                animation="scale"
                trigger="mount"
                duration={0.8}
                delay={0.15}
                whileHover={{ scale: 1.03 }}
                shimmer
                shimmerDuration={3000}
                shimmerInterval={1500}
                shimmerMask="/logo/logo.png"
                className="relative h-[76px] w-[clamp(170px,52vw,230px)] shrink-0 sm:h-[82px] sm:w-[250px] md:w-[280px] lg:h-[76px] lg:w-[280px]"
              >
                <Image
                  src="/logo/logo.png"
                  alt="Shringar General Store"
                  fill
                  priority
                  sizes="(max-width: 640px) 38vw, (max-width: 1023px) 210px, 240px"
                  className="object-contain object-center"
                />
              </AnimatedElement>
            </ScrollLink>

            {/* =====================================================
              DESKTOP NAVIGATION
          ===================================================== */}
            <nav className="ml-auto hidden items-center gap-3 lg:flex lg:max-xl:[&_a]:tracking-[0.04em] lg:max-xl:[&_button]:tracking-[0.04em] xl:gap-10">
              {/* HOME */}
              <ScrollLink
                href="/"
                className="group relative py-7 font-sans text-[12px] font-semibold tracking-[0.12em] text-[#21130D] transition-colors hover:text-[#C99524]"
              >
                HOME
                <span className="absolute bottom-[18px] left-0 h-[2px] w-full origin-left scale-x-0 bg-[#C99524] transition-transform duration-300 group-hover:scale-x-100" />
              </ScrollLink>

              <ScrollLink
                href="/shop"
                className="group relative py-7 font-sans text-[12px] font-semibold tracking-[0.12em] text-[#21130D] transition-colors hover:text-[#C99524]"
              >
                SHOP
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
                  className={`nav-dropdown-viewport absolute left-1/2 top-full w-[280px] -translate-x-1/2 overflow-y-auto rounded-card border border-[#E5D8C8] bg-[#FCF8F2] p-3 shadow-[0_15px_45px_rgba(33,19,13,0.12)] transition-all duration-200 ${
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
                        key={category.id}
                        href={`/category/${category.slug}`}
                        className="group flex items-center justify-between px-4 py-3 font-sans text-[12px] font-medium text-[#6B5A4E] transition-colors hover:bg-[#F5EBDD] hover:text-[#21130D]"
                      >
                        <span className="type-name text-[14px]">{category.name}</span>

                        <span className="translate-x-[-4px] text-[#C99524] opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100">
                          →
                        </span>
                      </ScrollLink>
                    ))}
                    {categories.length === 0 && (
                      <p
                        role={categoriesStatus === "error" ? "alert" : "status"}
                        className="px-4 py-3 font-sans text-xs text-[#6B5A4E]"
                      >
                        {categoriesStatus === "loading"
                          ? "Loading collections..."
                          : categoriesStatus === "error"
                            ? "Collections are unavailable right now."
                            : "No active collections are available."}
                      </p>
                    )}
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

              {/* TRACK ORDER */}
              <ScrollLink
                href="/track-order"
                className="group relative whitespace-nowrap py-7 font-sans text-[12px] font-semibold tracking-[0.12em] text-[#21130D] transition-colors hover:text-[#C99524]"
              >
                TRACK<span className="hidden xl:inline">&nbsp;ORDER</span>
                <span className="absolute bottom-[18px] left-0 h-[2px] w-full origin-left scale-x-0 bg-[#C99524] transition-transform duration-300 group-hover:scale-x-100" />
              </ScrollLink>

              {/* RETURNS */}
              <ScrollLink
                href="/return-exchange"
                className="group relative py-7 font-sans text-[12px] font-semibold tracking-[0.12em] text-[#21130D] transition-colors hover:text-[#C99524]"
              >
                RETURNS
                <span className="absolute bottom-[18px] left-0 h-[2px] w-full origin-left scale-x-0 bg-[#C99524] transition-transform duration-300 group-hover:scale-x-100" />
              </ScrollLink>
            </nav>

            {/* =====================================================
              RIGHT ACTIONS
          ===================================================== */}
            <div className="ml-auto flex items-center gap-0.5 sm:gap-1 lg:ml-3 lg:gap-1 xl:ml-8 xl:gap-2">
              {/* SEARCH */}
              <button
                type="button"
                onClick={() => {
                  if (mobileMenuOpen) closeMobileMenu();
                  setSearchOpen((prev) => !prev);
                }}
                className="flex h-10 w-10 items-center justify-center text-[#21130D] transition-colors hover:text-[#C99524] sm:h-11 sm:w-11"
                aria-label="Search"
                aria-expanded={searchOpen}
              >
                <Search className="h-[21px] w-[21px] stroke-[1.5]" />
              </button>

              {/* ACCOUNT - DESKTOP */}
              <button
                type="button"
                onClick={navigateToAccount}
                disabled={status === "loading" || !guestReady}
                title={isGuestMode ? `Guest shopping as ${guest.name}` : "Account"}
                className="relative hidden h-11 w-11 items-center justify-center text-[#21130D] transition-colors hover:text-[#C99524] disabled:cursor-wait disabled:opacity-60 lg:flex"
                aria-label={isGuestMode ? "Guest account options" : "Account"}
              >
                <UserRound className="h-[21px] w-[21px] stroke-[1.5]" />
                {isGuestMode && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 bg-[#C99524] px-1 font-sans text-[6px] font-bold leading-3 tracking-[0.08em] text-[#21130D]"
                  >
                    GUEST
                  </span>
                )}
              </button>

              {/* WISHLIST - DESKTOP */}
              <ScrollLink
                href="/wishlist"
                onClick={closeMobileMenu}
                className={`relative hidden h-10 w-10 items-center justify-center transition-colors hover:text-[#C99524] sm:h-11 sm:w-11 lg:flex ${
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
          className={`border-b border-[#E5D8C8] bg-[#F5EBDD] transition-all duration-300 ${
            searchOpen
              ? "max-h-24 overflow-visible opacity-100"
              : "max-h-0 overflow-hidden opacity-0"
          }`}
        >
          {searchOpen && <SearchBox onClose={() => setSearchOpen(false)} />}
        </div>
      </header>
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.button
            key="mobile-menu-overlay"
            type="button"
            aria-label="Close mobile navigation"
            onClick={closeMobileMenu}
            tabIndex={-1}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
            className="fixed inset-x-0 bottom-0 top-[83.25px] z-[60] bg-[#21130D]/55 lg:hidden"
          />
        )}
        {mobileMenuOpen && (
          <motion.aside
            key="mobile-navigation-drawer"
            id="mobile-navigation-drawer"
            ref={drawerRef}
            aria-label="Mobile navigation drawer"
            initial={shouldReduceMotion ? false : { x: "-100%" }}
            animate={{ x: 0 }}
            exit={shouldReduceMotion ? undefined : { x: "-100%" }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mobile-menu-viewport fixed bottom-0 left-0 top-[83.25px] z-[70] flex w-[70vw] max-w-none flex-col overflow-hidden rounded-none border-r border-[#E5D8C8] bg-[#FCF8F2] shadow-[12px_0_40px_rgba(33,19,13,0.2)] lg:hidden"
          >
            <nav
              className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-y-contain px-5 py-5"
              aria-label="Mobile navigation"
            >
              <ScrollLink
                href="/"
                onClick={closeMobileMenu}
                className="flex items-center justify-between border-b border-[#E5D8C8] py-4 font-sans text-sm font-semibold tracking-[0.08em] text-[#21130D] transition-colors hover:text-[#C99524]"
              >
                <span>HOME</span>
                <span className="text-[#C99524]">→</span>
              </ScrollLink>

              <button
                type="button"
                onClick={() => setCategoryOpen((prev) => !prev)}
                className="flex w-full items-center justify-between border-b border-[#E5D8C8] py-4 font-sans text-sm font-semibold tracking-[0.08em] text-[#21130D] transition-colors hover:text-[#C99524]"
                aria-expanded={categoryOpen}
                aria-controls="mobile-category-links"
              >
                <span>COLLECTIONS</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#C99524] transition-transform duration-300 ${
                    categoryOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                id="mobile-category-links"
                aria-hidden={!categoryOpen}
                inert={!categoryOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ${
                  categoryOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="ml-3 border-l border-[#E5D8C8] pl-4">
                    {categories.map((category) => (
                      <ScrollLink
                        key={category.id}
                        href={`/category/${category.slug}`}
                        onClick={closeMobileMenu}
                        className="group flex items-center justify-between border-b border-[#E5D8C8]/60 py-3.5 font-sans text-[13px] font-medium text-[#6B5A4E] transition-colors hover:text-[#C99524]"
                      >
                        <span className="type-name text-[14px]">{category.name}</span>
                        <span className="text-[#C99524] transition-transform duration-300 group-hover:translate-x-1">
                          →
                        </span>
                      </ScrollLink>
                    ))}
                    {categories.length === 0 && (
                      <p
                        role={categoriesStatus === "error" ? "alert" : "status"}
                        className="py-3.5 font-sans text-xs text-[#6B5A4E]"
                      >
                        {categoriesStatus === "loading"
                          ? "Loading collections..."
                          : categoriesStatus === "error"
                            ? "Collections are unavailable right now."
                            : "No active collections are available."}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <ScrollLink
                href="/about"
                onClick={closeMobileMenu}
                className="flex items-center justify-between border-b border-[#E5D8C8] py-4 font-sans text-sm font-semibold tracking-[0.08em] text-[#21130D] transition-colors hover:text-[#C99524]"
              >
                <span>ABOUT</span>
                <span className="text-[#C99524]">→</span>
              </ScrollLink>

              <ScrollLink
                href="/contact"
                onClick={closeMobileMenu}
                className="flex items-center justify-between border-b border-[#E5D8C8] py-4 font-sans text-sm font-semibold tracking-[0.08em] text-[#21130D] transition-colors hover:text-[#C99524]"
              >
                <span>CONTACT</span>
                <span className="text-[#C99524]">→</span>
              </ScrollLink>

              <ScrollLink
                href="/track-order"
                onClick={closeMobileMenu}
                className="flex items-center justify-between border-b border-[#E5D8C8] py-4 font-sans text-sm font-semibold tracking-[0.08em] text-[#21130D] transition-colors hover:text-[#C99524]"
              >
                <span>TRACK ORDER</span>
                <span className="text-[#C99524]">→</span>
              </ScrollLink>

              <ScrollLink
                href="/return-exchange"
                onClick={closeMobileMenu}
                className="flex items-center justify-between border-b border-[#E5D8C8] py-4 font-sans text-sm font-semibold tracking-[0.08em] text-[#21130D] transition-colors hover:text-[#C99524]"
              >
                <span>RETURN / EXCHANGE</span>
                <span className="text-[#C99524]">→</span>
              </ScrollLink>
            </nav>
            <div className="shrink-0 border-t border-[#E5D8C8] bg-[#FCF8F2] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => {
                  closeMobileMenu();
                  navigateToAccount();
                }}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-action border border-[#D9C9B8] py-3.5 font-sans text-[11px] font-semibold tracking-[0.12em] text-[#21130D] transition-colors hover:border-[#C99524] hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
              >
                <UserRound className="h-4 w-4" />
                ACCOUNT
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
      <CartDrawer />
    </>
  );
}
