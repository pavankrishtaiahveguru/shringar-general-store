"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import OrderFinder from "@/components/returns/OrderFinder";
import OrderSummary from "@/components/returns/OrderSummary";
import RequestForm from "@/components/returns/RequestForm";

function Section({ id, eyebrow, title, description, children }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-24 rounded-[28px] bg-white p-6 shadow-[0_18px_50px_rgba(74,46,24,0.10)] sm:p-10"
    >
      <p className="font-sans text-[10px] font-bold tracking-[0.3em] text-[#C99524]">{eyebrow}</p>
      <h2 id={`${id}-title`} className="mt-2 font-heading text-2xl leading-tight sm:text-3xl">{title}</h2>
      <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-[#6B5A4E]">{description}</p>
      <div className="mt-6 max-w-xl">{children}</div>
    </section>
  );
}

// The Return page: two separate request paths with different rules.
export default function ReturnPageContent() {
  const order = useSearchParams().get("order") || "";
  const [found, setFound] = useState(null); // { view, contact }: one lookup serves both request forms
  const reset = () => setFound(null);
  return (
    <main className="min-w-0 flex-1 bg-[#F5EBDD] px-4 py-10 text-[#21130D] sm:px-8 sm:py-16">
      <div className="mx-auto w-full max-w-[860px] space-y-8">
        <header className="text-center">
          <h1 className="font-heading text-3xl sm:text-4xl">Returns</h1>
          <p className="mt-2 font-sans text-sm text-[#6B5A4E]">
            Choose what applies to you. Looking for a replacement instead?{" "}
            <Link href={order ? `/exchange?order=${encodeURIComponent(order)}` : "/exchange"} className="font-semibold text-[#C99524] underline underline-offset-4">
              Request an exchange
            </Link>
          </p>
          <nav aria-label="Return options" className="mt-4 flex flex-wrap justify-center gap-3 font-sans text-xs font-bold tracking-[0.12em]">
            <a href="#wrong-or-damaged" className="border border-[#21130D] px-4 py-2 hover:bg-white">WRONG OR DAMAGED ITEM</a>
            <a href="#return-a-product" className="border border-[#21130D] px-4 py-2 hover:bg-white">RETURN A PRODUCT</a>
          </nav>
        </header>

        <section aria-labelledby="find-order-title" className="scroll-mt-24 rounded-[28px] bg-white p-6 shadow-[0_18px_50px_rgba(74,46,24,0.10)] sm:p-10">
          <p className="font-sans text-[10px] font-bold tracking-[0.3em] text-[#C99524]">STEP 1</p>
          <h2 id="find-order-title" className="mt-2 font-heading text-2xl leading-tight sm:text-3xl">Find your order</h2>
          <p className="mt-3 max-w-2xl font-sans text-sm leading-6 text-[#6B5A4E]">
            Enter your order details once. We will show what you can request for this order.
          </p>
          <div className="mt-6 max-w-xl">
            {found ? (
              <OrderSummary view={found.view} onReset={reset} />
            ) : (
              <OrderFinder idPrefix="find" initialOrder={order} onFound={(view, contact) => setFound({ view, contact })} />
            )}
          </div>
        </section>

        <Section
          id="wrong-or-damaged"
          eyebrow="WRONG OR DAMAGED ITEM"
          title="Received a Wrong or Damaged Item?"
          description="If you received an incorrect, damaged or defective product, report the issue within 48 hours of delivery. Verified claims are reviewed by our team, and Shringar General Store covers the applicable return transportation charges for approved cases."
        >
          <RequestForm key={found?.view.token || "none"} mode="claim" idPrefix="claim" view={found?.view} contact={found?.contact} onReset={reset} />
        </Section>

        <Section
          id="return-a-product"
          eyebrow="CUSTOMER RETURN"
          title="Return a Product"
          description="If you no longer need a purchased product, you can request a return subject to our published return policy and manual approval."
        >
          <RequestForm key={found?.view.token || "none"} mode="return" idPrefix="return" view={found?.view} contact={found?.contact} onReset={reset} />
          <p className="mt-5 text-center font-sans text-xs text-[#6B5A4E]">
            Read our return policy{" "}
            <Link href="/return-policy" className="font-semibold text-[#C99524] underline underline-offset-4">here</Link>
          </p>
        </Section>
      </div>
    </main>
  );
}
