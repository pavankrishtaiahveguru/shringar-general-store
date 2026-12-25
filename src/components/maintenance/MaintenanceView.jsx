"use client";

import Image from "next/image";
import { FiClock, FiMail, FiMapPin, FiPhone } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import { MotionConfig, motion } from "framer-motion";
import { STORE_CONTACT } from "@/lib/maintenance";

const rise = {
  hidden: { opacity: 0, y: 14 },
  show: (delay = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.55, delay, ease: "easeOut" } }),
};

function ContactLink({ href, icon: Icon, label, value, external }) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="group flex min-h-14 scroll-mt-32 items-center gap-4 rounded-2xl border border-[#E5D8C8] bg-white px-4 py-3 text-left transition-colors hover:border-[#C99524] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F5EBDD] text-[#8B681B] transition-colors group-hover:bg-[#C99524] group-hover:text-[#21130D]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block font-sans text-[10px] font-bold tracking-[0.22em] text-[#6B5A4E]">{label}</span>
        <span className="block break-words font-sans text-sm font-semibold text-[#21130D]">{value}</span>
      </span>
    </a>
  );
}

// The customer-facing maintenance page. Purely presentational: the live page
// feeds it the saved settings, and the admin preview feeds it the admin's draft
// (inside an iframe, so responsive breakpoints are real). It makes no API calls
// and has no navigation to the shop, cart, wishlist or checkout.
export default function MaintenanceView({ heading, message, reopeningMessage }) {
  const reopening = (reopeningMessage || "").trim();
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-[#F5EBDD] pt-[7.5rem] font-sans text-[#21130D] sm:pt-[calc(6rem+1px)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgba(201,149,36,0.16),transparent_65%)]"
        />

        {/* Fixed, so the root's top padding reserves its height (7.5rem stacked,
            6rem + 1px border from sm). The background repeats the page colour and
            top glow so content cannot show through while scrolling. */}
        <header className="fixed inset-x-0 top-0 z-50 border-b border-[#C99524]/25 bg-[#F5EBDD] bg-[radial-gradient(ellipse_at_top,rgba(201,149,36,0.16),transparent_65%)] bg-[length:100%_520px] bg-no-repeat">
          <div className="mx-auto flex max-w-[1180px] flex-col items-center gap-2 px-5 py-5 sm:flex-row sm:justify-between sm:px-8">
            <div className="flex items-center gap-3" aria-label="Shringar General Store">
              <Image src="/logo/sgs-logo.png" alt="" width={56} height={56} priority className="h-14 w-14 object-contain" />
              <div className="text-left">
                <p className="font-heading text-3xl leading-none">Shringar</p>
                <p className="mt-1 flex items-center gap-2 text-[8px] font-semibold tracking-[0.32em] text-[#8B681B]">
                  <span className="h-px w-4 bg-[#C99524]" aria-hidden="true" />
                  GENERAL STORE
                  <span className="h-px w-4 bg-[#C99524]" aria-hidden="true" />
                </p>
              </div>
            </div>
            <p className="text-[10px] font-bold tracking-[0.3em] text-[#8B681B]">ESTABLISHED IN 1989</p>
          </div>
        </header>

        <main className="relative flex-1">
          <section aria-labelledby="maintenance-heading" className="mx-auto grid max-w-[1180px] items-center gap-10 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-20">
            <motion.div initial="hidden" animate="show" variants={rise} className="text-center lg:text-left">
              <p
                role="status"
                className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#E6D5A9] bg-[#FBF5E6] px-4 text-[10px] font-bold tracking-[0.22em] text-[#6B5A4E]"
              >
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-[#C99524] opacity-60 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#C99524]" />
                </span>
                MAINTENANCE IN PROGRESS
              </p>
              <h1 id="maintenance-heading" className="mt-5 break-words font-heading text-4xl leading-[1.1] sm:text-5xl lg:text-6xl">
                {heading}
              </h1>
              <div aria-hidden="true" className="mx-auto mt-6 flex items-center justify-center gap-3 lg:mx-0 lg:justify-start">
                <span className="h-px w-12 bg-[#C99524]" />
                <span className="h-1.5 w-1.5 rotate-45 bg-[#C99524]" />
                <span className="h-px w-12 bg-[#C99524]" />
              </div>
              <p className="mx-auto mt-6 max-w-xl whitespace-pre-line break-words text-base leading-8 text-[#6B5A4E] lg:mx-0">
                {message}
              </p>
              {reopening && (
                <p className="mx-auto mt-6 flex max-w-xl items-start justify-center gap-3 rounded-2xl border border-[#E5D8C8] bg-white px-4 py-3 text-left text-sm leading-6 text-[#21130D] lg:mx-0 lg:justify-start">
                  <FiClock className="mt-1 h-4 w-4 shrink-0 text-[#8B681B]" aria-hidden="true" />
                  <span className="break-words"><span className="font-bold">Reopening: </span>{reopening}</span>
                </p>
              )}
            </motion.div>

            <motion.div initial="hidden" animate="show" custom={0.12} variants={rise} className="mx-auto w-full max-w-[520px]">
              <div className="rounded-[28px] border border-[#C99524]/35 bg-white p-2 shadow-[0_24px_60px_rgba(74,46,24,0.14)]">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[22px]">
                  <Image
                    src="/images/store/store-front.jpg"
                    alt="Shringar General Store: the storefront and jewellery showroom"
                    fill
                    priority
                    sizes="(min-width: 1024px) 520px, 90vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </motion.div>
          </section>

          <section aria-labelledby="maintenance-help" className="mx-auto max-w-[1180px] px-5 pb-10 sm:px-8 sm:pb-14">
            <motion.div initial="hidden" animate="show" custom={0.2} variants={rise} className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-[28px] bg-white p-6 shadow-[0_18px_50px_rgba(74,46,24,0.08)] sm:p-8">
                <p className="text-[10px] font-bold tracking-[0.3em] text-[#8B681B]">NEED HELP?</p>
                <h2 id="maintenance-help" className="mt-2 font-heading text-2xl sm:text-3xl">We&rsquo;re here to help</h2>
                <p className="mt-3 text-sm leading-7 text-[#6B5A4E]">
                  Contact the store if you need assistance with an order you have already placed.
                </p>
                <div className="mt-5 grid gap-3">
                  <ContactLink href={STORE_CONTACT.phoneHref} icon={FiPhone} label="CALL US" value={STORE_CONTACT.phoneDisplay} />
                  <ContactLink href={STORE_CONTACT.whatsappHref} icon={FaWhatsapp} label="WHATSAPP" value="Chat with the store" external />
                  <ContactLink href={STORE_CONTACT.emailHref} icon={FiMail} label="EMAIL" value={STORE_CONTACT.email} />
                </div>
                <div className="mt-5 flex items-start gap-3 text-sm leading-6 text-[#6B5A4E]">
                  <FiClock className="mt-1 h-4 w-4 shrink-0 text-[#8B681B]" aria-hidden="true" />
                  <div>
                    {STORE_CONTACT.hours.map((line) => <p key={line}>{line}</p>)}
                  </div>
                </div>
                <div className="mt-2 flex items-start gap-3 text-sm leading-6 text-[#6B5A4E]">
                  <FiMapPin className="mt-1 h-4 w-4 shrink-0 text-[#8B681B]" aria-hidden="true" />
                  <p>{STORE_CONTACT.place}</p>
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-[28px] border border-[#C99524]/30 bg-[#FCF8F2] p-6 sm:p-8">
                <p className="text-[10px] font-bold tracking-[0.3em] text-[#8B681B]">YOUR ORDERS</p>
                <h2 className="mt-2 font-heading text-2xl sm:text-3xl">Your orders are safe</h2>
                <p className="mt-3 text-sm leading-7 text-[#6B5A4E]">
                  Maintenance only affects access to our website. Orders you have already placed are not affected.
                  While the site is unavailable, please use the contact details here and we will help you with your order.
                </p>
              </div>
            </motion.div>
          </section>
        </main>

        <footer className="relative border-t border-[#C99524]/25 bg-[#21130D] text-[#FCF8F2]">
          <div className="mx-auto flex max-w-[1180px] flex-col items-center gap-2 px-5 py-6 text-center sm:flex-row sm:justify-between sm:px-8 sm:text-left">
            <p className="font-heading text-xl">
              Shringar <span className="text-xs font-sans font-semibold tracking-[0.28em] text-[#D9B76A]">GENERAL STORE</span>
            </p>
            <p className="text-[10px] font-semibold tracking-[0.24em] text-[#D9B76A]">ESTABLISHED IN 1989</p>
            <p className="text-[11px] tracking-[0.06em] text-[#B9A99C]">© {new Date().getFullYear()} Shringar General Store. All rights reserved.</p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
