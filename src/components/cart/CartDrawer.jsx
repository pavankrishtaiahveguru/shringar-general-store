"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FiArrowLeft, FiX, FiShoppingBag } from "react-icons/fi";

import { useCart } from "@/context/CartContext";
import CartItem from "./CartItem";
import CartSummary from "./CartSummary";

export default function CartDrawer() {
  const router = useRouter();
  const [checkoutPending, setCheckoutPending] = useState(false);
  const {
    cartItems,
    cartCount,
    subtotal,
    isCartDrawerOpen: open,
    isCartRevalidating,
    canProceedToCheckout,
    refreshCartAvailability,
    closeCartDrawer,
  } = useCart();

  const handleCheckout = async () => {
    setCheckoutPending(true);
    try {
      const result = await refreshCartAvailability();
      if (!result.valid) {
        toast.error("Please review your cart before checkout.", {
          description: result.issues[0]?.message,
        });
        return;
      }
      closeCartDrawer();
      router.push("/checkout");
    } catch (error) {
      toast.error(error.message || "Unable to verify your cart.");
    } finally {
      setCheckoutPending(false);
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      void refreshCartAvailability();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, refreshCartAvailability]);

  useEffect(() => {
    if (!open) return;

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

    const closeOnEscape = (event) => {
      if (event.key === "Escape") closeCartDrawer();
    };
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("keydown", closeOnEscape);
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
  }, [open, closeCartDrawer]);

  return (
    <>
      {/* Overlay */}
      <div
        className={`fixed inset-0 z-[60] bg-[#21130D]/45 transition-opacity duration-300 ${
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
        onClick={closeCartDrawer}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        className={`viewport-h fixed right-0 top-0 z-[70] flex w-full max-w-[440px] flex-col rounded-l-none rounded-tl-none bg-[#FCF8F2] shadow-[-15px_0_50px_rgba(33,19,13,0.15)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-l-overlay sm:rounded-tl-none ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label="Shopping cart"
        aria-hidden={!open}
        aria-modal={open}
        inert={!open}
        role="dialog"
      >
        {/* =====================================================
            HEADER
        ===================================================== */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E5D8C8] px-5 py-5 sm:px-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#C99524]" />

              <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                YOUR CART
              </span>
            </div>

            <h2 className="mt-2 font-heading text-3xl leading-none text-[#21130D]">
              Shopping Bag
            </h2>

            <p className="mt-1 font-sans text-[10px] text-[#9A8B7E]">
              {cartCount} {cartCount === 1 ? "item" : "items"}
            </p>
          </div>

          <button
            type="button"
            onClick={closeCartDrawer}
            aria-label="Close cart"
            className="flex h-10 w-10 items-center justify-center border border-[#E5D8C8] text-[#21130D] transition-all duration-300 hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524]"
          >
            <FiX className="h-5 w-5" />
          </button>
        </div>

        {/* =====================================================
            CART CONTENT
        ===================================================== */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-6">
          {cartItems.length > 0 ? (
            <div>
              {cartItems.map((item) => (
                <CartItem
                  key={`${item.id}-${item.variant || "default"}`}
                  item={item}
                />
              ))}
            </div>
          ) : (
            /* =================================================
               EMPTY CART
            ================================================= */
            <div className="viewport-min-h-60 flex flex-col items-center justify-center text-center">
              <div className="flex h-20 w-20 items-center justify-center border border-[#D9C9B8] bg-[#F5EBDD]">
                <FiShoppingBag className="h-8 w-8 text-[#C99524]" />
              </div>

              <div className="mt-6 flex items-center gap-3">
                <span className="h-px w-8 bg-[#C99524]" />

                <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                  YOUR BAG IS EMPTY
                </span>

                <span className="h-px w-8 bg-[#C99524]" />
              </div>

              <h3 className="mt-4 font-heading text-3xl text-[#21130D]">
                Your cart is empty.
              </h3>

              <p className="mt-3 max-w-xs font-sans text-sm leading-6 text-[#6B5A4E]">
                Discover something beautiful for every occasion.
              </p>

              <Link
                href="/products"
                onClick={closeCartDrawer}
                className="mt-7 inline-flex h-12 items-center gap-3 bg-[#21130D] px-7 font-sans text-[10px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D]"
              >
                CONTINUE SHOPPING
              </Link>
            </div>
          )}
        </div>

        {/* =====================================================
            SUMMARY
        ===================================================== */}
        {cartItems.length > 0 && (
          <div className="shrink-0">
            <CartSummary
              subtotal={subtotal}
              onCheckout={() => void handleCheckout()}
              onViewCart={closeCartDrawer}
              checkoutDisabled={
                checkoutPending ||
                isCartRevalidating ||
                !canProceedToCheckout
              }
              checkoutLabel={
                checkoutPending ? "CHECKING STOCK..." : "CHECKOUT"
              }
            />
          </div>
        )}

        {/* =====================================================
            CONTINUE SHOPPING
        ===================================================== */}
        {cartItems.length > 0 && (
          <div className="shrink-0 border-t border-[#E5D8C8] bg-[#FCF8F2] px-5 py-3 sm:px-6">
            <button
              type="button"
              onClick={closeCartDrawer}
              className="mx-auto flex items-center gap-2 font-sans text-[9px] font-bold tracking-[0.18em] text-[#6B5A4E] transition-colors hover:text-[#C99524]"
            >
              <FiArrowLeft className="h-3.5 w-3.5" />
              CONTINUE SHOPPING
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
