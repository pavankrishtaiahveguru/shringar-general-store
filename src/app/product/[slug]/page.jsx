import { notFound } from "next/navigation";
import ProductDetails from "@/components/product/ProductDetails";
import { getProductBySlug } from "@/data/products";

export default async function ProductPage({ params }) {
  const { slug } = await params;

  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return <ProductDetails key={product.id} product={product} />;
}
