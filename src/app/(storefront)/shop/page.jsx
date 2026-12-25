import { Suspense } from "react";
import ShopPageContent from "@/components/shop/ShopPageContent";

export default function ShopPage() {
  // ShopPageContent reads the filters from the URL (useSearchParams).
  return (
    <Suspense fallback={null}>
      <ShopPageContent />
    </Suspense>
  );
}
