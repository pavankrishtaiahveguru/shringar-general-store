"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FaInstagram } from "react-icons/fa";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { FiArrowRight, FiPlay } from "react-icons/fi";
import { apiRequest } from "@/lib/apiClient";

const instagramProfileUrl = "https://www.instagram.com/shringar.1989/";

function getInstagramEmbedUrl(reelUrl) {
  const cleanUrl = reelUrl.replace(/\/$/, "");

  return `${cleanUrl}/embed/`;
}

export default function InstagramReels() {
  const [playingReel, setPlayingReel] = useState(null);
  const [reels, setReels] = useState([]);
  const shouldReduceMotion = useReducedMotionPreference();
  useEffect(() => {
    let active = true;
    apiRequest("instagram-reels")
      .then((response) => {
        if (!active) return;
        setReels(
          (response.data?.reels || []).map((reel) => ({
            ...reel,
            reelUrl: reel.reel_url,
          })),
        );
      })
      .catch(() => {
        if (active) setReels([]);
      });
    return () => { active = false; };
  }, []);
  const activeReels = reels;

  if (activeReels.length === 0) return null;

  return (
    <section
      aria-labelledby="instagram-reels-title"
      className="w-full overflow-hidden bg-[#FCF8F2] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.65,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="max-w-2xl"
        >
          <div className="max-w-2xl">
            <p className="mb-4 flex items-center gap-3 font-sans text-[9px] font-bold tracking-[0.3em] text-[#C99524]">
              <span className="h-px w-8 bg-[#C99524]" />
              FOLLOW THE SHRINGAR STORY
            </p>
            <h2
              id="instagram-reels-title"
              className="font-heading text-4xl leading-[0.98] tracking-[-0.03em] text-[#21130D] sm:text-5xl lg:text-6xl"
            >
              Moments from
              <br />
              <span className="italic text-[#C99524]">Shringar</span>
            </h2>
            <p className="mt-5 max-w-xl font-sans text-sm leading-6 text-[#6B5A4E] sm:text-base sm:leading-7">
              Discover our latest collections, styling inspiration and everyday
              moments from Shringar General Store.
            </p>
          </div>

        </motion.div>

        <div className="-mx-5 mt-9 overflow-x-auto px-5 pb-5 scrollbar-none sm:mx-0 sm:mt-12 sm:px-0">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={{
              hidden: {},
              visible: {
                transition: {
                  staggerChildren: shouldReduceMotion ? 0 : 0.1,
                },
              },
            }}
            className="flex w-max flex-nowrap gap-4"
          >
            {activeReels.map((reel) => (
              <motion.article
                key={reel.id}
                variants={{
                  hidden: { opacity: 0, y: 18 },
                  visible: { opacity: 1, y: 0 },
                }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.5,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={
                  shouldReduceMotion
                    ? undefined
                    : { y: -4, borderColor: "#C99524" }
                }
                className="w-[72vw] max-w-[300px] shrink-0 border border-[#E5D8C8] bg-[#F5EBDD] p-1.5 shadow-[0_8px_24px_rgba(74,46,24,0.07)] transition-colors duration-300 sm:w-[280px] lg:w-[300px]"
              >
                <div className="relative aspect-[9/16] w-full overflow-hidden bg-[#21130D]">
                  {playingReel === reel.id ? (
                    <iframe
                      src={getInstagramEmbedUrl(reel.reelUrl)}
                      title={reel.title}
                      className="h-full w-full border-0"
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                      allowFullScreen
                      loading="lazy"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPlayingReel(reel.id)}
                      aria-label={`Play Instagram Reel: ${reel.title}`}
                      className="group relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#21130D] px-5 py-8 text-center text-[#FCF8F2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#E7B83E]"
                    >
                      {reel.thumbnail && (
                        <Image
                          src={reel.thumbnail}
                          alt=""
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 72vw, 300px"
                          className="object-cover opacity-55 transition-transform duration-700 group-hover:scale-105"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-b from-[#21130D]/35 via-[#21130D]/65 to-[#21130D]/90"
                      />
                      <span className="relative flex flex-col items-center">
                        <FaInstagram className="mb-5 h-9 w-9 text-[#E7B83E]" />
                        <span className="font-sans text-[9px] font-bold tracking-[0.28em] text-[#E7B83E]">
                          INSTAGRAM REEL
                        </span>
                        <span className="mt-3 font-heading text-2xl leading-tight text-[#FCF8F2]">
                          {reel.title}
                        </span>
                        <span className="mt-7 flex h-12 w-12 items-center justify-center rounded-full border border-[#E7B83E] text-[#E7B83E] transition-colors duration-300 group-hover:bg-[#C99524] group-hover:text-[#21130D]">
                          <FiPlay className="ml-0.5 h-5 w-5" />
                        </span>
                      </span>
                    </button>
                  )}
                </div>
              </motion.article>
            ))}
          </motion.div>
        </div>

        <div className="mt-7 flex justify-center sm:mt-9">
          <Link
            href={instagramProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex min-h-11 w-fit items-center gap-3 border border-[#C99524] px-5 font-sans text-[9px] font-bold tracking-[0.16em] text-[#21130D] transition-colors duration-300 hover:bg-[#C99524] sm:px-6 sm:text-[10px]"
          >
            <FaInstagram className="h-4 w-4 text-[#C99524] transition-colors duration-300 group-hover:text-[#21130D]" />
            FOLLOW US ON INSTAGRAM
            <FiArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
