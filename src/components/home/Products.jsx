"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FiArrowRight, FiHeart, FiShoppingBag } from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import ProductStockBadge from "@/components/product/ProductStockBadge";
import { createRefresher, withTimeout } from "@/lib/refresh";
import { apiRequest } from "@/lib/apiClient";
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

export default function Products() {
  const shouldReduceMotion = useReducedMotionPreference();
  const router = useRouter();
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const hasFeaturedProducts = useRef(false);

  const loadFeaturedProducts = useCallback(async () => {
    if (!hasFeaturedProducts.current) {
      setStatus("loading");
      setError(null);
    }

    try {
      const response = await withTimeout((signal) =>
        apiRequest("products/featured", { cache: "no-store", signal }),
      );
      if (!Array.isArray(response.data?.products)) {
        throw new Error("The featured products API returned invalid data.");
      }

      const products = response.data.products.map((product) => {
        const image =
          product.images?.find((item) => item.is_primary)?.image_url ||
          product.images?.[0]?.image_url ||
          null;
        return {
          ...product,
          category: product.category?.name || "",
          image,
          price: Number(product.price),
          originalPrice:
            product.original_price == null
              ? null
              : Number(product.original_price),
          badge: getProductBadge(product),
          href: `/product/${encodeURIComponent(product.slug)}`,
        };
      });

      hasFeaturedProducts.current = products.length > 0;
      setFeaturedProducts(products);
      setError(null);
      setStatus("ready");
    } catch (requestError) {
      hasFeaturedProducts.current = false;
      setFeaturedProducts([]);
      setError(requestError);
      setStatus("error");
    }
  }, []);

  const refresherRef = useRef(null);
  useEffect(() => {
    const refresher = createRefresher(loadFeaturedProducts);
    refresherRef.current = refresher;
    const timer = window.setTimeout(refresher.run, 0);
    const refreshFeaturedProducts = () => refresher.refresh();
    const handleFocus = () => refresher.run();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refresher.run();
      }
    };

    window.addEventListener("sgs-products-updated", refreshFeaturedProducts);
    window.addEventListener("sgs-inventory-updated", refreshFeaturedProducts);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(
        "sgs-products-updated",
        refreshFeaturedProducts,
      );
      window.removeEventListener(
        "sgs-inventory-updated",
        refreshFeaturedProducts,
      );
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loadFeaturedProducts]);

  return (
    <section
      id="products"
      className="overflow-hidden bg-[#F5EBDD] py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.8,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mb-12 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between"
        >
          <div>
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.7,
                delay: shouldReduceMotion ? 0 : 0.1,
              }}
              className="mb-5 flex items-center gap-4"
            >
              <span className="h-px w-12 bg-[#C99524]" />

              <span className="font-sans text-[10px] font-bold tracking-[0.35em] text-[#C99524]">
                FEATURED COLLECTION
              </span>
            </motion.div>

            <h2 className="font-product font-medium text-5xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-6xl lg:text-7xl">
              Favourites,
              <br />
              <motion.span
                initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.8,
                  delay: shouldReduceMotion ? 0 : 0.2,
                }}
                className="inline-block italic text-[#C99524]"
              >
                chosen for you.
              </motion.span>
            </h2>
          </div>
        </motion.div>

        {/* Products Grid */}
        <motion.div
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: shouldReduceMotion ? 0 : 0.12,
              },
            },
          }}
          initial={shouldReduceMotion ? false : "hidden"}
          animate={status === "ready" ? "visible" : "hidden"}
          className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4"
        >
          {status === "loading" &&
            Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className={shouldReduceMotion ? "" : "animate-pulse"}
              >
                <div className="aspect-[4/5] rounded-2xl bg-[#E9DCCB]" />
                <div className="mt-5 h-4 w-2/3 bg-[#E9DCCB]" />
                <div className="mt-3 h-5 w-1/2 bg-[#E9DCCB]" />
              </div>
            ))}

          {status === "error" && (
            <div className="col-span-full py-8 text-center">
              <p role="alert" className="font-sans text-sm text-[#6B5A4E]">
                {error?.message ||
                  "Featured products are unavailable right now."}
              </p>
              <button
                type="button"
                onClick={() => refresherRef.current?.run()}
                className="mt-3 font-sans text-xs font-bold tracking-[0.12em] text-[#C99524] underline"
              >
                TRY AGAIN
              </button>
            </div>
          )}

          {status === "ready" && featuredProducts.length === 0 && (
            <p className="col-span-full py-8 text-center font-sans text-sm text-[#6B5A4E]">
              Featured products will appear here soon.
            </p>
          )}

          {status === "ready" &&
            featuredProducts.map((product, index) => {
              const wishlistActive = isInWishlist(product.id);
              const stockStatus = getProductStockStatus(product);
              const availableStock = getProductAvailableStock(product);
              const isOutOfStock =
                stockStatus === "out_of_stock" || availableStock <= 0;

              return (
                <motion.article
                  key={product.id}
                  variants={{
                    hidden: {
                      opacity: shouldReduceMotion ? 1 : 0,
                      y: shouldReduceMotion ? 0 : 50,
                    },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: shouldReduceMotion ? 0 : 0.7,
                        ease: [0.22, 1, 0.36, 1],
                      },
                    },
                  }}
                  whileHover={shouldReduceMotion ? undefined : { y: -6 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="group"
                >
                  {/* Product Image */}
                  <div className="relative overflow-hidden rounded-card bg-[#FCF8F2] shadow-[0_6px_18px_rgba(80,48,16,0.08)]">
                    <Link href={product.href} className="block">
                      <motion.div
                        className="relative aspect-[4/5] overflow-hidden"
                        whileHover={
                          shouldReduceMotion ? undefined : { scale: 1.01 }
                        }
                        transition={{ duration: shouldReduceMotion ? 0 : 0.5 }}
                      >
                        {product.image && (
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            loading={index === 0 ? "eager" : "lazy"}
                            unoptimized={isRemoteImage(product.image)}
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 25vw"
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                        )}

                        {/* Image Overlay */}
                        <div className="absolute inset-0 bg-[#21130D]/0 transition-colors duration-500 group-hover:bg-[#21130D]/10" />
                      </motion.div>
                    </Link>

                    {/* Badge */}
                    {product.badge && (
                      <div className="absolute left-3 top-3 z-10 flex flex-col items-start gap-1 sm:left-4 sm:top-4">
                        <motion.span
                          initial={
                            shouldReduceMotion ? false : { opacity: 0, x: -15 }
                          }
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{
                            duration: shouldReduceMotion ? 0 : 0.5,
                            delay: shouldReduceMotion ? 0 : 0.15,
                          }}
                          className="rounded-full bg-[#21130D] px-3 py-1.5 font-sans text-[8px] font-bold tracking-[0.16em] text-[#F5EBDD]"
                        >
                          {product.badge}
                        </motion.span>
                      </div>
                    )}

                    {/* Wishlist */}
                    <motion.button
                      type="button"
                      whileHover={
                        shouldReduceMotion ? undefined : { scale: 1.08 }
                      }
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();

                        if (wishlistActive) {
                          removeFromWishlist(product.id);
                          toast.success("Removed from wishlist");
                        } else {
                          addToWishlist(product);
                          toast.success("Added to wishlist", {
                            description: `${product.name} has been added to your wishlist.`,
                          });
                        }
                      }}
                      aria-label={`${wishlistActive ? "Remove" : "Add"} ${product.name} ${wishlistActive ? "from" : "to"} wishlist`}
                      aria-pressed={wishlistActive}
                      className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#FCF8F2]/90 transition-all duration-300 hover:bg-[#C99524] sm:right-4 sm:top-4 sm:h-10 sm:w-10 ${
                        wishlistActive ? "text-[#C99524]" : "text-[#21130D]"
                      }`}
                    >
                      <motion.div
                        animate={
                          shouldReduceMotion
                            ? { scale: 1 }
                            : wishlistActive
                              ? { scale: [1, 1.25, 1] }
                              : { scale: 1 }
                        }
                        transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
                      >
                        <FiHeart
                          className="h-4 w-4"
                          fill={wishlistActive ? "currentColor" : "none"}
                        />
                      </motion.div>
                    </motion.button>

                    {/* Add To Cart */}
                    <motion.button
                      type="button"
                      whileTap={
                        shouldReduceMotion ? undefined : { scale: 0.98 }
                      }
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();

                        if (isOutOfStock) return;
                        if (product.variants?.length) {
                          router.push(product.href);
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
                      disabled={isOutOfStock}
                      aria-label={`Add ${product.name} to cart`}
                      className="absolute bottom-0 left-0 right-0 flex h-11 translate-y-0 items-center justify-center gap-2 rounded-b-card bg-[#21130D] font-sans text-[8px] font-bold tracking-[0.18em] text-[#F5EBDD] transition-transform duration-300 disabled:cursor-not-allowed disabled:opacity-65 md:h-12 md:text-[9px] min-[1025px]:translate-y-full min-[1025px]:group-hover:translate-y-0"
                    >
                      <FiShoppingBag className="h-3.5 w-3.5 md:h-4 md:w-4" />
                      ADD TO CART
                    </motion.button>
                  </div>

                  {/* Product Information */}
                  <motion.div
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 15 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.5,
                      delay: shouldReduceMotion ? 0 : 0.15,
                    }}
                    className="pt-5"
                  >
                    <p className="font-sans text-[9px] font-semibold tracking-[0.2em] text-[#9A8B7E]">
                      {product.category.toUpperCase()}
                    </p>

                    <Link href={product.href}>
                      <h3 className="mt-2 type-name text-lg text-[#21130D] transition-colors duration-300 group-hover:text-[#C99524] sm:text-xl">
                        {product.name}
                      </h3>
                    </Link>

                    {getDisplayableProductSku(product.sku) && (
                      <p className="mt-1 font-sans text-[10px] text-[#9A8B7E] sm:text-xs">
                        SKU: {getDisplayableProductSku(product.sku)}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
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
                  </motion.div>
                </motion.article>
              );
            })}
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.7,
            delay: shouldReduceMotion ? 0 : 0.2,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mt-14 flex justify-center sm:mt-16"
        >
          <Link
            href="/shop"
            className="group inline-flex h-13 items-center gap-4 rounded-lg border border-[#21130D] px-8 font-sans text-[10px] font-bold tracking-[0.2em] text-[#21130D] transition-all duration-300 hover:bg-[#21130D] hover:text-[#F5EBDD]"
          >
            EXPLORE ALL COLLECTIONS
            <FiArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
