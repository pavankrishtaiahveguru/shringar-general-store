"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  FiArrowLeft,
  FiCheck,
  FiHeart,
  FiShoppingBag,
  FiTruck,
} from "react-icons/fi";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import ProductImageGallery from "@/components/product/ProductImageGallery";
import RelatedProducts from "@/components/product/RelatedProducts";
import ProductStockBadge from "@/components/product/ProductStockBadge";
import VariantSelector from "@/components/product/VariantSelector";
import VariantStockStatus from "@/components/product/VariantStockStatus";
import {
  getAvailableStock,
  getStockStatus,
} from "@/utils/productAvailability";
import { getDisplayableProductSku } from "@/utils/productSku";
import {
  clampQuantity,
  findSelectedVariant,
  getVariantValue,
} from "@/utils/variantSelection";
import { galleryImageUrls } from "@/utils/variantImages";

export default function ProductDetails({ product }) {
  const router = useRouter();
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants?.[0]?.id ?? null,
  );
  const [buyNowQuantity, setBuyNowQuantity] = useState(1);
  const [buyNowPending, setBuyNowPending] = useState(false);
  const [addPending, setAddPending] = useState(false);
  const { addToCart, cartItems, validateBuyNowSelection } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const isWishlisted = isInWishlist(product.id);
  const hasVariants = product.variants?.length > 0;
  const selectedVariantDetails = findSelectedVariant(
    product.variants,
    selectedVariantId,
  );
  const selectedVariant = getVariantValue(selectedVariantDetails);
  const productImages = product.images?.length
    ? product.images
    : product.image
      ? [product.image]
      : [];
  const galleryImages = galleryImageUrls(productImages, selectedVariantDetails);
  const sku =
    selectedVariantDetails?.sku || getDisplayableProductSku(product.sku);
  const availableStock = hasVariants
    ? selectedVariantDetails?.active === false
      ? 0
      : getAvailableStock(selectedVariantDetails)
    : getAvailableStock(product);
  const stockStatus = hasVariants
    ? selectedVariantDetails
      ? getStockStatus(selectedVariantDetails)
      : "out_of_stock"
    : getStockStatus(product);
  const canPurchase =
    availableStock > 0 && (!hasVariants || Boolean(selectedVariantDetails));
  const displayPrice = selectedVariantDetails?.price ?? product.price;
  const displayOriginalPrice =
    selectedVariantDetails?.original_price ??
    selectedVariantDetails?.originalPrice ??
    product.originalPrice;

  const inCartQuantity = (cartItems ?? [])
    .filter(
      (item) =>
        item.id === product.id &&
        (item.variantId || null) === (selectedVariantDetails?.id || null),
    )
    .reduce((total, item) => total + item.quantity, 0);

  // Stock can change while the page is open; re-read it when the tab returns.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);

  const handleSelectVariant = (variantId) => {
    const variant = findSelectedVariant(product.variants, variantId);
    setSelectedVariantId(variantId);
    setBuyNowQuantity((quantity) =>
      clampQuantity(quantity, getAvailableStock(variant)),
    );
  };

  const formatPrice = (price) => {
    return `₹${price.toLocaleString("en-IN")}`;
  };

  const discount = displayOriginalPrice
    ? Math.round(
        ((displayOriginalPrice - displayPrice) / displayOriginalPrice) * 100,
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

  const handleAddToCart = async () => {
    if (!canPurchase || addPending) return;
    if (inCartQuantity >= availableStock) {
      toast.error(
        `Only ${availableStock} available, and your cart already has them.`,
      );
      return;
    }
    if (hasVariants) {
      setAddPending(true);
      const validation = await validateBuyNowSelection(
        product,
        selectedVariantDetails.id,
        inCartQuantity + 1,
      );
      setAddPending(false);
      if (!validation.valid) {
        toast.error(validation.message);
        router.refresh();
        return;
      }
    }
    if (!addToCart(product, 1, selectedVariant)) {
      toast.error("This product is currently unavailable.");
      return;
    }
    toast.success("Added to cart", {
      description: `${product.name} has been added to your cart.`,
    });
  };

  const handleBuyNow = async () => {
    if (!product?.id || !product?.slug) {
      toast.error("This product cannot be checked out.");
      return;
    }
    if (
      hasVariants &&
      (!selectedVariantDetails ||
        !selectedVariantDetails.id ||
        selectedVariantDetails.active === false)
    ) {
      toast.error("Select an available product variant.");
      return;
    }

    const quantity = Number(buyNowQuantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      toast.error("Enter a valid quantity.");
      return;
    }

    setBuyNowPending(true);
    try {
      const variantId = hasVariants ? selectedVariantDetails.id : null;
      const validation = await validateBuyNowSelection(
        product,
        variantId,
        quantity,
      );
      if (!validation.valid) {
        toast.error(validation.message);
        router.refresh();
        return;
      }

      const selection = new URLSearchParams({
        purchase: "buy-now",
        slug: product.slug,
        quantity: String(quantity),
      });
      if (variantId) selection.set("variant_id", variantId);
      router.push(`/checkout?${selection.toString()}`);
    } catch (error) {
      console.error("Unable to start Buy Now checkout.", error);
      toast.error(error.message || "Unable to start checkout. Please try again.");
    } finally {
      setBuyNowPending(false);
    }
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
          <div className="relative mx-auto w-full max-w-[400px]">
            {/* Keyed by variant, so switching starts again at its first image. */}
            <ProductImageGallery
              key={selectedVariantDetails?.id ?? product.id}
              productName={product.name}
              images={galleryImages}
              badge={product.badge}
            />
            <button
              type="button"
              onClick={handleWishlist}
              aria-label={
                isWishlisted ? "Remove from wishlist" : "Add to wishlist"
              }
              className={`absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#FCF8F2]/90 transition-all duration-300 sm:right-4 sm:top-4 ${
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
            <h1 className="mt-3 max-w-2xl type-name text-3xl text-[#21130D] sm:text-4xl lg:text-[44px]">
              {product.name}
            </h1>

            {sku && (
              <p className="mt-3 font-sans text-xs tracking-[0.08em] text-[#9A8B7E]">
                SKU: {sku}
              </p>
            )}

            {/* Description */}
            {product.description && (
              <p className="mt-5 max-w-xl font-sans text-sm leading-7 text-[#6B5A4E]">
                {product.description}
              </p>
            )}

            {/* Price */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                <span className="font-sans text-2xl font-bold text-[#21130D]">
                  {formatPrice(Number(displayPrice))}
                </span>

                {!hasVariants && stockStatus && (
                  <ProductStockBadge status={stockStatus} />
                )}
              </div>

              {displayOriginalPrice && (
                <>
                  <span className="font-sans text-sm text-[#9A8B7E] line-through">
                    {formatPrice(Number(displayOriginalPrice))}
                  </span>

                  {discount > 0 && (
                    <span className="bg-[#F5EBDD] px-2.5 py-1 font-sans text-[9px] font-bold tracking-[0.12em] text-[#C99524]">
                      {discount}% OFF
                    </span>
                  )}
                </>
              )}
            </div>

            {hasVariants ? (
              <VariantStockStatus
                item={selectedVariantDetails}
                className="mt-2"
              />
            ) : (
              stockStatus === "out_of_stock" && (
                <p className="mt-2 font-sans text-xs text-[#A6423B]">
                  This product is currently unavailable.
                </p>
              )
            )}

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

                <VariantSelector
                  variants={product.variants}
                  selectedId={selectedVariantDetails?.id}
                  onSelect={handleSelectVariant}
                />
              </div>
            )}

            <div className="mt-6 flex items-center gap-4">
              <label
                htmlFor="buy-now-quantity"
                className="font-sans text-[9px] font-bold tracking-[0.18em] text-[#6B5A4E]"
              >
                BUY NOW QUANTITY
              </label>
              <input
                id="buy-now-quantity"
                type="number"
                min="1"
                max={Math.max(availableStock, 1)}
                step="1"
                value={buyNowQuantity}
                onChange={(event) =>
                  // Leave the field empty while it is being retyped.
                  setBuyNowQuantity(
                    event.target.value === ""
                      ? ""
                      : clampQuantity(event.target.value, availableStock),
                  )
                }
                disabled={buyNowPending || !canPurchase}
                className="h-10 w-20 rounded-control border border-[#D9C9B8] bg-[#FCF8F2] px-3 text-center font-sans text-sm font-semibold text-[#21130D] disabled:opacity-60"
              />
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col gap-4 sm:flex-row">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!canPurchase || addPending}
                className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#21130D] px-6 font-sans text-[11px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D] disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:flex-1 sm:text-[10px]"
              >
                <FiShoppingBag className="h-5 w-5 sm:h-4 sm:w-4" />
                ADD TO CART
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={
                  buyNowPending ||
                  !canPurchase ||
                  !product?.id ||
                  !product?.slug ||
                  (hasVariants && !selectedVariantDetails)
                }
                className="flex h-14 w-full items-center justify-center gap-3 rounded-xl border border-[#C99524] bg-[#C99524] px-6 font-sans text-[11px] font-bold tracking-[0.2em] text-[#21130D] transition-all duration-300 hover:border-[#E7B83E] hover:bg-[#E7B83E] disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:flex-1 sm:text-[10px]"
              >
                {buyNowPending ? "CHECKING STOCK..." : "BUY NOW"}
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
                    Estimated Delivery:{" "}
                    <span className="font-semibold text-[#C99524]">
                      5–7 Working Days
                    </span>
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

      <RelatedProducts productId={product.id} />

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
