import { Suspense } from "react";
import ReturnExchangeFlow from "@/components/returns/ReturnExchangeFlow";

export const metadata = {
  title: "Return / Exchange | Shringar General Store",
  description: "Request a return or exchange for an order from Shringar General Store.",
};

export default function ReturnExchangePage() {
  return (
    <Suspense fallback={null}>
      <ReturnExchangeFlow />
    </Suspense>
  );
}
