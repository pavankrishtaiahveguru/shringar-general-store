"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FiArrowRight, FiChevronLeft, FiChevronRight } from "react-icons/fi";

const heroSlides = [
  {
    id: 1,
    image: "/images/hero-bg.png",
    eyebrow: "THE SHRINGAR COLLECTION",
    title: "Celebrate",
    titleAccent: "Every Moment",
    description:
      "From statement jewellery to everyday essentials, find something made for you.",
    primaryCta: "SHOP NOW",
    primaryHref: "/category/fancy-costumes",
    secondaryCta: "VIEW JEWELLERY",
    secondaryHref: "/category/imitation-jewellery",
  },
  {
    id: 2,
    image: "/images/hero-bg.png",
    eyebrow: "SHRINGAR GENERAL STORE · SINCE 1989",
    title: "Timeless",
    titleAccent: "Elegance",
    description:
      "Discover beautiful pieces crafted for celebrations, traditions and everyday moments.",
    primaryCta: "EXPLORE COLLECTION",
    primaryHref: "/category/imitation-jewellery",
    secondaryCta: "VIEW JEWELLERY",
    secondaryHref: "/category/imitation-jewellery",
  },
  {
    id: 3,
    image: "/images/hero-bg.png",
    eyebrow: "A FAMILY TRADITION · 1989",
    title: "Tradition",
    titleAccent: "Meets Beauty",
    description:
      "A trusted family store bringing timeless style and everyday essentials closer to you.",
    primaryCta: "DISCOVER SHRINGAR",
    primaryHref: "/about",
    secondaryCta: "VIEW JEWELLERY",
    secondaryHref: "/category/imitation-jewellery",
  },
];

export default function Hero() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6000);

    return () => clearInterval(interval);
  }, []);

  const currentBanner = heroSlides[activeSlide];

  const goToPrevious = () => {
    setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const goToNext = () => {
    setActiveSlide((prev) => (prev + 1) % heroSlides.length);
  };

  return (
    <section className="relative overflow-hidden bg-[#FCF8F2]">
      <div className="relative min-h-[calc(100dvh-82px)] w-full lg:min-h-[max(760px,calc(100dvh-118px))]">
        {/* Background Image */}
        <div className="absolute inset-0">
          <Image
            key={currentBanner.id}
            src={currentBanner.image}
            alt={currentBanner.title}
            fill
            priority={activeSlide === 0}
            sizes="100vw"
            className="object-cover object-[35%_center] transition-opacity duration-700 lg:object-center"
          />

          {/* Editorial overlay keeps the copy readable across image crops. */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#21130D]/90 via-[#21130D]/65 to-[#21130D]/25 lg:from-[#21130D]/85 lg:via-[#21130D]/45 lg:to-transparent" />

          {/* Bottom Fade */}
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#21130D]/35 to-transparent" />
        </div>

        {/* Content */}
        <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-82px)] max-w-[1600px] items-center px-5 py-12 pb-24 sm:px-8 sm:py-20 sm:pb-24 lg:min-h-[max(760px,calc(100dvh-118px))] lg:px-12 lg:py-24">
          <div className="max-w-[720px]">
            {/* Eyebrow */}
            <div className="mb-5 flex items-center gap-3 sm:mb-7 sm:gap-4">
              <span className="h-px w-12 bg-[#E7B83E]" />

              <span className="font-sans text-[9px] font-semibold tracking-[0.25em] text-[#F5EBDD] sm:text-[10px] sm:tracking-[0.35em]">
                {currentBanner.eyebrow}
              </span>
            </div>

            {/* Heading */}
            <h1 className="font-heading text-[clamp(2.75rem,12.5vw,4.5rem)] font-medium leading-[0.88] tracking-[-0.04em] text-[#FCF8F2] sm:text-7xl md:text-8xl lg:text-[110px]">
              {currentBanner.title}
              <br />
              <span className="italic text-[#E7B83E]">
                {currentBanner.titleAccent}
              </span>
            </h1>

            {/* Description */}
            <p className="mt-6 max-w-[500px] font-sans text-sm leading-6 text-[#F5EBDD]/80 sm:mt-8 sm:text-base sm:leading-7">
              {currentBanner.description}
            </p>

            {/* CTA */}
            <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-9 sm:gap-4">
              <Link
                href={currentBanner.primaryHref}
                className="group inline-flex h-13 items-center gap-3 bg-[#C99524] px-7 font-sans text-[10px] font-bold tracking-[0.18em] text-[#21130D] transition-all duration-300 hover:bg-[#E7B83E]"
              >
                {currentBanner.primaryCta}

                <FiArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>

              <Link
                href={currentBanner.secondaryHref}
                className="inline-flex h-13 items-center border border-[#F5EBDD]/40 px-7 font-sans text-[10px] font-bold tracking-[0.18em] text-[#F5EBDD] transition-all duration-300 hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D]"
              >
                {currentBanner.secondaryCta}
              </Link>
            </div>
          </div>
        </div>

        {/* Slider Controls */}
        <div className="absolute bottom-5 left-5 right-5 z-20 flex items-end justify-between sm:bottom-8 sm:left-8 sm:right-8 lg:left-12 lg:right-12">
          {/* Slide Indicators */}
          <div className="flex items-center gap-3">
            {heroSlides.map((banner, index) => (
              <button
                key={banner.id}
                type="button"
                onClick={() => setActiveSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
                className="group flex items-center gap-2"
              >
                <span
                  className={`h-px transition-all duration-500 ${
                    index === activeSlide
                      ? "w-12 bg-[#E7B83E]"
                      : "w-6 bg-[#F5EBDD]/40"
                  }`}
                />

                <span
                  className={`font-sans text-[9px] tracking-[0.15em] transition-colors ${
                    index === activeSlide
                      ? "text-[#E7B83E]"
                      : "text-[#F5EBDD]/50"
                  }`}
                >
                  0{index + 1}
                </span>
              </button>
            ))}
          </div>

          {/* Arrows */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToPrevious}
              aria-label="Previous banner"
              className="flex h-11 w-11 items-center justify-center border border-[#F5EBDD]/30 text-[#F5EBDD] transition-all duration-300 hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D]"
            >
              <FiChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next banner"
              className="flex h-11 w-11 items-center justify-center border border-[#F5EBDD]/30 text-[#F5EBDD] transition-all duration-300 hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D]"
            >
              <FiChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Trust Strip */}
      <div className="relative z-20 border-b border-[#E5D8C8] bg-[#F5EBDD]">
        <div className="mx-auto grid max-w-[1600px] grid-cols-2 divide-x divide-[#D9B76A]/30 lg:grid-cols-4">
          <div className="px-5 py-5 text-center sm:px-8">
            <p className="font-heading text-lg text-[#21130D]">Since 1989</p>
            <p className="mt-1 font-sans text-[9px] font-semibold tracking-[0.18em] text-[#8F7D70]">
              FAMILY TRUSTED
            </p>
          </div>

          <div className="px-5 py-5 text-center sm:px-8">
            <p className="font-heading text-lg text-[#21130D]">Quality First</p>
            <p className="mt-1 font-sans text-[9px] font-semibold tracking-[0.18em] text-[#8F7D70]">
              CAREFULLY SELECTED
            </p>
          </div>

          <div className="hidden px-5 py-5 text-center sm:px-8 lg:block">
            <p className="font-heading text-lg text-[#21130D]">Easy Shopping</p>
            <p className="mt-1 font-sans text-[9px] font-semibold tracking-[0.18em] text-[#8F7D70]">
              SIMPLE &amp; CONVENIENT
            </p>
          </div>

          <div className="hidden px-5 py-5 text-center sm:px-8 lg:block">
            <p className="font-heading text-lg text-[#21130D]">Made for You</p>
            <p className="mt-1 font-sans text-[9px] font-semibold tracking-[0.18em] text-[#8F7D70]">
              EVERY OCCASION
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
