"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { FiX } from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

// `large` is for record views: near full-screen below lg, a wide capped dialog on
// desktop, a fixed header and children that manage their own scrolling. It also
// takes focus, traps Tab, closes on Escape and hands focus back on close.
export default function AdminModal({ open, title, description, headerExtra, children, onClose, size = "max-w-2xl", large = false }) {
  const reduceMotion = useReducedMotionPreference();
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open || !large) return undefined;
    const opener = document.activeElement;
    panelRef.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === "Escape") closeRef.current();
      if (event.key !== "Tab" || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter((item) => item.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const outside = !panelRef.current.contains(document.activeElement) || document.activeElement === panelRef.current;
      if (event.shiftKey && (outside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panelRef.current.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus?.({ preventScroll: true });
    };
  }, [open, large]);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className={`fixed inset-0 z-[80] flex justify-center ${large ? "items-center p-2 lg:p-6" : "items-end sm:items-center sm:p-5"}`} role="dialog" aria-modal="true" aria-labelledby="admin-modal-title">
      <button type="button" aria-label="Close dialog" className="absolute inset-0 bg-[#21130D]/45" onClick={onClose} />
      <motion.div
        ref={panelRef}
        tabIndex={-1}
        initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className={large
          ? "relative flex h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden rounded-xl bg-[#FCF8F2] shadow-2xl outline-none lg:h-auto lg:max-h-[calc(100dvh-48px)] lg:w-[min(1100px,calc(100vw-48px))]"
          : `relative max-h-[92dvh] w-full ${size} overflow-y-auto rounded-t-xl bg-[#FCF8F2] shadow-2xl sm:rounded-xl`}
      >
        <div className={`${large ? "rounded-none! " : ""}sticky top-0 z-10 flex items-start justify-between border-b border-[#E5D8C8] bg-[#FCF8F2] px-5 py-4 sm:px-6`}>
          <div className="min-w-0 break-words">
            <h2 id="admin-modal-title" className="font-heading text-2xl text-[#21130D]">{title}</h2>
            {description && <p className="mt-1 text-xs leading-5 text-[#6B5A4E]">{description}</p>}
            {headerExtra}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="ml-4 flex h-9 w-9 shrink-0 items-center justify-center border border-[#E5D8C8] text-[#6B5A4E] hover:border-[#C99524] hover:text-[#C99524]">
            <FiX className="h-4 w-4" />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}
