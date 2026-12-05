"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import OrderConfirmationContent from "@/components/checkout/OrderConfirmationContent";

export default function OrderConfirmationByIdPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-dvh bg-[#FCF8F2] p-10 text-center">
          Loading confirmation...
        </main>
      }
    >
      <OrderConfirmationByIdContent />
    </Suspense>
  );
}

function OrderConfirmationByIdContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = typeof params.orderId === "string" ? params.orderId : "";
  const isGuestOrder = searchParams.get("guest") === "1";

  return (
    <OrderConfirmationContent
      key={`${orderId}-${isGuestOrder}`}
      orderId={orderId}
      isGuestOrder={isGuestOrder}
    />
  );
}
