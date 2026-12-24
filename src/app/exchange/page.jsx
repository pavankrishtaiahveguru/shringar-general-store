import { Suspense } from "react";
import ExchangePageContent from "@/components/returns/ExchangePageContent";

export const metadata = {
  title: "Exchange | Shringar General Store",
  description: "Request an exchange for an order from Shringar General Store.",
};

export default function ExchangePage() {
  return (
    <Suspense fallback={null}>
      <ExchangePageContent />
    </Suspense>
  );
}
