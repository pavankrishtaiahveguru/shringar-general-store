"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import OrderFinder from "@/components/returns/OrderFinder";
import OrderSummary from "@/components/returns/OrderSummary";
import RequestForm from "@/components/returns/RequestForm";

// The Exchange page: same product, variant and quantity; manual approval.
export default function ExchangePageContent() {
  const order = useSearchParams().get("order") || "";
  const [found, setFound] = useState(null);
  const reset = () => setFound(null);
  return (
    <main className="min-w-0 flex-1 bg-[#F5EBDD] px-4 py-10 text-[#21130D] sm:px-8 sm:py-16">
      <div className="mx-auto w-full max-w-[860px] space-y-6">
        <section aria-labelledby="exchange-title" className="rounded-[28px] bg-white p-6 shadow-[0_18px_50px_rgba(74,46,24,0.10)] sm:p-10">
          <p className="font-sans text-[10px] font-bold tracking-[0.3em] text-[#C99524]">EXCHANGE</p>
          <h1 id="exchange-title" className="mt-2 font-heading text-3xl leading-tight sm:text-4xl">Exchange a Product</h1>
          <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-[#6B5A4E]">
            Request a replacement of the same product and variant, subject to our published policy and manual approval. Once approved and the original item is received and checked, we ship the replacement at no extra charge.
          </p>
          <div className="mt-6 max-w-xl">
            {found ? (
              <div className="space-y-8">
                <OrderSummary view={found.view} onReset={reset} />
                <RequestForm key={found.view.token} mode="exchange" idPrefix="exchange" view={found.view} contact={found.contact} onReset={reset} />
              </div>
            ) : (
              <OrderFinder idPrefix="exchange-find" initialOrder={order} onFound={(view, contact) => setFound({ view, contact })} />
            )}
          </div>
        </section>
        <p className="text-center font-sans text-xs text-[#6B5A4E]">
          Want a refund instead?{" "}
          <Link href={order ? `/return?order=${encodeURIComponent(order)}` : "/return"} className="font-semibold text-[#C99524] underline underline-offset-4">Go to returns</Link>
          {" · "}
          <Link href="/return-policy" className="font-semibold text-[#C99524] underline underline-offset-4">Return &amp; exchange policy</Link>
        </p>
      </div>
    </main>
  );
}
