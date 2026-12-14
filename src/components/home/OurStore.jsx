"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { FiExternalLink, FiMapPin, FiNavigation } from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

const GOOGLE_MAPS_SEARCH_URL =
  "https://www.google.com/maps/search/?api=1&query=Shringar+General+store+%26Ladies+emporium+Kamareddy+Telangana";

const GOOGLE_MAPS_DIRECTIONS_URL =
  "https://www.google.com/maps/dir/?api=1&destination=Shringar+General+store+%26Ladies+emporium+Kamareddy+Telangana";

export default function OurStore({ store }) {
  const shouldReduceMotion = useReducedMotionPreference();

  const animationProps = shouldReduceMotion
    ? { initial: false }
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.65, ease: "easeOut" },
      };

  return (
    <section className="bg-[#FCF8F2] px-5 py-12 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
      <div className="mx-auto max-w-[1200px]">
        {/* Section Header */}
        <motion.div {...animationProps} className="mb-6 text-center sm:mb-10">
          <div className="mb-3 flex items-center justify-center gap-3">
            <span className="h-px w-9 bg-[#C99524]" />

            <p className="font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
              VISIT US
            </p>

            <span className="h-px w-9 bg-[#C99524]" />
          </div>

          <h2 className="font-heading text-4xl leading-none tracking-[-0.03em] text-[#21130D] sm:text-5xl">
            Our Store
          </h2>

          <p className="mx-auto mt-4 max-w-xl font-sans text-xs leading-6 text-[#6B5A4E] sm:text-sm">
            Visit our store in Kamareddy and experience the Shringar collection
            in person.
          </p>
        </motion.div>

        {/* Store Image + Google Style Location Card */}
        <motion.div
          {...animationProps}
          className="group relative isolate overflow-hidden rounded-feature border border-[#E5D8C8] bg-white shadow-[0_16px_48px_rgba(33,19,13,0.12)]"
        >
          {/* Store Image */}
          <div className="relative aspect-[5/4] w-full sm:aspect-[16/10] lg:aspect-[16/7]">
            <Image
              src={store.image}
              alt={`${store.name} storefront in Kamareddy`}
              fill
              loading="eager"
              sizes="(max-width: 640px) calc(100vw - 2.5rem), (max-width: 1024px) calc(100vw - 4rem), 1200px"
              className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
            />

            {/* Subtle bottom overlay */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#21130D]/20 via-transparent to-transparent sm:from-[#21130D]/30"
            />

            {/* Google-style Location Card */}
            <div className="absolute left-3 top-3 z-10 w-[260px] max-w-[calc(100%-1.5rem)] sm:left-5 sm:top-5 sm:w-auto sm:max-w-[340px]">
              <div className="relative flex items-start gap-2 rounded-card bg-white px-3 py-2.5 shadow-[0_4px_18px_rgba(0,0,0,0.18)] transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_26px_rgba(0,0,0,0.22)] sm:gap-3 sm:px-4 sm:py-4">
                {/* Entire card clickable */}
                <a
                  href={GOOGLE_MAPS_SEARCH_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${store.name} in Google Maps`}
                  className="absolute inset-0 z-0 rounded-xl"
                />

                {/* Location Icon */}
                <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#21130D] text-[#E7B83E] sm:h-10 sm:w-10">
                  <FiMapPin
                    className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
                    aria-hidden="true"
                  />
                </div>

                {/* Store Information */}
                <div className="relative z-10 min-w-0 flex-1">
                  <h3 className="font-sans text-[11px] font-semibold leading-[1.25] text-[#202124] sm:text-[15px] sm:leading-5">
                    {store.name || "Shringar General Store"}
                  </h3>

                  <p className="mt-0.5 font-sans text-[9px] leading-[1.25] text-[#5F6368] sm:text-xs sm:leading-[1.45]">
                    {store.address || "Kamareddy, Telangana, India"}
                  </p>

                  {/* Rating */}
                  {store.rating && (
                    <div className="mt-1 flex items-center gap-1 font-sans text-[9px] text-[#202124] sm:mt-1.5 sm:text-[11px]">
                      <span>{store.rating}</span>

                      <span className="text-[#F4B400]">★</span>

                      {store.reviews && (
                        <span className="text-[#1A73E8]">
                          ({store.reviews})
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Icons */}
                <div className="relative z-20 flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {/* Open Maps */}
                  <a
                    href={GOOGLE_MAPS_SEARCH_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open in Google Maps"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F3F4] text-[#1A73E8] transition-colors hover:bg-[#E3EDFC] sm:h-9 sm:w-9"
                  >
                    <FiExternalLink
                      className="h-3.5 w-3.5 sm:h-[17px] sm:w-[17px]"
                      aria-hidden="true"
                    />
                  </a>

                  {/* Directions */}
                  <a
                    href={GOOGLE_MAPS_DIRECTIONS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Get directions"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F3F4] text-[#1A73E8] transition-colors hover:bg-[#E3EDFC] sm:h-9 sm:w-9"
                  >
                    <FiNavigation
                      className="h-3.5 w-3.5 sm:h-[17px] sm:w-[17px]"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
