import FAQPageContent from "@/components/faq/FAQPageContent";

export const metadata = {
  title: "FAQs | Shringar General Store",
  description:
    "Find answers to frequently asked questions about Shringar General Store, orders, delivery, payments, returns, products, accounts and coupons.",
};

export default async function FAQPage({ searchParams }) {
  const resolvedSearchParams = await searchParams;

  return <FAQPageContent initialCategory={resolvedSearchParams?.category} />;
}
