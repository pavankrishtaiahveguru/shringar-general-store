"use client";

import { memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FiHeart, FiShoppingBag } from "react-icons/fi";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import ProductStockBadge from "@/components/product/ProductStockBadge";
import { getProductBadge } from "@/utils/productBadge";
import {
  getProductAvailableStock,
  getProductStockStatus,
} from "@/utils/productAvailability";
import { getDisplayableProductSku } from "@/utils/productSku";

function formatPrice(price) {
  return `₹${price.toLocaleString("en-IN")}`;
}

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

function ProductCard({
  product,
  priority = false,
  shouldReduceMotion = false,
}) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const isWishlisted = isInWishlist(product.id);
  const productHref = product.href || `/product/${product.slug}`;
  const badge = getProductBadge(product);
  const sku = getDisplayableProductSku(product.sku);
  const stockStatus = getProductStockStatus(product);
  const isOutOfStock = stockStatus === "out_of_stock";
  const availableStock = getProductAvailableStock(product);
  const discount =
    product.originalPrice > product.price
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) *
            100,
        )
      : 0;

  return (
    <motion.article
      variants={{
        hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 16 },
        visible: { opacity: 1, y: 0 },
      }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.35 }}
      className="group min-w-0"
    >
      <div className="relative overflow-hidden rounded-card bg-[#F5EBDD] shadow-[0_6px_18px_rgba(80,48,16,0.08)]">
        <Link
          href={productHref}
          aria-label={`View ${product.name}`}
          className="block"
        >
          <div className="relative aspect-[4/5] overflow-hidden">
            {product.image && (
              <Image
                src={product.image}
                alt={product.name}
                fill
                priority={priority}
                unoptimized={isRemoteImage(product.image)}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            )}
            <div className="absolute inset-0 bg-[#21130D]/0 transition-colors duration-500 group-hover:bg-[#21130D]/10" />
          </div>
        </Link>

        {badge && (
          <div className="absolute left-3 top-3 z-10 flex flex-col items-start gap-1 sm:left-4 sm:top-4">
            <span className="rounded-full bg-[#21130D] px-2.5 py-1.5 font-sans text-[7px] font-bold tracking-[0.14em] text-[#F5EBDD] sm:px-3 sm:text-[8px]">
              {badge}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            toggleWishlist(product);
            toast.success(
              isWishlisted ? "Removed from wishlist" : "Added to wishlist",
              isWishlisted
                ? undefined
                : {
                    description: `${product.name} has been added to your wishlist.`,
                  },
            );
          }}
          aria-label={`${isWishlisted ? "Remove" : "Add"} ${product.name} ${isWishlisted ? "from" : "to"} wishlist`}
          aria-pressed={isWishlisted}
          className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#FCF8F2]/95 transition-colors hover:bg-[#C99524] sm:right-4 sm:top-4 ${
            isWishlisted ? "text-[#C99524]" : "text-[#21130D]"
          }`}
        >
          <FiHeart
            className="h-4 w-4"
            fill={isWishlisted ? "currentColor" : "none"}
          />
        </button>

        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (isOutOfStock || availableStock <= 0) return;
            if (product.variants?.length) {
              router.push(productHref);
              return;
            }
            if (!addToCart(product)) {
              toast.error("This product is currently unavailable.");
              return;
            }
            toast.success("Added to cart", {
              description: `${product.name} has been added to your cart.`,
            });
          }}
          disabled={isOutOfStock || availableStock <= 0}
          aria-label={`Add ${product.name} to cart`}
          className="absolute bottom-0 left-0 right-0 flex h-11 items-center justify-center gap-2 rounded-b-card bg-[#21130D] font-sans text-[8px] font-bold tracking-[0.18em] text-[#F5EBDD] transition-transform duration-300 disabled:cursor-not-allowed disabled:opacity-65 md:h-12 md:text-[9px] min-[1025px]:translate-y-full min-[1025px]:group-hover:translate-y-0"
        >
          <FiShoppingBag className="h-3.5 w-3.5 md:h-4 md:w-4" />
          ADD TO CART
        </button>
      </div>

      <div className="pt-4 sm:pt-5">
        <p className="font-sans text-[8px] font-semibold tracking-[0.17em] text-[#9A8B7E] sm:text-[9px] sm:tracking-[0.2em]">
          {product.category.toUpperCase()}
        </p>
        <Link href={productHref}>
          <h3 className="mt-2 type-name text-base text-[#21130D] transition-colors group-hover:text-[#C99524] sm:text-xl">
            {product.name}
          </h3>
        </Link>
        {sku && (
          <p className="mt-1 font-sans text-[10px] text-[#9A8B7E] sm:text-xs">
            SKU: {sku}
          </p>
        )}
        {product.variants?.length > 0 && (
          <p className="mt-1 font-sans text-[10px] text-[#9A8B7E] sm:text-xs">
            More options available
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <div className="flex shrink-0 items-baseline gap-2 whitespace-nowrap">
            <span className="font-sans text-sm font-bold text-[#21130D]">
              {formatPrice(product.price)}
            </span>
            {stockStatus && <ProductStockBadge status={stockStatus} />}
          </div>
          {product.originalPrice > product.price && (
            <span className="font-sans text-xs text-[#9A8B7E] line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
          {discount > 0 && (
            <span className="font-sans text-[9px] font-semibold text-[#C99524]">
              {discount}% OFF
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}

export default memo(ProductCard);
