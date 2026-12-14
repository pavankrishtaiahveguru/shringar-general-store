"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FiArrowLeft,
  FiArrowRight,
  FiHeart,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiTrash2,
} from "react-icons/fi";

import { useCart } from "@/context/CartContext";
import ProductStockBadge from "@/components/product/ProductStockBadge";

function formatPrice(price) {
  return `₹${price.toLocaleString("en-IN")}`;
}

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

export default function CartPage() {
  const router = useRouter();
  const [checkoutPending, setCheckoutPending] = useState(false);
  const {
    cartItems,
    cartCount,
    subtotal,
    isCartRevalidating,
    canProceedToCheckout,
    refreshCartAvailability,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshCartAvailability();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshCartAvailability]);

  const handleIncreaseQuantity = async (item) => {
    try {
      const result = await increaseQuantity(
        item.id,
        item.variant,
        item.variantId,
      );
      if (!result.increased) toast.error(result.message);
    } catch (error) {
      toast.error(error.message || "Unable to verify current stock.");
    }
  };

  const handleProceedToCheckout = async () => {
    setCheckoutPending(true);
    try {
      const result = await refreshCartAvailability();
      if (!result.valid) {
        toast.error("Please review your cart before checkout.", {
          description: result.issues[0]?.message,
        });
        return;
      }
      router.push("/checkout");
    } catch (error) {
      toast.error(error.message || "Unable to verify your cart.");
    } finally {
      setCheckoutPending(false);
    }
  };

  const shipping = 0;
  const total = subtotal + shipping;

  return (
    <main className="min-h-dvh bg-[#FCF8F2] text-[#21130D]">
      {/* =========================================================
          HERO
      ========================================================= */}
      <section className="border-b border-[#E5D8C8] bg-[#F5EBDD]">
        <div className="mx-auto max-w-[1600px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
          <div className="flex items-center gap-4">
            <span className="h-px w-12 bg-[#C99524]" />

            <span className="font-sans text-[10px] font-bold tracking-[0.35em] text-[#C99524]">
              YOUR BAG
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-heading text-5xl leading-[0.95] tracking-[-0.03em] sm:text-6xl lg:text-7xl">
                Shopping <span className="italic text-[#C99524]">Cart</span>
              </h1>

              <p className="mt-4 font-sans text-sm text-[#6B5A4E]">
                {cartCount} {cartCount === 1 ? "item" : "items"} in your bag
              </p>
            </div>

            <Link
              href="/products"
              className="group inline-flex w-fit items-center gap-2 font-sans text-[10px] font-bold tracking-[0.18em] text-[#21130D] transition-colors hover:text-[#C99524]"
            >
              <FiArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              CONTINUE SHOPPING
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================
          CONTENT
      ========================================================= */}
      <section className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8 sm:py-14 lg:px-12 lg:py-20">
        {cartItems.length === 0 ? (
          /* =====================================================
             EMPTY CART
          ===================================================== */
          <div className="mx-auto max-w-2xl py-12 text-center sm:py-20">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-feature border border-[#D9C9B8] bg-[#F5EBDD]">
              <FiShoppingBag className="h-9 w-9 text-[#C99524]" />
            </div>

            <div className="mt-7 flex items-center justify-center gap-3">
              <span className="h-px w-10 bg-[#C99524]" />

              <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                YOUR BAG IS EMPTY
              </span>

              <span className="h-px w-10 bg-[#C99524]" />
            </div>

            <h2 className="mt-5 font-heading text-4xl text-[#21130D] sm:text-5xl">
              Your cart is empty.
            </h2>

            <p className="mx-auto mt-4 max-w-md font-sans text-sm leading-7 text-[#6B5A4E]">
              Your shopping bag is waiting for something special. Explore our
              something beautiful for every occasion.
            </p>

            <Link
              href="/products"
              className="group mt-8 inline-flex h-13 items-center gap-4 rounded-action bg-[#21130D] px-8 font-sans text-[10px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
            >
              EXPLORE COLLECTIONS
              <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
            {/* ===================================================
                CART ITEMS
            =================================================== */}
            <div>
              <div className="mb-6 flex items-center justify-between border-b border-[#E5D8C8] pb-4">
                <div>
                  <p className="font-sans text-[10px] font-bold tracking-[0.2em] text-[#C99524]">
                    CART ITEMS
                  </p>

                  <p className="mt-1 font-sans text-xs text-[#9A8B7E]">
                    Review your selected products
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearCart();
                    toast.success("Cart cleared");
                  }}
                  className="min-h-10 rounded-action px-3 font-sans text-[9px] font-bold tracking-[0.14em] text-[#6B5A4E] transition-colors hover:bg-white hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                >
                  CLEAR CART
                </button>
              </div>

              <div>
                {cartItems.map((item) => (
                  <article
                    key={`${item.id}-${item.variant || "default"}`}
                    className="border-b border-[#E5D8C8] py-6 first:pt-0"
                  >
                    <div className="flex flex-col gap-5 sm:flex-row">
                      {/* Image */}
                      <Link
                        href={item.href}
                        className="relative aspect-[4/5] w-full shrink-0 overflow-hidden rounded-card bg-[#F5EBDD] sm:h-[180px] sm:w-[145px]"
                      >
                        {item.image && (
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            unoptimized={isRemoteImage(item.image)}
                            sizes="(max-width: 640px) 100vw, 145px"
                            className="object-cover transition-transform duration-500 hover:scale-105"
                          />
                        )}
                      </Link>

                      {/* Details */}
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-sans text-[9px] font-semibold tracking-[0.2em] text-[#9A8B7E]">
                              {item.category?.toUpperCase()}
                            </p>

                            <Link href={item.href}>
                              <h2 className="mt-2 font-heading text-2xl leading-tight text-[#21130D] transition-colors hover:text-[#C99524] sm:text-3xl">
                                {item.name}
                              </h2>
                            </Link>

                            {item.variant && (
                              <p className="mt-2 font-sans text-xs text-[#6B5A4E]">
                                Size:{" "}
                                <span className="font-semibold text-[#21130D]">
                                  {item.variant}
                                </span>
                              </p>
                            )}
                            {item.availability?.stockStatus && (
                              <ProductStockBadge
                                status={item.availability.stockStatus}
                                className="mt-2"
                              />
                            )}
                            {item.stockIssue && (
                              <p
                                role="alert"
                                className={`mt-2 max-w-xl font-sans text-xs leading-5 ${
                                  item.availability?.state === "unavailable" ||
                                  item.availability?.availableStock === 0
                                    ? "text-[#A6423B]"
                                    : "text-[#A86310]"
                                }`}
                              >
                                {item.stockIssue}
                              </p>
                            )}
                            {item.availability?.state === "verification_error" && (
                              <button
                                type="button"
                                onClick={() => void refreshCartAvailability()}
                                className="mt-2 min-h-9 font-sans text-[9px] font-bold tracking-[0.12em] text-[#6B5A4E] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                              >
                                RETRY STOCK CHECK
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              removeFromCart(item.id, item.variant)
                              toast.success("Removed from cart", {
                                description: `${item.name} has been removed from your cart.`,
                              });
                            }}
                            aria-label={`Remove ${item.name}`}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#9A8B7E] transition-colors hover:bg-[#F5EBDD] hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                          >
                            <FiTrash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-auto flex flex-col gap-5 pt-6 sm:flex-row sm:items-end sm:justify-between">
                          {/* Price */}
                          <div>
                            <span className="font-sans text-lg font-bold text-[#21130D]">
                              {formatPrice(item.price)}
                            </span>

                            {item.originalPrice && (
                              <span className="ml-3 font-sans text-sm text-[#9A8B7E] line-through">
                                {formatPrice(item.originalPrice)}
                              </span>
                            )}
                          </div>

                          {/* Quantity */}
                          <div className="flex items-center gap-3">
                            <span className="font-sans text-[9px] font-bold tracking-[0.18em] text-[#9A8B7E]">
                              QUANTITY
                            </span>

                            <div className="flex h-10 items-center overflow-hidden rounded-control border border-[#D9C9B8] bg-[#FCF8F2]">
                              <button
                                type="button"
                                onClick={() =>
                                  decreaseQuantity(item.id, item.variant)
                                }
                                className="flex h-full w-10 items-center justify-center transition-colors hover:bg-[#F5EBDD] hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C99524]"
                                aria-label="Decrease quantity"
                              >
                                <FiMinus className="h-3.5 w-3.5" />
                              </button>

                              <span className="flex h-full min-w-[42px] items-center justify-center border-x border-[#D9C9B8] font-sans text-sm font-semibold">
                                {item.quantity}
                              </span>

                              <button
                                type="button"
                                onClick={() => void handleIncreaseQuantity(item)}
                                disabled={
                                  isCartRevalidating ||
                                  item.availability?.state !== "available" ||
                                  item.quantity >= item.availability.availableStock
                                }
                                className="flex h-full w-10 items-center justify-center transition-colors hover:bg-[#F5EBDD] hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C99524] disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label="Increase quantity"
                              >
                                <FiPlus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* ===================================================
                ORDER SUMMARY
            =================================================== */}
            <aside className="lg:sticky lg:top-28">
              <div className="rounded-card border border-[#E5D8C8] bg-[#F5EBDD] p-6 shadow-[0_8px_24px_rgba(74,46,24,0.05)] sm:p-7">
                <div className="mb-6 flex items-center gap-3">
                  <span className="h-px w-8 bg-[#C99524]" />

                  <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                    ORDER SUMMARY
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between gap-4">
                    <span className="font-sans text-sm text-[#6B5A4E]">
                      Subtotal
                    </span>

                    <span className="font-sans text-sm font-semibold">
                      {formatPrice(subtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="font-sans text-sm text-[#6B5A4E]">
                      Shipping
                    </span>

                    <span className="font-sans text-xs text-[#9A8B7E]">
                      Calculated at checkout
                    </span>
                  </div>

                  <div className="border-t border-[#D9C9B8] pt-5">
                    <div className="flex items-center justify-between">
                      <span className="font-sans text-[11px] font-bold tracking-[0.16em]">
                        TOTAL
                      </span>

                      <span className="font-sans text-xl font-bold">
                        {formatPrice(total)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-control border border-[#D9C9B8] bg-[#FCF8F2] px-4 py-3 text-center">
                  <p className="font-sans text-[9px] font-semibold tracking-[0.08em] text-[#6B5A4E]">
                    FREE SHIPPING ABOVE ₹999
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleProceedToCheckout()}
                  disabled={
                    checkoutPending ||
                    isCartRevalidating ||
                    !canProceedToCheckout
                  }
                  className="mt-6 flex h-14 w-full items-center justify-center gap-3 rounded-action bg-[#21130D] font-sans text-[10px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#21130D] disabled:hover:text-[#F5EBDD]"
                >
                  {checkoutPending ? "CHECKING STOCK..." : "PROCEED TO CHECKOUT"}
                  <FiArrowRight className="h-4 w-4" />
                </button>

                <Link
                  href="/products"
                  className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-action border border-[#21130D] font-sans text-[10px] font-bold tracking-[0.18em] text-[#21130D] transition-all duration-300 hover:bg-[#21130D] hover:text-[#F5EBDD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                >
                  CONTINUE SHOPPING
                </Link>
              </div>

              {/* Trust */}
              <div className="mt-5 rounded-card border border-[#E5D8C8] bg-[#FCF8F2] p-5">
                <div className="flex gap-3">
                  <FiHeart className="mt-0.5 h-4 w-4 shrink-0 text-[#C99524]" />

                  <div>
                    <p className="font-sans text-[10px] font-bold tracking-[0.12em]">
                      SHOP WITH CONFIDENCE
                    </p>

                    <p className="mt-1 font-sans text-xs leading-5 text-[#6B5A4E]">
                      Carefully selected products from Shringar General Store,
                      trusted since 1989.
                    </p>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
