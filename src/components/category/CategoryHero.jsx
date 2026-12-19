"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { FiChevronLeft, FiChevronRight, FiArrowRight } from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { useEffect, useState } from "react";

const slideVariants = {
  enter: (direction) => ({
    opacity: 0,
    x: direction > 0 ? 28 : -28,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (direction) => ({
    opacity: 0,
    x: direction > 0 ? -28 : 28,
  }),
};

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

export default function CategoryHero({ category, banners = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const shouldReduceMotion = useReducedMotionPreference();

  useEffect(() => {
    if (banners.length < 2 || isPaused || shouldReduceMotion) return undefined;

    const interval = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((index) => (index + 1) % banners.length);
    }, 5500);

    return () => window.clearInterval(interval);
  }, [banners.length, isPaused, shouldReduceMotion]);

  const navigateTo = (index) => {
    if (banners.length < 2) return;

    const nextIndex = (index + banners.length) % banners.length;
    if (nextIndex === activeIndex) return;

    setDirection(nextIndex > activeIndex ? 1 : -1);
    setActiveIndex(nextIndex);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      navigateTo(activeIndex + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      navigateTo(activeIndex - 1);
    }
  };

  const scrollToProducts = () =>
    document.getElementById("category-products")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });

  if (banners.length === 0) {
    return (
      <section className="relative overflow-hidden bg-[#21130D] text-[#FCF8F2]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_35%,rgba(201,149,36,0.18),transparent_55%)]" />
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.6 }}
          className="relative mx-auto flex min-h-[360px] max-w-[1600px] flex-col justify-center px-5 py-16 sm:min-h-[420px] sm:px-8 lg:px-12"
        >
          <p className="mb-5 font-sans text-[9px] font-bold tracking-[0.3em] text-[#D9B76A] sm:text-[10px]">
            {category.eyebrow || "THE SHRINGAR COLLECTION"}
          </p>
          <h1 className="max-w-3xl [overflow-wrap:anywhere] font-product font-medium text-[clamp(2.75rem,9vw,6rem)] leading-[0.92] tracking-[-0.04em]">
            {category.name}
          </h1>
          <p className="mt-6 max-w-xl font-sans text-sm leading-7 text-[#F5EBDD]/75 sm:text-base">
            {category.description}
          </p>
          <button
            type="button"
            onClick={scrollToProducts}
            className="group mt-7 inline-flex h-12 items-center gap-3 rounded-lg bg-[#C99524] px-6 font-sans text-[10px] font-bold tracking-[0.18em] text-[#21130D] transition-colors hover:bg-[#E7B83E] sm:mt-9 sm:px-7"
          >
            SHOP NOW
            <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
        </motion.div>
      </section>
    );
  }

  const banner = banners[activeIndex] || banners[0];

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label={`${category.name} collection banners`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsPaused(false);
        }
      }}
      className="relative isolate overflow-hidden bg-[#21130D] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C99524]"
    >
      <div className="relative min-h-[min(78dvh,680px)] lg:min-h-[min(78dvh,760px)]">
        <AnimatePresence initial={false} mode="wait" custom={direction}>
          <motion.div
            key={`image-${banner.id}`}
            custom={direction}
            variants={slideVariants}
            initial={shouldReduceMotion ? false : "enter"}
            animate="center"
            exit="exit"
            transition={{ duration: shouldReduceMotion ? 0 : 0.45 }}
            className="absolute inset-0"
          >
            <picture className="absolute inset-0 block">
              {banner.mobileImage && (
                <source
                  media="(max-width: 767px)"
                  srcSet={banner.mobileImage}
                />
              )}
              <Image
                src={banner.image}
                alt=""
                fill
                priority={activeIndex === 0}
                unoptimized={isRemoteImage(banner.image)}
                sizes="100vw"
                className="object-cover object-[58%_center] sm:object-center"
              />
            </picture>
            <div className="absolute inset-0 bg-gradient-to-r from-[#21130D]/70 via-[#21130D]/35 to-[#21130D]/10" />
            <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#21130D]/35 to-transparent" />
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 mx-auto flex min-h-[min(78dvh,680px)] max-w-[1600px] items-center px-5 pb-28 pt-12 sm:px-8 lg:min-h-[min(78dvh,760px)] lg:px-12">
          <AnimatePresence initial={false} mode="wait" custom={direction}>
            <motion.div
              key={`copy-${banner.id}`}
              custom={direction}
              variants={slideVariants}
              initial={shouldReduceMotion ? false : "enter"}
              animate="center"
              exit="exit"
              transition={{ duration: shouldReduceMotion ? 0 : 0.35 }}
              className="max-w-[720px]"
            >
              <div className="mb-5 flex items-center gap-3 sm:mb-7 sm:gap-4">
                <span className="h-px w-10 bg-[#E7B83E] sm:w-12" />
                <span className="font-sans text-[9px] font-semibold tracking-[0.25em] text-[#F5EBDD] sm:text-[10px] sm:tracking-[0.35em]">
                  {banner.eyebrow}
                </span>
              </div>

              <h1 className="font-product text-[clamp(2.75rem,12vw,5rem)] font-medium leading-[0.9] tracking-[-0.04em] text-[#FCF8F2] lg:text-[88px]">
                {banner.title}
                <br />
                <span className="italic text-[#E7B83E]">
                  {banner.highlight}
                </span>
              </h1>

              <p className="mt-6 max-w-[500px] font-sans text-sm leading-6 text-[#F5EBDD]/85 sm:mt-8 sm:text-base sm:leading-7">
                {banner.description}
              </p>

              <button
                type="button"
                onClick={scrollToProducts}
                className="group mt-7 inline-flex h-12 items-center gap-3 rounded-lg bg-[#C99524] px-6 font-sans text-[10px] font-bold tracking-[0.18em] text-[#21130D] transition-colors hover:bg-[#E7B83E] sm:mt-9 sm:px-7"
              >
                SHOP NOW
                <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            </motion.div>
          </AnimatePresence>
        </div>

        {banners.length > 1 && (
          <div className="absolute bottom-5 left-5 right-5 z-20 flex items-end justify-between sm:bottom-8 sm:left-8 sm:right-8 lg:left-12 lg:right-12">
            <div className="flex items-center gap-2 sm:gap-3">
              {banners.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(index)}
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                  className="group flex min-h-8 items-center gap-2"
                >
                  <span
                    className={`h-px transition-all duration-300 ${
                      index === activeIndex
                        ? "w-8 bg-[#E7B83E] sm:w-12"
                        : "w-5 bg-[#F5EBDD]/50 sm:w-6"
                    }`}
                  />
                  <span
                    className={`font-sans text-[9px] tracking-[0.15em] ${
                      index === activeIndex
                        ? "text-[#E7B83E]"
                        : "text-[#F5EBDD]/65"
                    }`}
                  >
                    0{index + 1}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigateTo(activeIndex - 1)}
                aria-label="Previous banner"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F5EBDD]/40 text-[#F5EBDD] transition-colors hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D] sm:h-11 sm:w-11"
              >
                <FiChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo(activeIndex + 1)}
                aria-label="Next banner"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F5EBDD]/40 text-[#F5EBDD] transition-colors hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D] sm:h-11 sm:w-11"
              >
                <FiChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
