"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import SparkleLoader from "@/components/common/SparkleLoader";
import OrderConfirmationContent from "@/components/checkout/OrderConfirmationContent";

export default function OrderConfirmationByIdPage() {
  return (
    <Suspense
      fallback={
        <SparkleLoader fullScreen showText text="Loading confirmation..." />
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
