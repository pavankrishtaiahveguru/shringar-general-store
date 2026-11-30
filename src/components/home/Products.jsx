"use client";

import Image from "next/image";
import Link from "next/link";
import { FiArrowRight, FiHeart, FiShoppingBag } from "react-icons/fi";
import { toast } from "sonner";
import { featuredProducts } from "@/data/products";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

function formatPrice(price) {
  return `₹${price.toLocaleString("en-IN")}`;
}

export default function Products() {
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();

  return (
    <section className="bg-[#F5EBDD] py-20 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <div className="mb-12 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-5 flex items-center gap-4">
              <span className="h-px w-12 bg-[#C99524]" />

              <span className="font-sans text-[10px] font-bold tracking-[0.35em] text-[#C99524]">
                FEATURED COLLECTION
              </span>
            </div>

            <h2 className="font-heading text-5xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-6xl lg:text-7xl">
              Favourites,
              <br />
              <span className="italic text-[#C99524]">chosen for you.</span>
            </h2>
          </div>

          <Link
            href="/products"
            className="group inline-flex w-fit items-center gap-3 border-b border-[#C99524] pb-2 font-sans text-[10px] font-bold tracking-[0.2em] text-[#21130D] transition-colors duration-300 hover:text-[#C99524]"
          >
            VIEW ALL PRODUCTS
            <FiArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <article key={product.id} className="group">
              {/* Product Image */}
              <div className="relative overflow-hidden bg-[#FCF8F2]">
                <Link href={product.href} className="block">
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 25vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />

                    {/* Image Overlay */}
                    <div className="absolute inset-0 bg-[#21130D]/0 transition-colors duration-500 group-hover:bg-[#21130D]/10" />
                  </div>
                </Link>

                {/* Badge */}
                {product.badge && (
                  <span className="absolute left-3 top-3 bg-[#21130D] px-3 py-1.5 font-sans text-[8px] font-bold tracking-[0.16em] text-[#F5EBDD] sm:left-4 sm:top-4">
                    {product.badge}
                  </span>
                )}

                {/* Wishlist */}
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    if (isInWishlist(product.id)) {
                      removeFromWishlist(product.id);
                      toast.success("Removed from wishlist");
                    } else {
                      addToWishlist(product);
                      toast.success("Added to wishlist", {
                        description: `${product.name} has been added to your wishlist.`,
                      });
                    }
                  }}
                  aria-label={`${isInWishlist(product.id) ? "Remove" : "Add"} ${product.name} ${isInWishlist(product.id) ? "from" : "to"} wishlist`}
                  aria-pressed={isInWishlist(product.id)}
                  className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center bg-[#FCF8F2]/90 opacity-100 transition-all duration-300 hover:bg-[#C99524] sm:right-4 sm:top-4 sm:h-10 sm:w-10 ${
                    isInWishlist(product.id) ? "text-[#C99524]" : "text-[#21130D]"
                  }`}
                >
                  <FiHeart
                    className="h-4 w-4"
                    fill={isInWishlist(product.id) ? "currentColor" : "none"}
                  />
                </button>

                {/* Add To Cart */}
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    addToCart(product);
                    toast.success("Added to cart", {
                      description: `${product.name} has been added to your cart.`,
                    });
                  }}
                  aria-label={`Add ${product.name} to cart`}
                  className="absolute bottom-0 left-0 right-0 flex h-11 translate-y-0 items-center justify-center gap-2 bg-[#21130D] font-sans text-[8px] font-bold tracking-[0.18em] text-[#F5EBDD] transition-transform duration-300 md:h-12 md:translate-y-full md:text-[9px] md:group-hover:translate-y-0"
                >
                  <FiShoppingBag className="h-3.5 w-3.5 md:h-4 md:w-4" />
                  ADD TO CART
                </button>
              </div>

              {/* Product Information */}
              <div className="pt-5">
                <p className="font-sans text-[9px] font-semibold tracking-[0.2em] text-[#9A8B7E]">
                  {product.category.toUpperCase()}
                </p>

                <Link href={product.href}>
                  <h3 className="mt-2 font-heading text-xl leading-tight text-[#21130D] transition-colors duration-300 group-hover:text-[#C99524] sm:text-2xl">
                    {product.name}
                  </h3>
                </Link>

                <div className="mt-3 flex items-center gap-3">
                  <span className="font-sans text-sm font-bold text-[#21130D]">
                    {formatPrice(product.price)}
                  </span>

                  <span className="font-sans text-xs text-[#9A8B7E] line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-14 flex justify-center sm:mt-16">
          <Link
            href="/products"
            className="group inline-flex h-13 items-center gap-4 border border-[#21130D] px-8 font-sans text-[10px] font-bold tracking-[0.2em] text-[#21130D] transition-all duration-300 hover:bg-[#21130D] hover:text-[#F5EBDD]"
          >
            EXPLORE ALL COLLECTIONS
            <FiArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
