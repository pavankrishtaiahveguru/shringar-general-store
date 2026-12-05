"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { FiMinus, FiPlus } from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

export default function FAQAccordion({ faqs }) {
  const [openId, setOpenId] = useState(null);
  const shouldReduceMotion = useReducedMotionPreference();

  return (
    <div className="border-y border-[#E5D8C8]">
      {faqs.map((faq, index) => {
        const isOpen = openId === faq.id;
        const answerId = `faq-answer-${faq.id}`;
        const questionId = `faq-question-${faq.id}`;

        return (
          <motion.article
            key={faq.id}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.28,
              delay: shouldReduceMotion ? 0 : Math.min(index * 0.035, 0.2),
            }}
            className="border-b border-[#E5D8C8] last:border-b-0"
          >
            <h2>
              <button
                id={questionId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={answerId}
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="flex min-h-[68px] w-full items-center justify-between gap-5 py-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C99524] sm:min-h-[76px] sm:py-5"
              >
                <span className="flex min-w-0 items-start gap-4 sm:gap-6">
                  <span
                    aria-hidden="true"
                    className="mt-1 shrink-0 font-sans text-[9px] font-semibold tracking-[0.15em] text-[#C99524]"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="font-heading text-lg leading-snug text-[#21130D] sm:text-xl">
                    {faq.question}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center border transition-colors duration-300 ${
                    isOpen
                      ? "border-[#C99524] bg-[#F5EBDD] text-[#C99524]"
                      : "border-[#E5D8C8] text-[#6B5A4E]"
                  }`}
                >
                  {isOpen ? (
                    <FiMinus className="h-4 w-4" />
                  ) : (
                    <FiPlus className="h-4 w-4" />
                  )}
                </span>
              </button>
            </h2>

            <motion.div
              id={answerId}
              role="region"
              aria-labelledby={questionId}
              aria-hidden={!isOpen}
              inert={!isOpen}
              initial={false}
              animate={{
                height: isOpen ? "auto" : 0,
                opacity: isOpen ? 1 : 0,
              }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.25,
                ease: "easeInOut",
              }}
              className="overflow-hidden"
            >
              <p className="max-w-3xl pb-6 pl-8 font-sans text-xs leading-6 text-[#6B5A4E] sm:pb-7 sm:pl-12 sm:text-sm sm:leading-7">
                {faq.answer}
              </p>
            </motion.div>
          </motion.article>
        );
      })}
    </div>
  );
}
