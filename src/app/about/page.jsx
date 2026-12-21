"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { useCategories } from "@/context/CategoriesContext";
import {
  FiArrowUpRight,
  FiHeart,
  FiMapPin,
  FiShoppingBag,
  FiStar,
  FiGlobe,
  FiUsers,
  FiCheck,
} from "react-icons/fi";

const fadeUp = {
  hidden: {
    opacity: 0,
    y: 40,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      ease: "easeOut",
    },
  },
};

const slideLeft = {
  hidden: {
    opacity: 0,
    x: -70,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.8,
      ease: "easeOut",
    },
  },
};

const slideRight = {
  hidden: {
    opacity: 0,
    x: 70,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.8,
      ease: "easeOut",
    },
  },
};

const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const values = [
  {
    icon: FiStar,
    number: "01",
    title: "Quality",
    description:
      "We believe every product should offer value, quality and a shopping experience our customers can feel confident about.",
  },
  {
    icon: FiHeart,
    number: "02",
    title: "Customer Care",
    description:
      "Our customers are at the heart of Shringar. We aim to make every interaction simple, comfortable and trustworthy.",
  },
  {
    icon: FiShoppingBag,
    number: "03",
    title: "Variety",
    description:
      "From jewellery and fashion accessories to everyday essentials, our collections are designed for different needs and occasions.",
  },
];

const highlights = [
  {
    icon: FiUsers,
    title: "Family Owned",
    description:
      "A family-owned business proudly serving customers from Kamareddy.",
  },
  {
    icon: FiGlobe,
    title: "Now Online",
    description:
      "Taking our trusted shopping experience online and making it accessible across INDIA.",
  },
  {
    icon: FiShoppingBag,
    title: "Multiple Categories",
    description:
      "A diverse collection covering jewellery, fashion, beauty and everyday essentials.",
  },
];

export default function AboutPage() {
  const shouldReduceMotion = useReducedMotionPreference();
  const { categories, status: categoryStatus } = useCategories();
  return (
    <main className="overflow-hidden bg-[#FCF8F2] text-[#21130D]">
      {/* =========================================================
          HERO
      ========================================================= */}
      <section className="relative overflow-hidden bg-[#21130D]">
        <div className="pointer-events-none absolute -right-40 -top-44 h-[430px] w-[430px] rounded-full border border-[#C99524]/15" />

        <div className="pointer-events-none absolute -bottom-52 -left-40 h-[420px] w-[420px] rounded-full border border-[#C99524]/10" />

        <div className="relative mx-auto flex min-h-[350px] items-center justify-center px-5 py-14 sm:min-h-[390px] sm:px-8 lg:px-12">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.8,
              ease: "easeOut",
            }}
            className="relative z-10 mx-auto max-w-4xl text-center"
          >
            <div className="mb-5 flex items-center justify-center gap-3">
              <span className="h-px w-10 bg-[#C99524]" />

              <span className="font-sans text-[9px] font-bold tracking-[0.35em] text-[#D9B76A]">
                ABOUT SHRINGAR
              </span>

              <span className="h-px w-10 bg-[#C99524]" />
            </div>

            <h1 className="font-heading text-[clamp(2.5rem,12vw,4.5rem)] leading-[0.9] tracking-[-0.04em] text-[#FCF8F2] sm:text-6xl md:text-7xl lg:text-[78px]">
              A legacy of
              <br />
              <span className="italic text-[#E7B83E]">
                tradition &amp; trust.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl font-sans text-xs leading-6 text-[#C9B9AA] sm:text-sm">
              Family-owned and proudly serving Kamareddy since 1989.
            </p>
          </motion.div>
        </div>
      </section>

      {/* =========================================================
          ABOUT OUR BUSINESS
      ========================================================= */}
      <section className="py-16 sm:py-20 lg:py-24">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:px-12">
          {/* About image */}
          <motion.div
            variants={slideLeft}
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
          >
            <div className="relative aspect-[3/2] overflow-hidden rounded-feature border border-[#E5D8C8] bg-[#F5EBDD] shadow-[0_8px_24px_rgba(74,46,24,0.07)]">
              <Image
                src="/images/about/about.png"
                alt="Shringar General Store"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
                priority
              />
            </div>
          </motion.div>

          {/* Content */}
          <motion.div
            variants={slideRight}
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
          >
            <div className="mb-4 flex items-center gap-3">
              <span className="h-px w-10 bg-[#C99524]" />

              <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                ABOUT OUR BUSINESS
              </span>
            </div>

            <h2 className="font-heading text-4xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-5xl">
              A trusted name
              <br />
              <span className="italic text-[#C99524]">since 1989.</span>
            </h2>

            <div className="mt-6 space-y-4 font-sans text-sm leading-7 text-[#6B5A4E]">
              <p>
                Established in 1989, our family-owned business has proudly
                served Kamareddy, and we are now excited to bring our trusted
                service online across INDIA.
              </p>

              <p>
                Shringar General Store brings together a wide range of products
                under one roof, making it easier for customers to discover
                products for celebrations, special occasions, personal needs and
                everyday shopping.
              </p>

              <p>
                As we move online, our goal is to make the convenience of
                shopping from Shringar available beyond our local store while
                continuing to build on the trust our customers have placed in
                us.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* =========================================================
          BUSINESS HIGHLIGHTS
      ========================================================= */}
      <section className="border-y border-[#E5D8C8] bg-[#F5EBDD]">
        <div className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8 lg:px-12 lg:py-16">
          <motion.div
            variants={staggerContainer}
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid gap-10 md:grid-cols-3 md:gap-0"
          >
            {highlights.map((item, index) => {
              const Icon = item.icon;

              return (
                <motion.div
                  key={item.title}
                  variants={fadeUp}
                  className={`flex gap-4 md:px-8 ${
                    index !== 0 ? "md:border-l md:border-[#E5D8C8]" : ""
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#C99524] text-[#C99524]">
                    <Icon className="h-4 w-4" />
                  </div>

                  <div>
                    <h3 className="font-heading text-xl text-[#21130D]">
                      {item.title}
                    </h3>

                    <p className="mt-2 font-sans text-xs leading-6 text-[#6B5A4E]">
                      {item.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* =========================================================
          OUR JOURNEY
      ========================================================= */}
      <section className="py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            {/* Left */}
            <motion.div
              variants={slideLeft}
              initial={shouldReduceMotion ? false : "hidden"}
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
            >
              <div className="mb-4 flex items-center gap-3">
                <span className="h-px w-10 bg-[#C99524]" />

                <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                  OUR JOURNEY
                </span>
              </div>

              <h2 className="font-heading text-4xl leading-[0.95] text-[#21130D] sm:text-5xl">
                From a local store
                <br />
                <span className="italic text-[#C99524]">
                  to an online experience.
                </span>
              </h2>

              <p className="mt-6 font-sans text-sm leading-7 text-[#6B5A4E]">
                Shringar began its journey in Kamareddy in 1989 as a
                family-owned business. Over the years, the store has remained
                connected to the local community and the customers who choose to
                shop with us.
              </p>

              <p className="mt-4 font-sans text-sm leading-7 text-[#6B5A4E]">
                Today marks another step in that journey. By bringing Shringar
                online, we are making it easier for customers to explore our
                collections and shop from wherever they are.
              </p>
            </motion.div>

            {/* Right */}
            <motion.div
              variants={slideRight}
              initial={shouldReduceMotion ? false : "hidden"}
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              className="relative"
            >
              <div className="border border-[#E5D8C8] bg-[#FCF8F2] p-8 sm:p-10">
                <div className="flex items-center justify-between border-b border-[#E5D8C8] pb-6">
                  <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                    OUR STORY
                  </span>

                  <span className="font-heading text-2xl italic text-[#9A8B7E]">
                    1989 — Today
                  </span>
                </div>

                <div className="mt-7 space-y-6">
                  <div className="flex gap-4">
                    <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C99524] text-[#21130D]">
                      <FiCheck className="h-3 w-3" />
                    </div>

                    <div>
                      <h3 className="font-heading text-xl text-[#21130D]">
                        Family-owned
                      </h3>

                      <p className="mt-1 font-sans text-xs leading-6 text-[#6B5A4E]">
                        A business built around family values and customer
                        relationships.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C99524] text-[#21130D]">
                      <FiCheck className="h-3 w-3" />
                    </div>

                    <div>
                      <h3 className="font-heading text-xl text-[#21130D]">
                        Proudly serving Kamareddy
                      </h3>

                      <p className="mt-1 font-sans text-xs leading-6 text-[#6B5A4E]">
                        Continuing to serve our local community from our roots
                        in Kamareddy.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C99524] text-[#21130D]">
                      <FiCheck className="h-3 w-3" />
                    </div>

                    <div>
                      <h3 className="font-heading text-xl text-[#21130D]">
                        Expanding online
                      </h3>

                      <p className="mt-1 font-sans text-xs leading-6 text-[#6B5A4E]">
                        Bringing our trusted service online across INDIA.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* =========================================================
          PHILOSOPHY
      ========================================================= */}
      <section className="bg-[#21130D]">
        <div className="mx-auto max-w-[1100px] px-5 py-16 text-center sm:px-8 lg:py-20">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 35 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{
              duration: 0.8,
              ease: "easeOut",
            }}
          >
            <span className="font-sans text-[9px] font-bold tracking-[0.35em] text-[#D9B76A]">
              OUR PHILOSOPHY
            </span>

            <h2 className="mx-auto mt-5 max-w-4xl font-heading text-4xl leading-[0.95] tracking-[-0.03em] text-[#FCF8F2] sm:text-5xl md:text-6xl">
              Bringing the Shringar
              <br />
              <span className="italic text-[#E7B83E]">
                experience closer to you.
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-2xl font-sans text-sm leading-7 text-[#C9B9AA]">
              Our online journey is about convenience, accessibility and
              continuing the relationship between Shringar and its customers,
              wherever they may be.
            </p>
          </motion.div>
        </div>
      </section>

      {/* =========================================================
          VALUES
      ========================================================= */}
      <section className="py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{
              duration: 0.7,
              ease: "easeOut",
            }}
            className="mx-auto mb-12 max-w-2xl text-center"
          >
            <div className="mb-4 flex items-center justify-center gap-3">
              <span className="h-px w-10 bg-[#C99524]" />

              <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                WHAT MATTERS TO US
              </span>

              <span className="h-px w-10 bg-[#C99524]" />
            </div>

            <h2 className="font-heading text-4xl leading-none text-[#21130D] sm:text-5xl">
              Built on values that
              <br />
              <span className="italic text-[#C99524]">
                never go out of style.
              </span>
            </h2>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid gap-px overflow-hidden rounded-feature border border-[#E5D8C8] bg-[#E5D8C8] md:grid-cols-3"
          >
            {values.map((value) => {
              const Icon = value.icon;

              return (
                <motion.div
                  key={value.number}
                  variants={fadeUp}
                  className="group bg-[#FCF8F2] p-7 transition-colors duration-300 hover:bg-[#F5EBDD] sm:p-9"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center border border-[#C99524]/40 text-[#C99524] transition-all duration-300 group-hover:bg-[#C99524] group-hover:text-[#21130D]">
                      <Icon className="h-4 w-4" />
                    </div>

                    <span className="font-heading text-3xl text-[#E5D8C8]">
                      {value.number}
                    </span>
                  </div>

                  <h3 className="mt-8 font-heading text-2xl text-[#21130D]">
                    {value.title}
                  </h3>

                  <p className="mt-3 font-sans text-xs leading-6 text-[#6B5A4E]">
                    {value.description}
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* =========================================================
          COLLECTIONS
      ========================================================= */}
      <section className="bg-[#21130D]">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:px-12 lg:py-20">
          {/* Left */}
          <motion.div
            variants={slideLeft}
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
          >
            <div className="mb-5 flex items-center gap-3">
              <span className="h-px w-10 bg-[#C99524]" />

              <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#D9B76A]">
                OUR COLLECTIONS
              </span>
            </div>

            <h2 className="font-heading text-4xl leading-[0.95] text-[#FCF8F2] sm:text-5xl">
              Something for
              <br />
              <span className="italic text-[#E7B83E]">every occasion.</span>
            </h2>

            <p className="mt-5 max-w-md font-sans text-sm leading-7 text-[#C9B9AA]">
              Explore the Shringar collection and discover products for
              celebrations, gifting, everyday moments and everything in between.
            </p>

            <Link
              href="/"
              className="group mt-7 inline-flex items-center gap-3 rounded-action border border-[#C99524] px-6 py-3 font-sans text-[9px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D]"
            >
              EXPLORE COLLECTIONS
              <FiArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </Link>
          </motion.div>

          {/* Categories */}
          <motion.div
            variants={slideRight}
            initial={shouldReduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-[#C99524]/20 bg-[#C99524]/20"
          >
            {categoryStatus === "loading" &&
              Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  className="animate-pulse bg-[#21130D] px-4 py-6 sm:px-6"
                >
                  <div className="h-6 w-2/3 rounded bg-[#2D1A12]" />
                </div>
              ))}
            {categoryStatus !== "loading" && categories.length === 0 && (
              <Link
                href="/shop"
                className="group col-span-2 bg-[#21130D] px-4 py-6 transition-colors duration-300 hover:bg-[#2D1A12] sm:px-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-heading text-lg text-[#F5EBDD] transition-colors group-hover:text-[#E7B83E]">
                    Browse the full collection
                  </span>
                  <FiArrowUpRight className="h-4 w-4 shrink-0 text-[#C99524]" />
                </div>
              </Link>
            )}
            {categories.map((category, index) => (
              <Link
                key={category.slug}
                href={`/category/${category.slug}`}
                className={`group bg-[#21130D] px-4 py-6 transition-colors duration-300 hover:bg-[#2D1A12] sm:px-6 ${
                  index === categories.length - 1 && categories.length % 2 === 1
                    ? "col-span-2"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-heading text-lg text-[#F5EBDD] transition-colors group-hover:text-[#E7B83E]">
                    {category.name}
                  </span>

                  <FiArrowUpRight className="h-4 w-4 shrink-0 text-[#C99524] opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100" />
                </div>
              </Link>
            ))}
          </motion.div>
        </div>
      </section>

      {/* =========================================================
          LOCATION
      ========================================================= */}
      <section className="py-16 sm:py-20">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{
            duration: 0.7,
            ease: "easeOut",
          }}
          className="mx-auto max-w-[900px] px-5 text-center sm:px-8"
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center border border-[#C99524] text-[#C99524]">
            <FiMapPin className="h-5 w-5" />
          </div>

          <p className="mt-5 font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
            OUR HOME
          </p>

          <h2 className="mt-3 font-heading text-4xl text-[#21130D] sm:text-5xl">
            Kamareddy, Telangana.
          </h2>

          <p className="mx-auto mt-4 max-w-lg font-sans text-sm leading-7 text-[#6B5A4E]">
            Proudly serving our local community and now bringing the Shringar
            experience online across INDIA.
          </p>

          <Link
            href="/contact"
            className="group mt-6 inline-flex items-center gap-3 rounded-lg bg-[#21130D] px-6 py-3 font-sans text-[9px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D]"
          >
            GET IN TOUCH
            <FiArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
        </motion.div>
      </section>

      {/* =========================================================
          FINAL CTA
      ========================================================= */}
      <section className="bg-[#F5EBDD]">
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{
            duration: 0.8,
            ease: "easeOut",
          }}
          className="mx-auto max-w-[1100px] px-5 py-16 text-center sm:px-8 lg:py-20"
        >
          <div className="mb-4 flex items-center justify-center gap-3">
            <span className="h-px w-10 bg-[#C99524]" />

            <span className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
              SHRINGAR GENERAL STORE
            </span>

            <span className="h-px w-10 bg-[#C99524]" />
          </div>

          <h2 className="font-heading text-4xl leading-none text-[#21130D] sm:text-5xl md:text-6xl">
            Tradition since
            <span className="italic text-[#C99524]"> 1989.</span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl font-sans text-sm leading-7 text-[#6B5A4E]">
            We are excited to bring our trusted service online and continue the
            Shringar journey with customers across INDIA.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/#categories"
              className="group inline-flex items-center gap-3 rounded-lg bg-[#21130D] px-6 py-3 font-sans text-[9px] font-bold tracking-[0.2em] text-[#F5EBDD] transition-all duration-300 hover:bg-[#C99524] hover:text-[#21130D]"
            >
              SHOP NOW
              <FiArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </Link>

            <Link
              href="/contact"
              className="group inline-flex items-center gap-3 rounded-lg border border-[#21130D] px-6 py-3 font-sans text-[9px] font-bold tracking-[0.2em] text-[#21130D] transition-all duration-300 hover:bg-[#21130D] hover:text-[#F5EBDD]"
            >
              CONTACT US
              <FiArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </Link>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
