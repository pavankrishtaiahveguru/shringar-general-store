"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FiArrowLeft,
  FiArrowRight,
  FiHeart,
  FiShoppingBag,
  FiTrash2,
} from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { getProductBadge } from "@/utils/productBadge";
import ProductStockBadge from "@/components/product/ProductStockBadge";

function formatPrice(price) {
  return `₹${price.toLocaleString("en-IN")}`;
}

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

export default function WishlistPage() {
  const router = useRouter();
  const { addToCart } = useCart();
  const { wishlistItems, removeFromWishlist, clearWishlist } = useWishlist();

  const handleRemove = (product) => {
    removeFromWishlist(product.id);
    toast.success("Removed from wishlist");
  };

  const handleAddToCart = (product) => {
    if (product.variants?.length) {
      router.push(`/product/${encodeURIComponent(product.slug)}`);
      return;
    }

    if (!addToCart(product)) {
      toast.error("This product is currently unavailable.");
      return;
    }
    toast.success("Added to cart", {
      description: `${product.name} has been added to your cart.`,
    });
  };

  return (
    <main className="min-h-dvh bg-[#FCF8F2] text-[#21130D]">
      {/* =========================================================
          HERO
      ========================================================= */}
      <section className="border-b border-[#E5D8C8] bg-[#F5EBDD]">
        <div className="mx-auto max-w-[1600px] px-5 py-14 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-5 flex items-center justify-center gap-4">
              <span className="h-px w-12 bg-[#C99524]" />

              <span className="font-sans text-[10px] font-bold tracking-[0.35em] text-[#C99524]">
                YOUR COLLECTION
              </span>

              <span className="h-px w-12 bg-[#C99524]" />
            </div>

            <h1 className="font-heading text-5xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-6xl lg:text-7xl">
              My
              <span className="italic text-[#C99524]"> Wishlist</span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl font-sans text-sm leading-7 text-[#6B5A4E] sm:text-base">
              Keep the pieces you love close. Save your favourite Shringar
              products and come back to them whenever you are ready.
            </p>
          </div>
        </div>
      </section>

      {/* =========================================================
          CONTENT
      ========================================================= */}
      <section className="mx-auto max-w-[1600px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        {wishlistItems.length > 0 ? (
          <>
            {/* Top Controls */}
            <div className="mb-8 flex flex-col gap-4 border-b border-[#E5D8C8] pb-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-sans text-[10px] font-bold tracking-[0.2em] text-[#9A8B7E]">
                  {wishlistItems.length} {wishlistItems.length === 1 ? "ITEM" : "ITEMS"}{" "}
                  SAVED
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  clearWishlist();
                  toast.success("Wishlist cleared");
                }}
                className="flex min-h-11 w-fit items-center gap-2 rounded-action px-3 font-sans text-[10px] font-bold tracking-[0.16em] text-[#6B5A4E] transition-colors hover:bg-white hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
              >
                <FiTrash2 className="h-3.5 w-3.5" />
                CLEAR WISHLIST
              </button>
            </div>

            {/* Wishlist Grid */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
              {wishlistItems.map((product) => {
                const badge = getProductBadge(product);
                const stockStatus = product.stockStatus;
                return (
                <article key={product.id} className="group">
                  {/* Image */}
                  <div className="relative overflow-hidden rounded-card bg-[#F5EBDD] shadow-[0_6px_18px_rgba(80,48,16,0.08)]">
                    <Link href={product.href} className="block">
                      <div className="relative aspect-[4/5] overflow-hidden">
                        {product.image && (
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            unoptimized={isRemoteImage(product.image)}
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 25vw"
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                        )}

                        <div className="absolute inset-0 bg-[#21130D]/0 transition-colors duration-500 group-hover:bg-[#21130D]/10" />
                      </div>
                    </Link>

                    {/* Badge */}
                    {badge && (
                      <span className="absolute left-3 top-3 rounded-full bg-[#21130D] px-3 py-1.5 font-sans text-[8px] font-bold tracking-[0.16em] text-[#F5EBDD] sm:left-4 sm:top-4">
                        {badge}
                      </span>
                    )}

                    {/* Remove Wishlist */}
                    <button
                      type="button"
                      onClick={() => handleRemove(product)}
                      aria-label={`Remove ${product.name} from wishlist`}
                      className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#FCF8F2]/95 text-[#21130D] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] sm:right-4 sm:top-4"
                    >
                      <FiHeart className="h-4 w-4 fill-current" />
                    </button>

                    {/* Add To Cart */}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        handleAddToCart(product);
                      }}
                      className="absolute bottom-0 left-0 right-0 flex h-12 translate-y-0 items-center justify-center gap-2 rounded-b-card bg-[#21130D] font-sans text-[9px] font-bold tracking-[0.18em] text-[#F5EBDD] transition-transform duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7B83E] md:translate-y-full md:group-hover:translate-y-0"
                    >
                      <FiShoppingBag className="h-4 w-4" />
                      ADD TO CART
                    </button>
                  </div>

                  {/* Product Info */}
                  <div className="pt-5">
                    <p className="font-sans text-[9px] font-semibold tracking-[0.2em] text-[#9A8B7E]">
                      {product.category.toUpperCase()}
                    </p>

                    <Link href={product.href}>
                      <h2 className="mt-2 font-heading text-xl leading-tight text-[#21130D] transition-colors duration-300 group-hover:text-[#C99524] sm:text-2xl">
                        {product.name}
                      </h2>
                    </Link>

                    <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <div className="flex shrink-0 items-baseline gap-2 whitespace-nowrap">
                        <span className="font-sans text-sm font-bold text-[#21130D]">
                          {formatPrice(product.price)}
                        </span>
                        {stockStatus && (
                          <ProductStockBadge status={stockStatus} />
                        )}
                      </div>

                      {product.originalPrice > product.price && (
                        <span className="font-sans text-xs text-[#9A8B7E] line-through">
                          {formatPrice(product.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          </>
        ) : (
          /* =====================================================
             EMPTY WISHLIST
          ===================================================== */
          <div className="mx-auto max-w-2xl py-12 text-center sm:py-20">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-feature border border-[#D9C9B8] bg-[#F5EBDD]">
              <FiHeart className="h-8 w-8 text-[#C99524]" />
            </div>

            <div className="mt-7 flex items-center justify-center gap-3">
              <span className="h-px w-10 bg-[#C99524]" />

              <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                NOTHING SAVED YET
              </span>

              <span className="h-px w-10 bg-[#C99524]" />
            </div>

            <h2 className="mt-5 font-heading text-4xl leading-tight text-[#21130D] sm:text-5xl">
              Your wishlist is waiting.
            </h2>

            <p className="mx-auto mt-4 max-w-md font-sans text-sm leading-7 text-[#6B5A4E]">
              Explore our collections and save the pieces you love. Your
              favourites will appear here.
            </p>

            <Link
              href="/products"
              className="group mt-8 inline-flex h-13 items-center gap-4 rounded-action bg-[#21130D] px-8 font-sans text-[10px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
            >
              EXPLORE COLLECTIONS
              <FiArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        )}

        {/* =======================================================
            CONTINUE SHOPPING
        ======================================================= */}
        {wishlistItems.length > 0 && (
          <div className="mt-16 flex justify-center border-t border-[#E5D8C8] pt-10">
            <Link
              href="/products"
              className="group inline-flex items-center gap-3 font-sans text-[10px] font-bold tracking-[0.2em] text-[#21130D] transition-colors hover:text-[#C99524]"
            >
              <FiArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-1" />
              CONTINUE SHOPPING
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
