"use client";

import { useEffect, useState } from "react";
import ProductCard from "@/components/product/ProductCard";
import { apiRequest } from "@/lib/apiClient";
import { getProductBadge } from "@/utils/productBadge";

function mapRelatedProduct(product) {
  const image =
    product.images?.find((item) => item.is_primary)?.image_url ||
    product.images?.[0]?.image_url ||
    null;

  return {
    ...product,
    category:
      typeof product.category === "string"
        ? product.category
        : product.category?.name || "",
    subcategory:
      typeof product.subcategory === "string"
        ? product.subcategory
        : product.subcategory?.name || "",
    image,
    price: Number(product.price),
    originalPrice:
      product.original_price == null ? null : Number(product.original_price),
    badge: getProductBadge(product),
    href: `/product/${encodeURIComponent(product.slug)}`,
  };
}

function RelatedProductsSkeleton() {
  return (
    <div
      className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4"
      aria-hidden="true"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="animate-pulse">
          <div className="aspect-[4/5] rounded-card bg-[#F5EBDD]" />
          <div className="pt-4 sm:pt-5">
            <div className="h-2 w-1/3 rounded bg-[#E5D8C8]" />
            <div className="mt-3 h-5 w-4/5 rounded bg-[#E5D8C8]" />
            <div className="mt-4 h-4 w-1/2 rounded bg-[#E5D8C8]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RelatedProducts({ productId }) {
  const [retry, setRetry] = useState(0);
  const [request, setRequest] = useState({
    productId,
    retry,
    loading: true,
    products: [],
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    apiRequest(
      `products/related/${encodeURIComponent(productId)}?limit=4`,
      {
        cache: "no-store",
        signal: controller.signal,
      },
    )
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(response.data?.products)) {
          throw new Error("Related products are unavailable right now.");
        }
        setRequest({
          productId,
          retry,
          loading: false,
          products: response.data.products.map(mapRelatedProduct),
          error: null,
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (process.env.NODE_ENV === "development") {
          console.error("Failed to load related products.", {
            productId,
            status: error.status ?? null,
            message: error.message,
          });
        }
        setRequest({
          productId,
          retry,
          loading: false,
          products: [],
          error: "Related products are temporarily unavailable.",
        });
      });

    return () => controller.abort();
  }, [productId, retry]);

  const isCurrentRequest =
    request.productId === productId && request.retry === retry;
  const isLoading = !isCurrentRequest || request.loading;
  const products = isCurrentRequest ? request.products : [];
  const error = isCurrentRequest ? request.error : null;

  if (!isLoading && !error && products.length === 0) return null;

  return (
    <section className="border-t border-[#E5D8C8]">
      <div className="mx-auto max-w-[1300px] px-5 py-12 sm:px-8 sm:py-14 lg:px-10 lg:py-16">
        <div className="mb-8 sm:mb-10">
          <h2 className="font-product font-medium text-3xl tracking-[-0.02em] text-[#21130D] sm:text-4xl">
            You May Also Like
          </h2>
          <p className="mt-2 font-sans text-sm text-[#6B5A4E]">
            Discover more pieces from our collection.
          </p>
        </div>

        {isLoading ? (
          <div role="status" aria-label="Loading related products">
            <RelatedProductsSkeleton />
          </div>
        ) : error ? (
          <div className="border border-[#E5D8C8] bg-[#F5EBDD] px-5 py-6 text-center">
            <p className="font-sans text-sm text-[#6B5A4E]">{error}</p>
            <button
              type="button"
              onClick={() => setRetry((attempt) => attempt + 1)}
              className="mt-4 font-sans text-xs font-bold text-[#21130D] underline underline-offset-4 hover:text-[#C99524]"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index === 0}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
