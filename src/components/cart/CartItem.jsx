"use client";

import Image from "next/image";
import Link from "next/link";
import { FiMinus, FiPlus, FiTrash2 } from "react-icons/fi";
import { toast } from "sonner";

import { useCart } from "@/context/CartContext";
import ProductStockBadge from "@/components/product/ProductStockBadge";

function formatPrice(price) {
  return `₹${price.toLocaleString("en-IN")}`;
}

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

export default function CartItem({ item }) {
  const {
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    isCartRevalidating,
  } = useCart();

  const handleIncreaseQuantity = async () => {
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

  return (
    <article className="border-b border-[#E5D8C8] py-5 first:pt-0">
      <div className="flex gap-4">
        {/* Product Image */}
        <Link
          href={item.href}
          className="relative h-[92px] w-[78px] shrink-0 overflow-hidden bg-[#F5EBDD]"
        >
          {item.image && (
            <Image
              src={item.image}
              alt={item.name}
              fill
              unoptimized={isRemoteImage(item.image)}
              sizes="78px"
              className="object-cover"
            />
          )}
        </Link>

        {/* Product Details */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-sans text-[8px] font-semibold tracking-[0.18em] text-[#9A8B7E]">
                {item.category?.toUpperCase()}
              </p>

              <Link href={item.href}>
                <h3 className="mt-1 line-clamp-2 font-product font-semibold text-lg leading-tight text-[#21130D] transition-colors hover:text-[#C99524]">
                  {item.name}
                </h3>
              </Link>

              {item.variant && (
                <p className="mt-1 font-sans text-[10px] text-[#6B5A4E]">
                  Size:{" "}
                  <span className="font-semibold text-[#21130D]">
                    {item.variant}
                  </span>
                </p>
              )}
              {item.availability?.stockStatus && (
                <ProductStockBadge
                  status={item.availability.stockStatus}
                  className="mt-1"
                />
              )}
              {item.stockIssue && (
                <p
                  role="alert"
                  className={`mt-1 font-sans text-[10px] leading-4 ${
                    item.availability?.state === "unavailable" ||
                    item.availability?.availableStock === 0
                      ? "text-[#A6423B]"
                      : "text-[#A86310]"
                  }`}
                >
                  {item.stockIssue}
                </p>
              )}
            </div>

            {/* Remove */}
            <button
              type="button"
              onClick={() => {
                removeFromCart(item.id, item.variant);
                toast.success("Removed from cart", {
                  description: `${item.name} has been removed from your cart.`,
                });
              }}
              aria-label={`Remove ${item.name}`}
              className="flex h-8 w-8 shrink-0 items-center justify-center text-[#9A8B7E] transition-colors hover:text-[#C99524]"
            >
              <FiTrash2 className="h-4 w-4" />
            </button>
          </div>

          {/* Price + Quantity */}
          <div className="mt-4 flex items-center justify-between gap-3">
            <div>
              <span className="font-sans text-sm font-bold text-[#21130D]">
                {formatPrice(item.price)}
              </span>

              {item.originalPrice && (
                <span className="ml-2 font-sans text-[10px] text-[#9A8B7E] line-through">
                  {formatPrice(item.originalPrice)}
                </span>
              )}
              <p className="mt-1 font-sans text-[10px] text-[#6B5A4E]">
                Item total:{" "}
                <span className="font-semibold text-[#21130D]">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </p>
            </div>

            {/* Quantity */}
            <div className="flex h-9 items-center border border-[#D9C9B8] bg-[#FCF8F2]">
              <button
                type="button"
                onClick={() => decreaseQuantity(item.id, item.variant)}
                aria-label="Decrease quantity"
                className="flex h-full w-9 items-center justify-center text-[#21130D] transition-colors hover:bg-[#F5EBDD] hover:text-[#C99524]"
              >
                <FiMinus className="h-3.5 w-3.5" />
              </button>

              <span className="flex h-full min-w-[32px] items-center justify-center border-x border-[#D9C9B8] font-sans text-xs font-semibold text-[#21130D]">
                {item.quantity}
              </span>

              <button
                type="button"
                onClick={() => void handleIncreaseQuantity()}
                disabled={
                  isCartRevalidating ||
                  item.availability?.state !== "available" ||
                  item.quantity >= item.availability.availableStock
                }
                aria-label="Increase quantity"
                className="flex h-full w-9 items-center justify-center text-[#21130D] transition-colors hover:bg-[#F5EBDD] hover:text-[#C99524] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiPlus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
