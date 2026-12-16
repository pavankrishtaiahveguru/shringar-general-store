"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import useOverlayDialog from "@/hooks/useOverlayDialog";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

const SPARKLE =
  "M0 -1 C0.08 -0.3 0.3 -0.08 1 0 C0.3 0.08 0.08 0.3 0 1 C-0.08 0.3 -0.3 0.08 -1 0 C-0.3 -0.08 -0.08 -0.3 0 -1Z";

function Sparkle({ className, size }) {
  return (
    <svg
      viewBox="-1 -1 2 2"
      width={size}
      height={size}
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
    >
      <path d={SPARKLE} fill="#D6B56D" />
    </svg>
  );
}

function NoticeDialog({ title, points, onClose, reduceMotion }) {
  const panelRef = useRef(null);
  useOverlayDialog({ open: true, onClose, panelRef });
  const duration = reduceMotion ? 0 : 0.28;

  return (
    <motion.div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#2B160C]/45 p-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration }}
      onClick={onClose}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="important-notice-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration, ease: "easeOut" }}
        className="relative box-border max-h-[85dvh] w-[min(92vw,620px)] overflow-y-auto overflow-x-hidden rounded-3xl border border-[#E8DCC8] bg-[#FBF8F2] px-5 py-7 text-[#2B160C] shadow-[0_24px_60px_-20px_rgba(43,22,12,0.35)] outline-none sm:px-9 sm:py-9"
      >
        <Sparkle className="-right-3 -top-3 opacity-[0.18]" size={90} />
        <Sparkle className="-bottom-5 -left-4 opacity-[0.14]" size={110} />
        <Sparkle className="right-10 top-24 opacity-[0.16]" size={22} />

        <div className="relative">
          <div className="flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-[#D6B56D] sm:w-14" />
            <h2
              id="important-notice-title"
              className="text-center font-heading text-2xl font-semibold tracking-[0.12em] text-[#2B160C] sm:text-3xl"
            >
              {title}
            </h2>
            <span className="h-px w-8 bg-[#D6B56D] sm:w-14" />
          </div>

          <ol className="mt-6 space-y-3 sm:mt-7">
            {points.map((point, index) => (
              <motion.li
                key={`${index}-${point}`}
                initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration,
                  delay: reduceMotion ? 0 : 0.12 + index * 0.07,
                }}
                className="flex items-start gap-3 rounded-md border border-[#E8DCC8] bg-white px-3.5 py-3"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F3E8D5] font-sans text-sm font-bold text-[#A96F08]">
                  {index + 1}
                </span>
                <span className="min-w-0 break-words font-sans text-sm leading-[1.6] text-[#3A2418] sm:text-[15px]">
                  {point}
                </span>
              </motion.li>
            ))}
          </ol>

          <button
            type="button"
            onClick={onClose}
            className="mx-auto mt-7 flex min-h-12 w-full max-w-xs items-center justify-center rounded-full bg-[#2B160C] px-8 font-sans text-xs font-bold tracking-[0.2em] text-white transition-colors hover:bg-[#A96F08] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A96F08]"
          >
            OKAY
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function ImportantNoticePopup({
  open,
  title = "IMPORTANT NOTICE",
  points = [],
  onClose,
}) {
  const reduceMotion = useReducedMotionPreference();
  const visiblePoints = points.filter(
    (point) => typeof point === "string" && point.trim(),
  );

  return (
    <AnimatePresence>
      {open && visiblePoints.length > 0 && (
        <NoticeDialog
          key="important-notice"
          title={title}
          points={visiblePoints}
          onClose={onClose}
          reduceMotion={reduceMotion}
        />
      )}
    </AnimatePresence>
  );
}
