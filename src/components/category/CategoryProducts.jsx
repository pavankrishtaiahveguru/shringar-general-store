"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FiHeart, FiShoppingBag } from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import CategoryEmptyState from "./CategoryEmptyState";

function formatPrice(price) {
  return `₹${price.toLocaleString("en-IN")}`;
}

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

export default function CategoryProducts({
  category,
  products = [],
  selectedSubcategory = null,
}) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const shouldReduceMotion = useReducedMotionPreference();

  return (
    <section
      id="category-products"
      className="scroll-mt-24 bg-[#FCF8F2] pb-14 pt-5 sm:scroll-mt-32 sm:pb-20 sm:pt-6 lg:pb-24 lg:pt-8"
    >
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="mb-9 flex flex-col gap-5 border-b border-[#E5D8C8] pb-7 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
              {selectedSubcategory
                ? selectedSubcategory.name.toUpperCase()
                : "CURATED FOR YOU"}
            </p>
            <h2 className="font-heading text-4xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-5xl">
              Explore the{" "}
              <span className="italic text-[#C99524]">Collection</span>
            </h2>
            <p className="mt-3 max-w-xl font-sans text-sm leading-6 text-[#6B5A4E]">
              {category.name}
              {selectedSubcategory ? ` · ${selectedSubcategory.name}` : ""}
            </p>
          </div>

          {products.length > 0 && (
            <p className="font-sans text-[10px] font-semibold tracking-[0.16em] text-[#8F7D70]">
              {products.length} {products.length === 1 ? "PIECE" : "PIECES"}
            </p>
          )}
        </div>

        {products.length === 0 ? (
          <CategoryEmptyState />
        ) : (
          <motion.div
            key={selectedSubcategory?.slug || "all"}
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.08 }}
            variants={{
              hidden: {},
              visible: {
                transition: { staggerChildren: shouldReduceMotion ? 0 : 0.08 },
              },
            }}
            className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4"
          >
            {products.map((product, productIndex) => {
              const isWishlisted = isInWishlist(product.id);
              const productHref =
                product.href || `/product/${product.slug}`;
              const discount =
                product.originalPrice > product.price
                  ? Math.round(
                      ((product.originalPrice - product.price) /
                        product.originalPrice) *
                        100,
                    )
                  : 0;

              return (
                <motion.article
                  key={product.id}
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
                            priority={productIndex === 0}
                            unoptimized={isRemoteImage(product.image)}
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                        )}
                        <div className="absolute inset-0 bg-[#21130D]/0 transition-colors duration-500 group-hover:bg-[#21130D]/10" />
                      </div>
                    </Link>

                    {product.badge && (
                      <span                       className="absolute left-3 top-3 rounded-full bg-[#21130D] px-2.5 py-1.5 font-sans text-[7px] font-bold tracking-[0.14em] text-[#F5EBDD] sm:left-4 sm:top-4 sm:px-3 sm:text-[8px]">
                        {product.badge}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        toggleWishlist(product);
                        toast.success(
                          isWishlisted
                            ? "Removed from wishlist"
                            : "Added to wishlist",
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
                        if (product.variants?.length) {
                          router.push(productHref);
                          return;
                        }
                        addToCart(product);
                        toast.success("Added to cart", {
                          description: `${product.name} has been added to your cart.`,
                        });
                      }}
                      aria-label={`Add ${product.name} to cart`}
                      className="absolute bottom-0 left-0 right-0 flex h-11 items-center justify-center gap-2 rounded-b-card bg-[#21130D] font-sans text-[8px] font-bold tracking-[0.18em] text-[#F5EBDD] transition-transform duration-300 md:h-12 md:text-[9px] min-[1025px]:translate-y-full min-[1025px]:group-hover:translate-y-0"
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
                      <h3 className="mt-2 font-heading text-lg leading-tight text-[#21130D] transition-colors group-hover:text-[#C99524] sm:text-2xl">
                        {product.name}
                      </h3>
                    </Link>
                    <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="font-sans text-sm font-bold text-[#21130D]">
                        {formatPrice(product.price)}
                      </span>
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
            })}
          </motion.div>
        )}
      </div>
    </section>
  );
}
