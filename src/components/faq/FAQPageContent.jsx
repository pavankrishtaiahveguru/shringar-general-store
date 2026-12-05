"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
} from "framer-motion";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { FiArrowLeft, FiArrowUpRight } from "react-icons/fi";
import FAQAccordion from "@/components/faq/FAQAccordion";

const categories = [
  "All",
  "Orders",
  "Shipping & Delivery",
  "Payments",
  "Returns & Exchanges",
  "Products",
  "Account",
  "Coupons",
];

const faqs = [
  {
    id: "placing-an-order",
    category: "Orders",
    question: "How can I place an order?",
    answer:
      "Browse our collections, select your preferred product, choose the available options, add the product to your cart and continue to checkout.",
  },
  {
    id: "cancelling-an-order",
    category: "Orders",
    question: "Can I cancel my order?",
    answer:
      "Order cancellation depends on the current processing status of your order. Please contact our support team as soon as possible if you need to cancel an order.",
  },
  {
    id: "delivery-availability",
    category: "Shipping & Delivery",
    question: "Where do you deliver?",
    answer:
      "Delivery availability depends on the serviceable pincode entered during checkout.",
  },
  {
    id: "tracking-an-order",
    category: "Shipping & Delivery",
    question: "How can I track my order?",
    answer:
      "Once your order has been shipped, tracking information can be provided through your order details when available.",
  },
  {
    id: "payment-methods",
    category: "Payments",
    question: "What payment methods are available?",
    answer:
      "Available payment methods will be shown during checkout based on the payment options enabled for your order.",
  },
  {
    id: "returning-a-product",
    category: "Returns & Exchanges",
    question: "Can I return a product?",
    answer:
      "Return eligibility depends on the product and the applicable return policy. Please review the return conditions before submitting a request.",
  },
  {
    id: "online-product-availability",
    category: "Products",
    question: "Are all products available online?",
    answer:
      "Product availability shown on the website reflects the current online inventory available for purchase.",
  },
  {
    id: "managing-your-account",
    category: "Account",
    question: "How can I manage my account?",
    answer:
      "You can manage your profile, orders, wishlist, cart, saved addresses and account preferences from the My Account section.",
  },
  {
    id: "using-a-coupon",
    category: "Coupons",
    question: "How do I use a coupon code?",
    answer:
      "Enter your valid coupon code in the coupon field during checkout and apply it before completing your order.",
  },
];

export default function FAQPageContent({ initialCategory = "All" }) {
  const [activeCategory, setActiveCategory] = useState(
    categories.includes(initialCategory) ? initialCategory : "All",
  );
  const reduceMotion = useReducedMotionPreference();
  const visibleFAQs =
    activeCategory === "All"
      ? faqs
      : faqs.filter((faq) => faq.category === activeCategory);

  return (
    <main className="min-w-0 flex-1 bg-[#FCF8F2] text-[#21130D]">
      <section className="border-b border-[#E5D8C8] bg-[#F5EBDD]">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.55, ease: "easeOut" }}
          className="mx-auto max-w-[1600px] px-5 py-12 text-center sm:px-8 sm:py-16 lg:px-12"
        >
          <div className="mb-5 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-[#C99524] sm:w-14" />
            <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524] sm:text-[10px] sm:tracking-[0.35em]">
              SHRINGAR GENERAL STORE
            </p>
            <span className="h-px w-8 bg-[#C99524] sm:w-14" />
          </div>

          <h1 className="font-heading text-[clamp(2.45rem,9vw,4.75rem)] leading-[0.95] tracking-[-0.04em] text-[#21130D]">
            Frequently Asked
            <br />
            <span className="italic text-[#C99524]">Questions</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm sm:leading-7">
            Everything you need to know about shopping with Shringar. Find quick
            answers about orders, delivery, payments, returns and more.
          </p>
          <span
            aria-hidden="true"
            className="mx-auto mt-7 block h-px w-16 bg-[#C99524]/70"
          />
        </motion.div>
      </section>

      <section className="py-10 sm:py-14 lg:py-16">
        <div className="mx-auto w-full max-w-5xl px-5 sm:px-8 lg:px-12">
          <div className="mb-5 flex items-center gap-3">
            <span className="h-px w-8 bg-[#C99524]" />
            <h2 className="font-sans text-[9px] font-bold tracking-[0.28em] text-[#9A8B7E]">
              FIND ANSWERS BY TOPIC
            </h2>
          </div>

          <nav
            aria-label="FAQ categories"
            className="-mx-5 mb-7 w-[calc(100%+2.5rem)] overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:w-full sm:px-0 md:mb-9"
          >
            <div className="flex w-max gap-2 pr-5 sm:pr-0 md:mx-auto md:w-auto md:flex-wrap md:justify-center md:gap-2.5">
              {categories.map((category) => {
                const isActive = activeCategory === category;

                return (
                  <motion.button
                    key={category}
                    type="button"
                    aria-pressed={isActive}
                    aria-controls="faq-list"
                    onClick={() => setActiveCategory(category)}
                    whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                    transition={{ duration: 0.25 }}
                    className={`min-h-11 shrink-0 border px-4 font-sans text-[9px] font-bold tracking-[0.13em] transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] sm:px-5 sm:text-[10px] sm:tracking-[0.16em] ${
                      isActive
                        ? "border-[#21130D] bg-[#21130D] text-[#FCF8F2]"
                        : "border-[#E5D8C8] bg-[#FCF8F2] text-[#6B5A4E] hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524]"
                    }`}
                  >
                    {category.toUpperCase()}
                  </motion.button>
                );
              })}
            </div>
          </nav>

          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={activeCategory}
              id="faq-list"
              aria-live="polite"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
            >
              <FAQAccordion faqs={visibleFAQs} />
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <section className="bg-[#21130D]">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: reduceMotion ? 0 : 0.45, ease: "easeOut" }}
          className="mx-auto flex max-w-[1600px] flex-col items-center px-5 py-12 text-center sm:px-8 sm:py-14 lg:px-12"
        >
          <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#D9B76A]">
            STILL NEED HELP?
          </p>
          <h2 className="mt-2 font-heading text-3xl text-[#FCF8F2] sm:text-4xl">
            We&apos;re here <span className="italic text-[#E7B83E]">to help.</span>
          </h2>
          <p className="mt-3 max-w-lg font-sans text-xs leading-6 text-[#C9B9AA] sm:text-sm">
            If you couldn&apos;t find the answer you&apos;re looking for, our team is
            happy to assist you.
          </p>

          <div className="mt-6 flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <Link
              href="/contact"
              className="inline-flex min-h-12 flex-1 items-center justify-between gap-3 bg-[#C99524] px-5 font-sans text-[9px] font-bold tracking-[0.17em] text-[#21130D] transition-colors duration-300 hover:bg-[#E7B83E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FCF8F2]"
            >
              CONTACT US
              <FiArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/account"
              className="inline-flex min-h-12 flex-1 items-center justify-between gap-3 border border-[#C99524] px-5 font-sans text-[9px] font-bold tracking-[0.17em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FCF8F2]"
            >
              <FiArrowLeft className="h-4 w-4" />
              BACK TO ACCOUNT
            </Link>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
