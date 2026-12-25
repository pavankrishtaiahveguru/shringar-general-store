"use client";

import { Suspense } from "react";
import FullScreenLoader from "@/components/common/FullScreenLoader";
import { useSearchParams } from "next/navigation";
import OrderConfirmationContent from "@/components/checkout/OrderConfirmationContent";

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={<FullScreenLoader delayed text="Loading confirmation..." />}>
      <LegacyOrderConfirmationContent />
    </Suspense>
  );
}

function LegacyOrderConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const isGuestOrder = searchParams.get("guest") === "1";
  return (
    <OrderConfirmationContent
      key={`${orderId || ""}-${isGuestOrder}`}
      orderId={orderId}
      isGuestOrder={isGuestOrder}
    />
  );
}
