"use client";

import { Suspense } from "react";
import SparkleLoader from "@/components/common/SparkleLoader";
import { useSearchParams } from "next/navigation";
import OrderConfirmationContent from "@/components/checkout/OrderConfirmationContent";

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={<SparkleLoader fullScreen showText text="Loading confirmation..." />}>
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
