"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import OrderConfirmationContent from "@/components/checkout/OrderConfirmationContent";

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-[#FCF8F2] p-10 text-center">Loading confirmation...</main>}>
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
