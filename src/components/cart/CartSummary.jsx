"use client";

import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";

function formatPrice(price) {
  return `₹${price.toLocaleString("en-IN")}`;
}

export default function CartSummary({
  subtotal,
  onCheckout,
  onViewCart,
  showViewCart = true,
  checkoutDisabled = false,
  checkoutLabel = "CHECKOUT",
}) {
  const shipping = 0;
  const total = subtotal + shipping;

  return (
    <div className="border-t border-[#E5D8C8] bg-[#F5EBDD] px-5 py-5">
      {/* Summary */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-sans text-xs text-[#6B5A4E]">Subtotal</span>

          <span className="font-sans text-sm font-semibold text-[#21130D]">
            {formatPrice(subtotal)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="font-sans text-xs text-[#6B5A4E]">Shipping</span>

          <span className="font-sans text-xs text-[#9A8B7E]">
            Calculated at checkout
          </span>
        </div>

        <div className="border-t border-[#D9C9B8] pt-4">
          <div className="flex items-center justify-between">
            <span className="font-sans text-[11px] font-bold tracking-[0.15em] text-[#21130D]">
              TOTAL
            </span>

            <span className="font-sans text-lg font-bold text-[#21130D]">
              {formatPrice(total)}
            </span>
          </div>
        </div>
      </div>

      {/* Free Shipping Note */}
      <div className="mt-4 rounded-control border border-[#D9C9B8] bg-[#FCF8F2] px-3 py-2.5 text-center">
        <p className="font-sans text-[9px] font-medium tracking-[0.08em] text-[#6B5A4E]">
          FREE SHIPPING ABOVE ₹999
        </p>
      </div>

      {/* Actions */}
      <div className="mt-5 space-y-3">
        {showViewCart && (
          <Link
            href="/cart"
            onClick={onViewCart}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-action border border-[#21130D] font-sans text-[10px] font-bold tracking-[0.2em] text-[#21130D] transition-all duration-300 hover:bg-[#21130D] hover:text-[#F5EBDD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
          >
            VIEW CART
            <FiArrowRight className="h-4 w-4" />
          </Link>
        )}

        <button
          type="button"
          onClick={onCheckout}
          disabled={checkoutDisabled}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-action bg-[#21130D] font-sans text-[10px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#21130D] disabled:hover:text-[#F5EBDD]"
        >
          {checkoutLabel}
          <FiArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
