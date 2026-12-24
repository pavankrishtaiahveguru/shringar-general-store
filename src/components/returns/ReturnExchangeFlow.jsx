"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

// The existing /return-exchange route is kept as the entry point (navbar, order
// page and old links all point here) and now routes customers to the dedicated
// Return or Exchange page, carrying the order number along.
export default function ReturnExchangeFlow() {
  const order = useSearchParams().get("order");
  const suffix = order ? `?order=${encodeURIComponent(order)}` : "";
  const cards = [
    {
      href: `/return${suffix}`,
      title: "Return",
      text: "Report a wrong, damaged or defective item, or return a product you no longer need.",
      action: "GO TO RETURNS",
    },
    {
      href: `/exchange${suffix}`,
      title: "Exchange",
      text: "Ask for a replacement of the same product and variant.",
      action: "GO TO EXCHANGES",
    },
  ];
  return (
    <main className="min-w-0 flex-1 bg-[#F5EBDD] px-4 py-10 text-[#21130D] sm:px-8 sm:py-16">
      <div className="mx-auto w-full max-w-[860px]">
        <h1 className="text-center font-heading text-3xl sm:text-4xl">Return / Exchange</h1>
        <p className="mt-2 text-center font-sans text-sm text-[#6B5A4E]">What would you like to do?</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {cards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="flex flex-col rounded-[28px] bg-white p-6 shadow-[0_18px_50px_rgba(74,46,24,0.10)] transition-shadow hover:shadow-[0_18px_50px_rgba(74,46,24,0.18)] sm:p-8"
            >
              <h2 className="font-heading text-2xl">{card.title}</h2>
              <p className="mt-3 flex-1 font-sans text-sm leading-6 text-[#6B5A4E]">{card.text}</p>
              <span className="mt-6 font-sans text-xs font-bold tracking-[0.18em] text-[#C99524]">{card.action} →</span>
            </Link>
          ))}
        </div>
        <p className="mt-6 text-center font-sans text-xs text-[#6B5A4E]">
          Read our return policy{" "}
          <Link href="/return-policy" className="font-semibold text-[#C99524] underline underline-offset-4">here</Link>
        </p>
      </div>
    </main>
  );
}
