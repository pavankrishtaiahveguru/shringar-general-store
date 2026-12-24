"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { FiArrowUpRight } from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

const DEFAULT_NOTICE =
  "The information on this page is general guidance and should be confirmed against the services and practices currently used by Shringar General Store.";

export default function LegalPage({
  title,
  description,
  sections,
  lastUpdated = "Last updated: November 30, 2026",
  notice = DEFAULT_NOTICE,
  actions = null,
  mobileToc = false,
}) {
  const reduceMotion = useReducedMotionPreference();

  return (
    <main className="min-w-0 flex-1 bg-[#FCF8F2] text-[#21130D]">
      <section className="border-b border-[#E5D8C8] bg-[#F5EBDD]">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.45, ease: "easeOut" }}
          className="mx-auto max-w-[1600px] px-5 py-10 text-center sm:px-8 sm:py-12 lg:px-12 lg:py-14"
        >
          <div className="mb-4 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-[#C99524] sm:w-12" />
            <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524] sm:text-[10px] sm:tracking-[0.35em]">
              SHRINGAR GENERAL STORE
            </p>
            <span className="h-px w-8 bg-[#C99524] sm:w-12" />
          </div>

          <h1 className="font-heading text-[clamp(2.4rem,8vw,4.5rem)] leading-[0.98] tracking-[-0.04em] text-[#21130D]">
            {title}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm sm:leading-7">
            {description}
          </p>
          {lastUpdated ? (
            <p className="mt-4 font-sans text-[9px] font-medium tracking-[0.12em] text-[#9A8B7E]">
              {lastUpdated}
            </p>
          ) : null}
          {actions}
        </motion.div>
      </section>

      <div className="mx-auto grid w-full max-w-[1280px] min-w-0 gap-8 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14 lg:px-12 lg:py-16">
        <aside className="hidden lg:block">
          <nav
            aria-label="On this page"
            className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto border-l border-[#E5D8C8] pl-5"
          >
            <p className="mb-4 font-sans text-[9px] font-bold tracking-[0.25em] text-[#C99524]">
              ON THIS PAGE
            </p>
            <ul className="space-y-3">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="block font-sans text-xs leading-5 text-[#6B5A4E] transition-colors hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0">
          {mobileToc && (
            <details className="mb-8 border border-[#E5D8C8] bg-white lg:hidden">
              <summary className="flex min-h-12 cursor-pointer items-center justify-between px-4 font-sans text-[10px] font-bold tracking-[0.2em] text-[#C99524]">
                ON THIS PAGE
              </summary>
              <ul className="border-t border-[#E5D8C8] py-1">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="flex min-h-11 items-center px-4 font-sans text-xs text-[#6B5A4E] hover:text-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C99524]"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {notice && (
            <div className="mb-8 border-l-2 border-[#C99524] bg-[#F5EBDD]/70 px-4 py-4 sm:px-5">
              <p className="font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm sm:leading-7">
                {notice}
              </p>
            </div>
          )}

          <div className="divide-y divide-[#E5D8C8]">
            {sections.map((section, index) => (
              <motion.section
                key={section.id}
                id={section.id}
                aria-labelledby={`${section.id}-heading`}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.35,
                  delay: reduceMotion ? 0 : Math.min(index * 0.025, 0.15),
                }}
                className="scroll-mt-28 py-6 first:pt-0 sm:py-7"
              >
                <h2
                  id={`${section.id}-heading`}
                  className="font-heading text-2xl leading-tight text-[#21130D] sm:text-3xl"
                >
                  {section.title}
                </h2>
                {section.content ? (
                  <div className="mt-3 max-w-3xl">{section.content}</div>
                ) : (
                  <div className="mt-3 max-w-3xl space-y-3">
                    {section.paragraphs.map((paragraph, paragraphIndex) => (
                      <p
                        key={`${section.id}-${paragraphIndex}`}
                        className="font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm sm:leading-7"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                )}
              </motion.section>
            ))}
          </div>
        </div>
      </div>

      <section className="border-t border-[#E5D8C8] bg-[#F5EBDD]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-5 px-5 py-9 sm:px-8 sm:py-10 md:flex-row md:items-center lg:px-12">
          <div>
            <p className="font-sans text-[9px] font-bold tracking-[0.25em] text-[#C99524]">
              QUESTIONS ABOUT THIS PAGE?
            </p>
            <h2 className="mt-1 font-heading text-2xl text-[#21130D] sm:text-3xl">
              We&apos;re here to help.
            </h2>
            <p className="mt-2 max-w-xl font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm">
              Contact our team if you have a question about our website or these
              details.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex min-h-12 w-full items-center justify-between gap-4 bg-[#21130D] px-5 font-sans text-[9px] font-bold tracking-[0.17em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] sm:w-auto sm:min-w-48"
          >
            CONTACT US
            <FiArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
