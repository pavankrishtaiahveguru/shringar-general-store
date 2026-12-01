"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiStar,
} from "react-icons/fi";
import { useState } from "react";

const dummyReviews = [
  {
    id: 1,
    name: "Priya Reddy",
    location: "Kamareddy",
    rating: 5,
    title: "Beautiful collection",
    review:
      "Really loved the collection and the quality is excellent. The designs are beautiful and the overall shopping experience was very good.",
    date: "2 weeks ago",
    verified: true,
  },
  {
    id: 2,
    name: "Anusha",
    location: "Hyderabad",
    rating: 5,
    title: "Very happy with my purchase",
    review:
      "The product looked exactly like the pictures. Quality, packaging and finishing were all very good. Definitely recommended.",
    date: "1 month ago",
    verified: true,
  },
  {
    id: 3,
    name: "Lakshmi",
    location: "Kamareddy",
    rating: 4,
    title: "Good quality and designs",
    review:
      "There are many beautiful designs to choose from. The quality was good and the price was reasonable.",
    date: "1 month ago",
    verified: true,
  },
  {
    id: 4,
    name: "Sravani",
    location: "Hyderabad",
    rating: 5,
    title: "Loved the jewellery",
    review:
      "The jewellery looks premium and elegant. I received many compliments after wearing it. Will shop again.",
    date: "2 months ago",
    verified: true,
  },
  {
    id: 5,
    name: "Divya",
    location: "Telangana",
    rating: 5,
    title: "Excellent experience",
    review:
      "Very nice collection and smooth shopping experience. The products are beautiful and worth the price.",
    date: "2 months ago",
    verified: true,
  },
  {
    id: 6,
    name: "Meena",
    location: "Kamareddy",
    rating: 4,
    title: "Beautiful products",
    review:
      "I really liked the designs and variety. Everything was neatly packed and delivered safely.",
    date: "3 months ago",
    verified: true,
  },
];

function Stars({ rating }) {
  return (
    <div
      className="flex items-center gap-1"
      role="img"
      aria-label={`Rated ${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <FiStar
          key={star}
          aria-hidden="true"
          className={`h-3.5 w-3.5 ${
            star <= rating
              ? "fill-[#C99524] text-[#C99524]"
              : "text-[#C9C1B8]"
          }`}
        />
      ))}
    </div>
  );
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function Reviews() {
  const shouldReduceMotion = useReducedMotion();
  const [currentIndex, setCurrentIndex] = useState(0);

  const reviewsPerView = 3;
  const maxIndex = Math.max(
    0,
    Math.ceil(dummyReviews.length / reviewsPerView) - 1,
  );

  const visibleReviews = dummyReviews.slice(
    currentIndex * reviewsPerView,
    currentIndex * reviewsPerView + reviewsPerView,
  );

  const previousReviews = () => {
    setCurrentIndex((prev) => Math.max(prev - 1, 0));
  };

  const nextReviews = () => {
    setCurrentIndex((prev) => Math.min(prev + 1, maxIndex));
  };

  return (
    <section
      id="reviews"
      className="w-full overflow-hidden bg-[#FCF8F2] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px]">
        {/* Header */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-3">
              <span className="h-px w-8 bg-[#C99524]" />

              <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
                CUSTOMER LOVE
              </p>

              <span className="h-px w-8 bg-[#C99524]" />
            </div>

            <h2 className="font-heading text-4xl leading-[0.95] tracking-[-0.03em] text-[#21130D] sm:text-5xl lg:text-6xl">
              What Our
              <br />
              <span className="italic text-[#C99524]">Customers Say</span>
            </h2>

            <p className="mt-4 max-w-xl font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm">
              Real experiences from customers who shop with Shringar General
              Store.
            </p>
          </div>

          {/* Rating Summary */}
          <div className="flex items-center gap-4 sm:border-l sm:border-[#E5D8C8] sm:pl-6">
            <div className="text-left sm:text-right">
              <p className="font-heading text-3xl leading-none text-[#21130D]">
                4.8
              </p>

              <div className="mt-2 flex sm:justify-end">
                <Stars rating={5} />
              </div>

              <p className="mt-1 font-sans text-[9px] tracking-wide text-[#9A8B7E]">
                CUSTOMER RATING
              </p>
            </div>
          </div>
        </motion.div>

        {/* Reviews */}
        <div className="mt-8 sm:mt-12">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            role="region"
            aria-label="Customer reviews carousel"
            tabIndex={0}
            className="-mx-5 overflow-x-auto overscroll-x-contain px-5 pb-4 snap-x snap-mandatory scrollbar-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] sm:-mx-8 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0 lg:pb-0"
          >
            <motion.div className="flex w-max flex-nowrap gap-4 lg:grid lg:w-full lg:grid-cols-3 lg:gap-5">
              {visibleReviews.map((review, index) => (
                <motion.article
                  key={review.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                  animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.5,
                    delay: shouldReduceMotion ? 0 : index * 0.08,
                    ease: "easeOut",
                  }}
                  className="group relative flex w-[86vw] shrink-0 snap-start flex-col rounded-[20px] border border-[#E5D8C8] bg-white p-6 shadow-[0_10px_35px_rgba(33,19,13,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-[#C99524]/45 hover:shadow-[0_16px_40px_rgba(33,19,13,0.09)] sm:w-[calc((100vw-5rem)/2)] sm:p-7 lg:w-auto lg:p-8"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-6 top-4 font-heading text-[88px] leading-none text-[#C99524]/20"
                  >
                    “
                  </span>

                  <div className="relative z-10">
                    <Stars rating={review.rating} />

                    <h3 className="mt-5 font-heading text-xl font-medium leading-tight text-[#21130D] sm:text-2xl">
                      {review.title}
                    </h3>

                    <p className="mt-3 font-sans text-sm leading-7 text-[#6B5A4E]">
                      “{review.review}”
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-end justify-between gap-x-3 gap-y-3 border-t border-[#E5D8C8] pt-4">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C99524]/20 bg-[#F5EBDD] font-heading text-sm text-[#8A6A25] transition-transform duration-300 group-hover:scale-105">
                        {getInitials(review.name)}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-sans text-xs font-semibold text-[#21130D]">
                          {review.name}
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-sans text-[10px] leading-4 text-[#9A8B7E]">
                          <span>{review.location}</span>

                          {review.verified && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-[#8A6A25]">
                                <FiCheckCircle
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                Verified Customer
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="ml-auto shrink-0 font-sans text-[10px] text-[#9A8B7E]">
                      {review.date}
                    </p>
                  </div>
                </motion.article>
              ))}
            </motion.div>
          </motion.div>
        </div>

        {/* Controls */}
        <div className="mt-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {Array.from({ length: maxIndex + 1 }).map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setCurrentIndex(index)}
                aria-label={`Show review group ${index + 1}`}
                aria-pressed={currentIndex === index}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  currentIndex === index
                    ? "w-8 bg-[#C99524]"
                    : "w-2 bg-[#D8CBBE]"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={previousReviews}
              disabled={currentIndex === 0}
              aria-label="Previous reviews"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5D8C8] bg-white text-[#21130D] transition hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiArrowLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={nextReviews}
              disabled={currentIndex === maxIndex}
              aria-label="Next reviews"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5D8C8] bg-white text-[#21130D] transition hover:border-[#C99524] hover:bg-[#F5EBDD] hover:text-[#C99524] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
