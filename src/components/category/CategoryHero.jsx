"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiArrowRight,
  FiChevronLeft,
  FiChevronRight,
  FiPause,
  FiPlay,
} from "react-icons/fi";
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

const AUTO_SLIDE_MS = 5000;

// Phone and tablet gutters around the banner card; desktop has none.
const OUTER = "bg-[#FCF8F2] px-4 pb-3 pt-4 min-[600px]:px-6 xl:bg-[#21130D] xl:p-0";
const CARD_HEIGHT =
  "min-h-[calc((100vw-2rem)*0.6667)] min-[600px]:min-h-[min(calc((100vw-3rem)*0.6667),75dvh)]";

function BannerCopy({ banner, heading: Heading, onShop }) {
  return (
    <>
      <div className="mb-3 flex items-center justify-center gap-3 min-[600px]:mb-4 xl:mb-7 xl:justify-start xl:gap-4">
        <span className="h-px w-6 bg-[#E7B83E] min-[600px]:w-10 xl:w-12" />
        <span className="font-sans text-[9px] font-semibold tracking-[0.25em] text-[#F5EBDD] xl:text-[10px] xl:tracking-[0.35em]">
          {banner.eyebrow}
        </span>
        <span className="h-px w-6 bg-[#E7B83E] min-[600px]:w-10 xl:hidden" />
      </div>

      <Heading className="[overflow-wrap:anywhere] font-product text-[clamp(2rem,9vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.02em] text-[#FCF8F2] xl:text-[88px] xl:leading-[0.9] xl:tracking-[-0.04em]">
        {banner.title}
        <br />
        <span className="italic text-[#E7B83E]">{banner.highlight}</span>
      </Heading>

      <p className="mx-auto mt-3 max-w-[500px] font-sans text-xs leading-5 text-[#F5EBDD]/85 min-[600px]:mt-4 min-[600px]:text-sm min-[600px]:leading-6 xl:mx-0 xl:mt-8 xl:text-base xl:leading-7">
        {banner.description}
      </p>

      <button
        type="button"
        onClick={onShop}
        className="group mt-5 inline-flex h-11 items-center gap-3 rounded-lg bg-[#C99524] px-6 font-sans text-[10px] font-bold tracking-[0.18em] text-[#21130D] transition-colors hover:bg-[#E7B83E] xl:mt-9 xl:h-12 xl:px-7"
      >
        SHOP NOW
        <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </button>
    </>
  );
}

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

export default function CategoryHero({ category, banners = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isStopped, setIsStopped] = useState(false);
  const shouldReduceMotion = useReducedMotionPreference();

  useEffect(() => {
    if (banners.length < 2 || isPaused || isStopped || shouldReduceMotion) {
      return undefined;
    }

    const interval = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((index) => (index + 1) % banners.length);
    }, AUTO_SLIDE_MS);

    return () => window.clearInterval(interval);
  }, [banners.length, isPaused, isStopped, shouldReduceMotion]);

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
      <section className={`${OUTER} text-[#FCF8F2] xl:relative xl:overflow-hidden`}>
        <div className="relative overflow-hidden rounded-md bg-[#21130D] xl:static xl:overflow-visible xl:rounded-none">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_35%,rgba(201,149,36,0.18),transparent_55%)]" />
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.6 }}
            className={`relative mx-auto flex max-w-[1600px] flex-col items-center justify-center px-4 py-8 text-center min-[600px]:px-10 xl:min-h-[420px] xl:items-stretch xl:px-12 xl:py-16 xl:text-left ${CARD_HEIGHT}`}
          >
            <p className="mb-3 font-sans text-[9px] font-bold tracking-[0.3em] text-[#D9B76A] xl:mb-5 xl:text-[10px]">
              {category.eyebrow || "THE SHRINGAR COLLECTION"}
            </p>
            <h1 className="max-w-3xl [overflow-wrap:anywhere] font-product text-[clamp(2rem,9vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.02em] xl:text-[clamp(2.75rem,9vw,6rem)] xl:leading-[0.92] xl:tracking-[-0.04em]">
              {category.name}
            </h1>
            <p className="mt-3 max-w-xl font-sans text-xs leading-5 text-[#F5EBDD]/75 min-[600px]:text-sm min-[600px]:leading-6 xl:mt-6 xl:text-base xl:leading-7">
              {category.description}
            </p>
            <button
              type="button"
              onClick={scrollToProducts}
              className="group mt-5 inline-flex h-11 items-center gap-3 rounded-lg bg-[#C99524] px-6 font-sans text-[10px] font-bold tracking-[0.18em] text-[#21130D] transition-colors hover:bg-[#E7B83E] xl:mt-9 xl:h-12 xl:px-7"
            >
              SHOP NOW
              <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </motion.div>
        </div>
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
      // A tap also raises mouse and focus events, which would stop the slides
      // for good on a phone, so only a real mouse or keyboard focus pauses.
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setIsPaused(true);
      }}
      onPointerLeave={() => setIsPaused(false)}
      onFocusCapture={(event) => {
        if (event.target.matches(":focus-visible")) setIsPaused(true);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsPaused(false);
        }
      }}
      className={`${OUTER} relative outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C99524] xl:isolate xl:overflow-hidden`}
    >
      <div
        className={`relative isolate grid overflow-hidden rounded-md bg-[#21130D] xl:block xl:min-h-[min(78dvh,760px)] xl:rounded-none ${CARD_HEIGHT}`}
      >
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
            <div className="absolute inset-0 bg-[#1C1410]/65 xl:bg-transparent xl:bg-gradient-to-r xl:from-[#21130D]/70 xl:via-[#21130D]/35 xl:to-[#21130D]/10" />
            <div className="absolute inset-x-0 bottom-0 hidden h-36 bg-gradient-to-t from-[#21130D]/35 to-transparent xl:block" />
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 mx-auto grid w-full max-w-[1600px] content-center px-4 py-8 text-center min-[600px]:px-10 xl:flex xl:min-h-[min(78dvh,760px)] xl:items-center xl:px-12 xl:pb-28 xl:pt-12 xl:text-left">
          {/* Every slide's text reserves room, so the page below never jumps
              when a longer or shorter one slides in. */}
          {banners.map((item) => (
            <div
              key={item.id}
              aria-hidden="true"
              className="invisible [grid-area:1/1] xl:hidden"
            >
              <BannerCopy banner={item} heading="p" />
            </div>
          ))}
          <AnimatePresence initial={false} mode="wait" custom={direction}>
            <motion.div
              key={`copy-${banner.id}`}
              custom={direction}
              variants={slideVariants}
              initial={shouldReduceMotion ? false : "enter"}
              animate="center"
              exit="exit"
              transition={{ duration: shouldReduceMotion ? 0 : 0.35 }}
              className="max-w-[720px] self-center justify-self-center [grid-area:1/1]"
            >
              <BannerCopy banner={banner} heading="h1" onShop={scrollToProducts} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

        {banners.length > 1 && (
          <div className="mt-2 flex items-center justify-between xl:hidden">
            <button
              type="button"
              onClick={() => navigateTo(activeIndex - 1)}
              aria-label="Previous banner"
              className="flex h-10 w-10 items-center justify-center text-[#6B5A4E]"
            >
              <FiChevronLeft className="h-5 w-5" />
            </button>
            <div className="flex items-center">
              {banners.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(index)}
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                  className="flex h-10 min-w-6 items-center justify-center px-1.5"
                >
                  <span
                    className={`h-2 rounded-full transition-all duration-300 ${
                      index === activeIndex
                        ? "w-5 bg-[#C99524]"
                        : "w-2 bg-[#C9BDB2]"
                    }`}
                  />
                </button>
              ))}
              {!shouldReduceMotion && (
                <button
                  type="button"
                  onClick={() => setIsStopped((stopped) => !stopped)}
                  aria-label={isStopped ? "Start auto-slide" : "Stop auto-slide"}
                  className="ml-2 flex h-10 w-10 items-center justify-center text-[#21130D]"
                >
                  {isStopped ? (
                    <FiPlay className="h-4 w-4" />
                  ) : (
                    <FiPause className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigateTo(activeIndex + 1)}
              aria-label="Next banner"
              className="flex h-10 w-10 items-center justify-center text-[#6B5A4E]"
            >
              <FiChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}

        {banners.length > 1 && (
          <div className="absolute bottom-8 left-12 right-12 z-20 hidden items-end justify-between xl:flex">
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
    </section>
  );
}
