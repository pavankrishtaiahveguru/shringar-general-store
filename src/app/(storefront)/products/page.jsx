import CategoryProducts from "@/components/category/CategoryProducts";
import { apiRequest } from "@/lib/apiClient";
import { getProductBadge } from "@/utils/productBadge";

export const dynamic = "force-dynamic";

function mapProduct(product) {
  const image =
    product.images?.find((item) => item.is_primary)?.image_url ||
    product.images?.[0]?.image_url ||
    null;

  return {
    ...product,
    category: product.category?.name || "",
    subcategory: product.subcategory?.name || null,
    subcategorySlug: product.subcategory?.slug || null,
    image,
    price: Number(product.price),
    originalPrice:
      product.original_price == null ? null : Number(product.original_price),
    badge: getProductBadge(product),
    href: `/product/${encodeURIComponent(product.slug)}`,
  };
}

export default async function ProductsPage({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const query = (
    Array.isArray(resolvedSearchParams?.search)
      ? resolvedSearchParams.search[0]
      : resolvedSearchParams?.search || ""
  ).trim();
  let products = [];
  let error = null;

  try {
    const endpoint = query
      ? `products/search?q=${encodeURIComponent(query)}`
      : "products";
    const response = await apiRequest(endpoint, { cache: "no-store" });
    if (!Array.isArray(response.data?.products)) {
      throw new Error("The products API returned incomplete data.");
    }
    products = response.data.products.map(mapProduct);
  } catch (requestError) {
    error = requestError.message || "Products are unavailable right now.";
  }

  return (
    <main className="min-h-dvh bg-[#FCF8F2] text-[#21130D]">
      <section className="border-b border-[#E5D8C8] bg-[#F5EBDD]">
        <div className="mx-auto max-w-[1600px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
          <p className="mb-3 font-sans text-[10px] font-bold tracking-[0.3em] text-[#C99524]">
            {query ? "SEARCH RESULTS" : "THE SHRINGAR COLLECTION"}
          </p>
          <h1 className="font-product font-medium text-5xl leading-[0.95] tracking-[-0.03em] sm:text-6xl">
            {query ? (
              <>
                Results for <span className="italic text-[#C99524]">{query}</span>
              </>
            ) : (
              <>
                All <span className="italic text-[#C99524]">Products</span>
              </>
            )}
          </h1>
          <form action="/products" method="get" className="mt-7 flex max-w-xl gap-3">
            <input
              type="search"
              name="search"
              defaultValue={query}
              placeholder="Search products..."
              aria-label="Search products"
              className="h-12 min-w-0 flex-1 rounded-control border border-[#D9C9B8] bg-[#FCF8F2] px-4 font-sans text-sm outline-none focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
            />
            <button
              type="submit"
              className="h-12 rounded-action bg-[#21130D] px-5 font-sans text-[10px] font-bold tracking-[0.14em] text-[#F5EBDD] hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
            >
              SEARCH
            </button>
          </form>
        </div>
      </section>

      {error ? (
        <p role="alert" className="mx-auto max-w-3xl px-5 py-16 text-center text-sm text-[#6B5A4E]">
          {error}
        </p>
      ) : (
        <CategoryProducts
          category={{ name: query ? `Search: ${query}` : "All products" }}
          products={products}
        />
      )}
    </main>
  );
}
