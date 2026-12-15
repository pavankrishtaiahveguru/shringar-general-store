"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { FiX } from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

export default function AdminModal({ open, title, description, children, onClose, size = "max-w-2xl" }) {
  const reduceMotion = useReducedMotionPreference();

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
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-5" role="dialog" aria-modal="true" aria-labelledby="admin-modal-title">
      <button type="button" aria-label="Close dialog" className="absolute inset-0 bg-[#21130D]/45" onClick={onClose} />
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className={`relative max-h-[92dvh] w-full ${size} overflow-y-auto rounded-t-xl bg-[#FCF8F2] shadow-2xl sm:rounded-xl`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-[#E5D8C8] bg-[#FCF8F2] px-5 py-4 sm:px-6">
          <div>
            <h2 id="admin-modal-title" className="font-heading text-2xl text-[#21130D]">{title}</h2>
            {description && <p className="mt-1 text-xs leading-5 text-[#6B5A4E]">{description}</p>}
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
