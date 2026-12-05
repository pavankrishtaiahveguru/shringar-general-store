"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { FiArrowRight, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { apiRequest } from "@/lib/apiClient";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

const AUTOPLAY_DURATION = 5600;
const easeOut = [0.22, 1, 0.36, 1];

function revealVariants(distance, shouldReduceMotion) {
  return {
    hidden: {
      opacity: shouldReduceMotion ? 1 : 0,
      y: shouldReduceMotion ? 0 : distance,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: shouldReduceMotion ? 0 : 0.75,
        ease: easeOut,
      },
    },
  };
}

export default function Hero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [heroBanners, setHeroBanners] = useState([]);
  const shouldReduceMotion = useReducedMotionPreference();
  useEffect(() => {
    let active = true;
    apiRequest("banners/home", { cache: "no-store" })
      .then((response) => {
        if (!active) return;
        setHeroBanners(
          (response.data?.banners || []).map((banner) => ({
            id: banner.id,
            image: banner.desktop_image,
            mobileImage: banner.mobile_image || banner.desktop_image,
            alt: banner.alt_text || banner.title || "Shringar General Store",
            eyebrow: banner.eyebrow || "THE SHRINGAR COLLECTION",
            title: banner.title || "Shringar",
            highlightedTitle: banner.highlight || "",
            description: banner.description || "",
          })),
        );
      })
      .catch(() => {
        if (active) setHeroBanners([]);
      });
    return () => { active = false; };
  }, []);

  const currentBanner = heroBanners[activeIndex];
  useEffect(() => {
    if (shouldReduceMotion || heroBanners.length < 2) return undefined;
    const interval = setInterval(() => {
      setActiveIndex((index) => (index + 1) % heroBanners.length);
    }, AUTOPLAY_DURATION);
    return () => clearInterval(interval);
  }, [heroBanners.length, shouldReduceMotion]);

  if (!currentBanner) {
    return (
      <section id="home-hero" aria-labelledby="home-hero-title" className="min-h-[500px] bg-[#21130D]" />
    );
  }

  const currentNumber = String(activeIndex + 1).padStart(2, "0");
  const totalNumber = String(heroBanners.length).padStart(2, "0");
  const mobileImageSrc =
    currentBanner.mobileImage && currentBanner.mobileImage !== currentBanner.image
      ? currentBanner.mobileImage
      : null;

  const goToPrevious = () => {
    setActiveIndex((index) => (index - 1 + heroBanners.length) % heroBanners.length);
  };

  const goToNext = () => {
    setActiveIndex((index) => (index + 1) % heroBanners.length);
  };

  return (
    <section id="home-hero" aria-labelledby="home-hero-title" className="bg-[#FCF8F2]">
      <div className="home-hero-viewport relative min-h-[500px] max-h-[760px] w-full overflow-hidden sm:min-h-[520px] lg:min-h-[500px] lg:max-h-[820px]">
        <div className="absolute inset-0">
          <AnimatePresence mode="sync">
            <motion.div
              key={currentBanner.id}
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 1.045 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 1.02 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 1.1,
                ease: easeOut,
              }}
              className="absolute inset-0"
            >
              <picture className="absolute inset-0 block">
                {mobileImageSrc && (
                  <source srcSet={mobileImageSrc} media="(max-width: 639px)" />
                )}
                <Image
                  src={currentBanner.image}
                  alt={currentBanner.alt}
                  fill
                  unoptimized
                  priority={activeIndex === 0}
                  loading={activeIndex === 0 ? undefined : "eager"}
                  sizes="100vw"
                  className="object-cover object-[68%_center] sm:object-[65%_center] lg:object-center"
                />
              </picture>
            </motion.div>
          </AnimatePresence>

          <motion.div
            aria-hidden="true"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.8 }}
            className="absolute inset-0 bg-gradient-to-r from-[#21130D]/65 via-[#21130D]/40 to-[#21130D]/10 sm:from-[#21130D]/55 sm:via-[#21130D]/32 sm:to-transparent"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#21130D]/45 to-transparent"
          />
        </div>

        <div className="relative z-10 mx-auto flex h-full max-w-[1600px] items-center px-5 pb-24 pt-10 sm:px-8 sm:pb-24 lg:px-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentBanner.id}
              initial={shouldReduceMotion ? false : "hidden"}
              animate="visible"
              exit={{
                opacity: shouldReduceMotion ? 1 : 0,
                y: shouldReduceMotion ? 0 : -10,
                transition: { duration: shouldReduceMotion ? 0 : 0.3 },
              }}
              variants={{
                hidden: {},
                visible: {
                  transition: {
                    delayChildren: shouldReduceMotion ? 0 : 0.18,
                    staggerChildren: shouldReduceMotion ? 0 : 0.14,
                  },
                },
              }}
              className="mx-auto w-full max-w-[720px] text-center lg:mx-0 lg:text-left"
            >
              <motion.p
                variants={revealVariants(20, shouldReduceMotion)}
                className="mb-5 flex items-center justify-center gap-3 font-sans text-[9px] font-semibold tracking-[0.23em] text-[#F5EBDD] sm:mb-7 sm:gap-4 sm:text-[10px] sm:tracking-[0.32em] lg:justify-start"
              >
                <span className="h-px w-9 bg-[#E7B83E] sm:w-12" />
                {currentBanner.eyebrow}
              </motion.p>

              <motion.h1
                id="home-hero-title"
                variants={revealVariants(35, shouldReduceMotion)}
                className="font-heading text-[clamp(2.8rem,12.5vw,4.5rem)] font-medium leading-[0.9] tracking-[-0.04em] text-[#FCF8F2] sm:text-7xl md:text-8xl lg:text-[100px]"
              >
                {currentBanner.title}
                <br />
                <motion.span
                  initial={
                    shouldReduceMotion ? false : { opacity: 0, y: 14 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.75,
                    delay: shouldReduceMotion ? 0 : 0.2,
                    ease: easeOut,
                  }}
                  className="inline-block italic text-[#E7B83E]"
                >
                  {currentBanner.highlightedTitle}
                </motion.span>
              </motion.h1>

              <motion.p
                variants={revealVariants(25, shouldReduceMotion)}
                className="mx-auto mt-5 max-w-[480px] font-sans text-sm leading-6 text-[#F5EBDD]/90 sm:mt-7 sm:text-base sm:leading-7 lg:mx-0"
              >
                {currentBanner.description}
              </motion.p>

              <motion.div
                variants={{
                  hidden: {},
                  visible: {
                    transition: {
                      staggerChildren: shouldReduceMotion ? 0 : 0.1,
                    },
                  },
                }}
                className="mt-6 flex w-full flex-col items-center gap-3 sm:mt-8 sm:w-auto sm:flex-row sm:justify-center sm:gap-4 lg:justify-start"
              >
                <motion.button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("categories")
                      ?.scrollIntoView({
                        behavior: shouldReduceMotion ? "auto" : "smooth",
                      })
                  }
                  variants={revealVariants(12, shouldReduceMotion)}
                  whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                  className="group inline-flex min-h-11 items-center justify-center gap-3 rounded-action border border-[#C99524] bg-[#C99524] px-5 font-sans text-[9px] font-bold tracking-[0.16em] text-[#21130D] transition-colors duration-300 hover:border-[#E7B83E] hover:bg-[#E7B83E] sm:px-7 sm:text-[10px]"
                >
                  EXPLORE
                  <FiArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </motion.button>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="absolute inset-x-5 bottom-5 z-20 flex items-center justify-between sm:inset-x-8 sm:bottom-7 lg:inset-x-12">
          <div className="flex items-center gap-2.5 font-sans text-[9px] font-semibold tracking-[0.14em] text-[#F5EBDD] sm:gap-3 sm:text-[10px]">
            <span className="text-[#E7B83E]">{currentNumber}</span>
            <div className="flex items-center gap-1" role="group" aria-label="Select banner">
              {heroBanners.map((banner, index) => (
                <button
                  key={banner.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Go to slide ${index + 1}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                  className="relative h-1 w-2.5 overflow-hidden rounded-full bg-[#F5EBDD]/35 transition-colors hover:bg-[#F5EBDD]/60 sm:w-5 lg:w-7"
                >
                  {index === activeIndex && (
                    <motion.span
                      initial={
                        shouldReduceMotion ? false : { scaleX: 0 }
                      }
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : AUTOPLAY_DURATION / 1000,
                        ease: "linear",
                      }}
                      className="absolute inset-0 origin-left bg-[#E7B83E]"
                    />
                  )}
                </button>
              ))}
            </div>
            <span>{totalNumber}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goToPrevious}
              aria-label="Previous banner"
              className="flex h-9 w-9 items-center justify-center border border-[#F5EBDD]/35 text-[#F5EBDD] transition-colors duration-300 hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7B83E] sm:h-10 sm:w-10"
            >
              <FiChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              onClick={goToNext}
              aria-label="Next banner"
              className="flex h-9 w-9 items-center justify-center border border-[#F5EBDD]/35 text-[#F5EBDD] transition-colors duration-300 hover:border-[#C99524] hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7B83E] sm:h-10 sm:w-10"
            >
              <FiChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="relative z-20 w-full overflow-hidden border-b border-[#E5D8C8] bg-[#F5EBDD]">
        <div className="mx-auto grid w-full min-w-0 max-w-[1600px] grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0 border-r border-b border-[#D9B76A]/30 px-2 py-4 text-center sm:px-5 sm:py-5 lg:border-b-0 lg:px-8">
            <p className="font-heading text-base text-[#21130D] sm:text-lg">Since 1989</p>
            <p className="mt-1 font-sans text-[8px] font-semibold leading-4 tracking-[0.12em] text-[#8F7D70] sm:text-[9px] sm:tracking-[0.18em]">FAMILY TRUSTED</p>
          </div>

          <div className="min-w-0 border-b border-[#D9B76A]/30 px-2 py-4 text-center sm:px-5 sm:py-5 lg:border-r lg:border-b-0 lg:px-8">
            <p className="font-heading text-base text-[#21130D] sm:text-lg">Quality First</p>
            <p className="mt-1 font-sans text-[8px] font-semibold leading-4 tracking-[0.12em] text-[#8F7D70] sm:text-[9px] sm:tracking-[0.18em]">CAREFULLY SELECTED</p>
          </div>

          <div className="min-w-0 border-r border-[#D9B76A]/30 px-2 py-4 text-center sm:px-5 sm:py-5 lg:px-8">
            <p className="font-heading text-base text-[#21130D] sm:text-lg">Easy Shopping</p>
            <p className="mt-1 font-sans text-[8px] font-semibold leading-4 tracking-[0.12em] text-[#8F7D70] sm:text-[9px] sm:tracking-[0.18em]">SIMPLE &amp; CONVENIENT</p>
          </div>

          <div className="min-w-0 px-2 py-4 text-center sm:px-5 sm:py-5 lg:px-8">
            <p className="font-heading text-base text-[#21130D] sm:text-lg">Made for You</p>
            <p className="mt-1 font-sans text-[8px] font-semibold leading-4 tracking-[0.12em] text-[#8F7D70] sm:text-[9px] sm:tracking-[0.18em]">EVERY OCCASION</p>
          </div>
        </div>
      </div>
    </section>
  );
}
