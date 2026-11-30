"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheck,
  FiHeart,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiTruck,
} from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

function getVariantValue(variant) {
  return typeof variant === "string" ? variant : variant?.size ?? null;
}

export default function ProductDetails({ product }) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(
    getVariantValue(product.variants?.[0]),
  );
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const isWishlisted = isInWishlist(product.id);
  const selectedVariantDetails = product.variants?.find(
    (variant) => getVariantValue(variant) === selectedVariant,
  );
  const availableStock = product.variants?.length
    ? (selectedVariantDetails?.stock ?? product.stock)
    : product.stock;

  const images = product.images?.length ? product.images : [product.image];

  const nextImage = () => {
    setSelectedImage((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const previousImage = () => {
    setSelectedImage((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const formatPrice = (price) => {
    return `₹${price.toLocaleString("en-IN")}`;
  };

  const discount = product.originalPrice
    ? Math.round(
        ((product.originalPrice - product.price) / product.originalPrice) * 100,
      )
    : 0;

  const handleWishlist = () => {
    if (isWishlisted) {
      removeFromWishlist(product.id);
      toast.success("Removed from wishlist");
    } else {
      addToWishlist(product);
      toast.success("Added to wishlist", {
        description: `${product.name} has been added to your wishlist.`,
      });
    }
  };

  const handleAddToCart = () => {
    addToCart(product, quantity, selectedVariant);
    toast.success("Added to cart", {
      description: `${product.name} has been added to your cart.`,
    });
  };

  return (
    <main className="min-h-dvh bg-[#FCF8F2] text-[#21130D]">
      {/* Breadcrumb */}
      <div className="mx-auto max-w-[1300px] px-5 pt-6 sm:px-8 lg:px-10">
        <div className="flex items-center gap-2 font-sans text-[9px] font-semibold tracking-[0.16em] text-[#9A8B7E]">
          <Link href="/" className="transition-colors hover:text-[#C99524]">
            HOME
          </Link>

          <span>/</span>

          <Link
            href="/products"
            className="transition-colors hover:text-[#C99524]"
          >
            PRODUCTS
          </Link>

          <span>/</span>

          <span className="truncate text-[#6B5A4E]">
            {product.name.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Product Section */}
      <section className="mx-auto max-w-[1300px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 xl:gap-20">
          {/* =========================
              LEFT - PRODUCT GALLERY
          ========================= */}
          <div className="mx-auto w-full max-w-[400px]">
            {/* Main Image */}
            <div className="group relative overflow-hidden bg-[#F5EBDD]">
              <div className="relative aspect-[4/4.3]">
                <Image
                  src={images[selectedImage]}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 80vw, 400px"
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />

                {/* Image Counter */}
                {images.length > 1 && (
                  <div className="absolute bottom-3 left-3 bg-[#21130D]/80 px-2.5 py-1.5 font-sans text-[8px] font-semibold tracking-[0.12em] text-[#F5EBDD]">
                    {String(selectedImage + 1).padStart(2, "0")} /{" "}
                    {String(images.length).padStart(2, "0")}
                  </div>
                )}

                {/* Product Badge */}
                {product.badge && (
                  <span className="absolute left-3 top-3 bg-[#21130D] px-3 py-1.5 font-sans text-[7px] font-bold tracking-[0.16em] text-[#F5EBDD] sm:left-4 sm:top-4 sm:text-[8px]">
                    {product.badge}
                  </span>
                )}

                {/* Wishlist */}
                <button
                  type="button"
                  onClick={handleWishlist}
                  aria-label={
                    isWishlisted ? "Remove from wishlist" : "Add to wishlist"
                  }
                  className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center bg-[#FCF8F2]/90 transition-all duration-300 sm:right-4 sm:top-4 sm:h-10 sm:w-10 ${
                    isWishlisted
                      ? "text-[#C99524]"
                      : "text-[#21130D] hover:bg-[#C99524]"
                  }`}
                >
                  <FiHeart
                    className="h-4 w-4"
                    fill={isWishlisted ? "currentColor" : "none"}
                  />
                </button>

                {/* Previous Image */}
                {images.length > 1 && (
                  <button
                    type="button"
                    onClick={previousImage}
                    aria-label="Previous product image"
                    className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-[#FCF8F2]/90 text-[#21130D] opacity-100 transition-all duration-300 hover:bg-[#C99524] sm:left-4 sm:h-10 sm:w-10 md:opacity-0 md:group-hover:opacity-100"
                  >
                    <FiArrowLeft className="h-4 w-4" />
                  </button>
                )}

                {/* Next Image */}
                {images.length > 1 && (
                  <button
                    type="button"
                    onClick={nextImage}
                    aria-label="Next product image"
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center bg-[#FCF8F2]/90 text-[#21130D] opacity-100 transition-all duration-300 hover:bg-[#C99524] sm:right-4 sm:h-10 sm:w-10 md:opacity-0 md:group-hover:opacity-100"
                  >
                    <FiArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Small Image Selector */}
            {images.length > 1 && (
              <div className="mt-3 flex items-center justify-center">
                <div className="flex max-w-full gap-2 overflow-x-auto scrollbar-none">
                  {images.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      aria-label={`View product image ${index + 1}`}
                      className={`relative h-12 w-12 shrink-0 overflow-hidden border transition-all duration-300 sm:h-14 sm:w-14 ${
                        selectedImage === index
                          ? "border-2 border-[#C99524]"
                          : "border border-[#E5D8C8] hover:border-[#C99524]/60"
                      }`}
                    >
                      <Image
                        src={image}
                        alt={`${product.name} ${index + 1}`}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Image Indicators */}
            {images.length > 1 && (
              <div className="mt-3 flex justify-center gap-1.5">
                {images.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View image ${index + 1}`}
                    className={`h-1 rounded-full transition-all duration-300 ${
                      selectedImage === index
                        ? "w-5 bg-[#C99524]"
                        : "w-1.5 bg-[#C9B9AA]"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* =========================
              RIGHT - PRODUCT INFO
          ========================= */}
          <div className="flex flex-col justify-center">
            {/* Category */}
            <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
              {product.category?.toUpperCase()}
            </p>

            {/* Product Name */}
            <h1 className="mt-3 max-w-2xl font-heading text-4xl leading-[0.95] tracking-[-0.02em] text-[#21130D] sm:text-5xl lg:text-[52px]">
              {product.name}
            </h1>

            {/* Description */}
            {product.description && (
              <p className="mt-5 max-w-xl font-sans text-sm leading-7 text-[#6B5A4E]">
                {product.description}
              </p>
            )}

            {/* Price */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="font-sans text-2xl font-bold text-[#21130D]">
                {formatPrice(product.price)}
              </span>

              {product.originalPrice && (
                <>
                  <span className="font-sans text-sm text-[#9A8B7E] line-through">
                    {formatPrice(product.originalPrice)}
                  </span>

                  {discount > 0 && (
                    <span className="bg-[#F5EBDD] px-2.5 py-1 font-sans text-[9px] font-bold tracking-[0.12em] text-[#C99524]">
                      {discount}% OFF
                    </span>
                  )}
                </>
              )}
            </div>

            {/* Divider */}
            <div className="my-6 h-px bg-[#E5D8C8]" />

            {/* Variant */}
            {product.variants?.length > 0 && (
              <div className="mt-1">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-sans text-[9px] font-bold tracking-[0.2em] text-[#21130D]">
                    SELECT VARIANT
                  </span>

                  {product.variantType && (
                    <span className="font-sans text-[10px] text-[#9A8B7E]">
                      {product.variantType}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const variantValue = getVariantValue(variant);

                    return (
                      <button
                        key={variantValue}
                        type="button"
                        onClick={() => setSelectedVariant(variantValue)}
                        aria-pressed={selectedVariant === variantValue}
                        className={`min-w-12 border px-3.5 py-2 font-sans text-xs transition-all ${
                          selectedVariant === variantValue
                            ? "border-[#C99524] bg-[#F5EBDD] text-[#21130D]"
                            : "border-[#E5D8C8] bg-white text-[#21130D] hover:border-[#C99524] hover:text-[#C99524]"
                        }`}
                      >
                        {variantValue}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="mt-5 flex items-center gap-4">
              <span className="font-sans text-[9px] font-bold tracking-[0.2em] text-[#21130D]">
                QUANTITY
              </span>
              <div className="flex h-10 items-center border border-[#D9C9B8] bg-[#FCF8F2]">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                  aria-label="Decrease quantity"
                  className="flex h-full w-10 items-center justify-center text-[#21130D] transition-colors hover:bg-[#F5EBDD] hover:text-[#C99524]"
                >
                  <FiMinus className="h-3.5 w-3.5" />
                </button>
                <span className="flex h-full min-w-[42px] items-center justify-center border-x border-[#D9C9B8] font-sans text-sm font-semibold text-[#21130D]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((current) => current + 1)}
                  aria-label="Increase quantity"
                  className="flex h-full w-10 items-center justify-center text-[#21130D] transition-colors hover:bg-[#F5EBDD] hover:text-[#C99524]"
                >
                  <FiPlus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!availableStock || (product.variants?.length > 0 && !selectedVariant)}
                className="flex h-14 w-full items-center justify-center gap-3 bg-[#21130D] px-6 font-sans text-[11px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D] disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:flex-1 sm:text-[10px]"
              >
                <FiShoppingBag className="h-5 w-5 sm:h-4 sm:w-4" />
                ADD TO CART
              </button>

              <button
                type="button"
                disabled={!availableStock}
                className="flex h-14 w-full items-center justify-center gap-3 border border-[#21130D] px-6 font-sans text-[11px] font-bold tracking-[0.2em] text-[#21130D] transition-all duration-300 hover:bg-[#21130D] hover:text-[#F5EBDD] disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:flex-1 sm:text-[10px]"
              >
                BUY NOW
              </button>
            </div>

            {/* Delivery Info */}
            <div className="mt-7 border-t border-[#E5D8C8] pt-5">
              <div className="flex gap-3">
                <FiTruck className="mt-0.5 h-5 w-5 shrink-0 text-[#C99524]" />

                <div>
                  <p className="font-sans text-xs font-bold text-[#21130D]">
                    Delivery & Shipping
                  </p>

                  <p className="mt-1 font-sans text-xs leading-5 text-[#6B5A4E]">
                    Enter your pincode at checkout to check delivery
                    availability and charges.
                  </p>
                </div>
              </div>
            </div>

            {/* Product Highlights */}
            {product.highlights?.length > 0 && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {product.highlights.map((highlight) => (
                  <div
                    key={highlight}
                    className="flex items-center gap-2 font-sans text-xs text-[#6B5A4E]"
                  >
                    <FiCheck className="h-3.5 w-3.5 text-[#C99524]" />
                    {highlight}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Product Description */}
      {product.longDescription && (
        <section className="border-t border-[#E5D8C8] bg-[#F5EBDD]">
          <div className="mx-auto max-w-[1300px] px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
            <div className="grid gap-8 lg:grid-cols-[0.4fr_1fr]">
              <div>
                <div className="flex items-center gap-3">
                  <span className="h-px w-10 bg-[#C99524]" />

                  <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                    PRODUCT DETAILS
                  </span>
                </div>
              </div>

              <div>
                <p className="max-w-3xl font-sans text-sm leading-8 text-[#6B5A4E]">
                  {product.longDescription}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Back */}
      <div className="mx-auto max-w-[1300px] px-5 py-7 sm:px-8 lg:px-10">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 font-sans text-[9px] font-bold tracking-[0.2em] text-[#6B5A4E] transition-colors hover:text-[#C99524]"
        >
          <FiArrowLeft className="h-4 w-4" />
          BACK TO PRODUCTS
        </Link>
      </div>
    </main>
  );
}
