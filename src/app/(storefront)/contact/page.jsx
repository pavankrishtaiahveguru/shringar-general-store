"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FaInstagram } from "react-icons/fa";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import {
  buildContactMessage,
  CONTACT_MESSAGE_MAX,
  CONTACT_SUBJECTS,
  readContactValues,
  validateContact,
} from "@/lib/contactMessage";
import { whatsappUrl } from "@/lib/whatsapp";
import {
  FiArrowUpRight,
  FiClock,
  FiMail,
  FiMapPin,
  FiPhone,
  FiSend,
} from "react-icons/fi";

const instagramLinks = [
  {
    name: "Shringar Fancy Costumes",
    href: "https://www.instagram.com/shringar.fancy.costumes/",
  },
  {
    name: "Shringar 1989",
    href: "https://www.instagram.com/shringar.1989/",
  },
  {
    name: "Shringar Jewellery",
    href: "https://www.instagram.com/shringar.jewellery.kmr/",
  },
];

const leftVariants = {
  hidden: {
    opacity: 0,
    x: -60,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.7,
      ease: "easeOut",
    },
  },
};

const rightVariants = {
  hidden: {
    opacity: 0,
    x: 60,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.7,
      ease: "easeOut",
    },
  },
};

export default function ContactPage() {
  const shouldReduceMotion = useReducedMotionPreference();
  const [errors, setErrors] = useState({});
  const [chatUrl, setChatUrl] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const values = readContactValues(new FormData(form));
    const nextErrors = validateContact(values);
    const [firstInvalid] = Object.keys(nextErrors);

    setErrors(nextErrors);

    if (firstInvalid) {
      setChatUrl("");
      form.elements.namedItem(firstInvalid)?.focus();
      return;
    }

    const url = whatsappUrl(buildContactMessage(values));

    setChatUrl(url);
    // Opened directly from the click so the browser does not block it.
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function handleChange(event) {
    const { name } = event.target;

    // Any edit makes the prepared link out of date.
    setChatUrl("");
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  }

  function fieldProps(name) {
    return {
      id: name,
      name,
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": errors[name] ? `${name}-error` : undefined,
    };
  }

  function fieldError(name) {
    return errors[name] ? (
      <p id={`${name}-error`} className="mt-1 font-sans text-[10px] leading-4 text-[#A12D2D]">
        {errors[name]}
      </p>
    ) : null;
  }

  return (
    <main className="overflow-hidden bg-[#FCF8F2] text-[#21130D]">
      {/* =========================================================
          HERO
      ========================================================= */}
      <section className="relative overflow-hidden bg-[#21130D]">
        {/* Decorative Circles */}
        <div className="pointer-events-none absolute -right-40 -top-48 h-[430px] w-[430px] rounded-full border border-[#C99524]/15" />

        <div className="pointer-events-none absolute -bottom-56 -left-40 h-[430px] w-[430px] rounded-full border border-[#C99524]/10" />

        <div className="relative mx-auto flex min-h-[340px] items-center justify-center px-5 py-14 sm:min-h-[370px] sm:px-8 lg:px-12">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.8,
              ease: "easeOut",
            }}
            className="relative z-10 mx-auto max-w-4xl text-center"
          >
            {/* Eyebrow */}
            <div className="mb-5 flex items-center justify-center gap-3">
              <span className="h-px w-10 bg-[#C99524]" />

              <span className="font-sans text-[9px] font-bold tracking-[0.35em] text-[#D9B76A]">
                GET IN TOUCH
              </span>

              <span className="h-px w-10 bg-[#C99524]" />
            </div>

            {/* Heading */}
            <h1 className="font-heading text-[clamp(2.5rem,12vw,4.875rem)] leading-[0.88] tracking-[-0.04em] text-[#FCF8F2] sm:text-6xl md:text-7xl lg:text-[78px]">
              We would love
              <br />
              <span className="italic text-[#E7B83E]">to hear from you.</span>
            </h1>

            {/* Description */}
            <p className="mx-auto mt-5 max-w-xl font-sans text-xs leading-6 text-[#C9B9AA] sm:text-sm">
              Questions about our collections, orders or availability? Our team
              is here to help.
            </p>
          </motion.div>
        </div>
      </section>

      {/* =========================================================
          CONTACT + FORM
      ========================================================= */}
      <section className="py-16 sm:py-20 lg:py-24">
        <div className="mx-auto grid max-w-[1200px] items-start gap-12 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20 lg:px-12">
          {/* =====================================================
              LEFT - CONTACT INFORMATION
          ===================================================== */}
          <motion.div
            variants={leftVariants}
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
          >
            {/* Section Label */}
            <div className="mb-4 flex items-center gap-3">
              <span className="h-px w-10 bg-[#C99524]" />

              <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                CONTACT US
              </span>
            </div>

            {/* Heading */}
            <h2 className="font-heading text-4xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-5xl">
              We&apos;re here
              <br />
              <span className="italic text-[#C99524]">to help.</span>
            </h2>

            <p className="mt-5 max-w-md font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm">
              Reach out to us for product enquiries, orders, availability,
              delivery information or anything else you need assistance with.
            </p>

            {/* Contact Information */}
            <div className="mt-8 space-y-5">
              {/* Address */}
              <div className="flex gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-[#E5D8C8] text-[#C99524]">
                  <FiMapPin className="h-4 w-4" />
                </div>

                <div>
                  <p className="font-sans text-[8px] font-bold tracking-[0.25em] text-[#9A8B7E]">
                    VISIT OUR STORE
                  </p>

                  <p className="mt-1 font-heading text-xl text-[#21130D]">
                    Kamareddy, Telangana
                  </p>

                  <p className="font-sans text-[10px] text-[#6B5A4E]">India</p>
                </div>
              </div>

              {/* Phone */}
              <div className="flex gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-[#E5D8C8] text-[#C99524]">
                  <FiPhone className="h-4 w-4" />
                </div>

                <div>
                  <p className="font-sans text-[8px] font-bold tracking-[0.25em] text-[#9A8B7E]">
                    CALL US
                  </p>

                  <a
                    href="tel:+919739438339"
                    className="mt-1 block cursor-pointer font-heading text-xl text-[#21130D] transition-colors hover:text-[#C99524]"
                  >
                    +91 97394 38339
                  </a>

                  <p className="font-sans text-[10px] text-[#6B5A4E]">
                    We&apos;re happy to help.
                  </p>
                </div>
              </div>

              {/* Email */}
              <div className="flex gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-[#E5D8C8] text-[#C99524]">
                  <FiMail className="h-4 w-4" />
                </div>

                <div className="min-w-0">
                  <p className="font-sans text-[8px] font-bold tracking-[0.25em] text-[#9A8B7E]">
                    EMAIL US
                  </p>

                  <a
                    href="mailto:info@shringargeneralstore.com"
                    className="mt-1 block cursor-pointer break-all font-heading text-lg text-[#21130D] transition-colors hover:text-[#C99524]"
                  >
                    info@shringargeneralstore.com
                  </a>

                  <p className="font-sans text-[10px] text-[#6B5A4E]">
                    Send us your enquiry.
                  </p>
                </div>
              </div>

              {/* Hours */}
              <div className="flex gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-[#E5D8C8] text-[#C99524]">
                  <FiClock className="h-4 w-4" />
                </div>

                <div>
                  <p className="font-sans text-[8px] font-bold tracking-[0.25em] text-[#9A8B7E]">
                    STORE HOURS
                  </p>

                  <p className="mt-1 font-heading text-lg leading-tight text-[#21130D]">
                    Mon – Sat · 10:00 AM – 8:30 PM
                  </p>

                  <p className="font-sans text-[10px] text-[#6B5A4E]">
                    Sunday · 12:00 PM – 7:30 PM
                  </p>
                </div>
              </div>
            </div>

            {/* Instagram */}
            <div className="mt-8 border-t border-[#E5D8C8] pt-6">
              <p className="font-sans text-[8px] font-bold tracking-[0.25em] text-[#9A8B7E]">
                FOLLOW SHRINGAR
              </p>

              <div className="mt-3 space-y-2">
                {instagramLinks.map((account) => (
                  <a
                    key={account.href}
                    href={account.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex w-fit cursor-pointer items-center gap-2 font-sans text-xs text-[#6B5A4E] transition-colors hover:text-[#C99524]"
                  >
                    <FaInstagram className="h-3.5 w-3.5 text-[#C99524]" />

                    <span>{account.name}</span>

                    <FiArrowUpRight className="h-3 w-3 opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100" />
                  </a>
                ))}
              </div>
            </div>
          </motion.div>

          {/* =====================================================
              RIGHT - CONTACT FORM
          ===================================================== */}
          <motion.div
            variants={rightVariants}
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="rounded-feature bg-[#F5EBDD] p-5 shadow-[0_8px_24px_rgba(74,46,24,0.06)] sm:p-7 lg:p-8"
          >
            {/* Header */}
            <div className="mb-6">
              <p className="font-sans text-[8px] font-bold tracking-[0.25em] text-[#C99524]">
                CONTACT FORM
              </p>

              <h3 className="mt-1 font-heading text-2xl text-[#21130D] sm:text-3xl">
                Send us a message
              </h3>
            </div>

            <form className="space-y-4" noValidate onSubmit={handleSubmit} onChange={handleChange}>
              {/* Name + Phone */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="name"
                    className="mb-1.5 block font-sans text-[8px] font-bold tracking-[0.2em] text-[#6B5A4E]"
                  >
                    YOUR NAME
                  </label>

                  <input
                    {...fieldProps("name")}
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    placeholder="Enter your name"
                    className="h-11 w-full rounded-control border border-[#E5D8C8] bg-[#FCF8F2] px-3.5 font-sans text-xs text-[#21130D] outline-none transition-colors placeholder:text-[#9A8B7E] focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
                  />
                  {fieldError("name")}
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-1.5 block font-sans text-[8px] font-bold tracking-[0.2em] text-[#6B5A4E]"
                  >
                    PHONE NUMBER
                  </label>

                  <input
                    {...fieldProps("phone")}
                    type="tel"
                    autoComplete="tel"
                    maxLength={20}
                    placeholder="+91 XXXXX XXXXX"
                    className="h-11 w-full rounded-control border border-[#E5D8C8] bg-[#FCF8F2] px-3.5 font-sans text-xs text-[#21130D] outline-none transition-colors placeholder:text-[#9A8B7E] focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
                  />
                  {fieldError("phone")}
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block font-sans text-[8px] font-bold tracking-[0.2em] text-[#6B5A4E]"
                >
                  EMAIL ADDRESS
                </label>

                <input
                  {...fieldProps("email")}
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-control border border-[#E5D8C8] bg-[#FCF8F2] px-3.5 font-sans text-xs text-[#21130D] outline-none transition-colors placeholder:text-[#9A8B7E] focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
                />
                {fieldError("email")}
              </div>

              {/* Subject */}
              <div>
                <label
                  htmlFor="subject"
                  className="mb-1.5 block font-sans text-[8px] font-bold tracking-[0.2em] text-[#6B5A4E]"
                >
                  SUBJECT
                </label>

                <select
                  {...fieldProps("subject")}
                  defaultValue=""
                  className="h-11 w-full rounded-control border border-[#E5D8C8] bg-[#FCF8F2] px-3.5 font-sans text-xs text-[#21130D] outline-none transition-colors focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
                >
                  <option value="" disabled>
                    Select a subject
                  </option>
                  {CONTACT_SUBJECTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {fieldError("subject")}
              </div>

              {/* Message */}
              <div>
                <label
                  htmlFor="message"
                  className="mb-1.5 block font-sans text-[8px] font-bold tracking-[0.2em] text-[#6B5A4E]"
                >
                  YOUR MESSAGE
                </label>

                <textarea
                  {...fieldProps("message")}
                  rows={4}
                  maxLength={CONTACT_MESSAGE_MAX}
                  placeholder="Tell us how we can help..."
                  className="w-full resize-none rounded-control border border-[#E5D8C8] bg-[#FCF8F2] px-3.5 py-3 font-sans text-xs leading-5 text-[#21130D] outline-none transition-colors placeholder:text-[#9A8B7E] focus-visible:border-[#C99524] focus-visible:ring-2 focus-visible:ring-[#C99524]/30"
                />
                {fieldError("message")}
              </div>

              {/* Submit */}
              <button
                type="submit"
                className="group flex h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-action bg-[#21130D] font-sans text-[9px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
              >
                SEND MESSAGE
                <FiSend className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
              </button>

              <p className="text-center font-sans text-[9px] leading-4 text-[#9A8B7E]">
                WhatsApp will open with your message filled in. Review it there
                and press Send to reach us.
              </p>

              {chatUrl ? (
                <p role="status" className="text-center font-sans text-[10px] leading-4 text-[#6B5A4E]">
                  WhatsApp didn&apos;t open?{" "}
                  <a
                    href={chatUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cursor-pointer font-bold text-[#21130D] underline underline-offset-2 hover:text-[#C99524]"
                  >
                    Open it here
                  </a>
                </p>
              ) : null}
            </form>
          </motion.div>
        </div>
      </section>

      {/* =========================================================
          BOTTOM CTA
      ========================================================= */}
      <section className="bg-[#21130D]">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.7,
            ease: "easeOut",
          }}
          className="mx-auto max-w-[1600px] px-5 py-14 text-center sm:px-8 lg:px-12 lg:py-16"
        >
          <div className="mx-auto max-w-2xl">
            <div className="mb-4 flex items-center justify-center gap-3">
              <span className="h-px w-10 bg-[#C99524]" />

              <span className="font-sans text-[8px] font-bold tracking-[0.3em] text-[#D9B76A]">
                VISIT SHRINGAR
              </span>

              <span className="h-px w-10 bg-[#C99524]" />
            </div>

            <h2 className="font-heading text-4xl leading-none text-[#FCF8F2] sm:text-5xl">
              Tradition looks better
              <br />
              <span className="italic text-[#E7B83E]">in person.</span>
            </h2>

            <p className="mx-auto mt-4 max-w-lg font-sans text-xs leading-6 text-[#C9B9AA]">
              Visit our store in Kamareddy and explore the Shringar collection
              in person.
            </p>

            <Link
              href="/about"
              className="group mt-6 inline-flex cursor-pointer items-center gap-3 rounded-action border border-[#C99524] px-6 py-3 font-sans text-[9px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
            >
              LEARN MORE ABOUT US
              <FiArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </Link>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
