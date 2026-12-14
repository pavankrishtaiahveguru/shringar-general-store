"use client";

import { useCallback, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import useOverlayDialog from "@/hooks/useOverlayDialog";

export default function SortPanel({
  open,
  onClose,
  options,
  value,
  onChange,
  onClearAll,
  restoreFocusRef,
  children,
}) {
  const panelRef = useRef(null);
  const containerRef = useRef(null);
  const handleClose = useCallback(() => onClose(), [onClose]);

  useOverlayDialog({
    open,
    onClose: handleClose,
    panelRef,
    restoreFocusRef,
  });

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (containerRef.current?.contains(event.target)) return;
      onClose();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [onClose, open]);

  return (
    <div ref={containerRef} className="relative">
      {children}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="sort-backdrop"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={handleClose}
              className="fixed inset-0 z-[70] bg-[#21130D]/45 md:hidden"
            />
            <motion.div
              key="sort-panel"
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label="Sort products"
              tabIndex={-1}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-0 bottom-0 z-[75] max-h-[80dvh] overflow-hidden rounded-t-[1.5rem] border border-[#E5D8C8] bg-[#FCF8F2] shadow-[0_-12px_40px_rgba(33,19,13,0.18)] outline-none md:absolute md:inset-auto md:right-0 md:top-[calc(100%+0.6rem)] md:z-50 md:w-72 md:rounded-card md:shadow-[0_18px_45px_rgba(33,19,13,0.16)]"
            >
              <div className="flex items-center justify-between border-b border-[#E5D8C8] px-5 py-4">
                <p className="font-sans text-[11px] font-bold tracking-[0.18em] text-[#21130D]">
                  SORT BY
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      handleClose();
                    }}
                    className="font-sans text-xs text-[#6B5A4E] underline decoration-[#9A8B7E] underline-offset-4 transition-colors hover:text-[#21130D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40"
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close sort options"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5D8C8] text-[#6B5A4E] transition-colors hover:border-[#C99524] hover:text-[#21130D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40"
                  >
                    <X aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <ul
                role="listbox"
                aria-label="Sorting options"
                className="max-h-[calc(80dvh-4.5rem)] overflow-y-auto px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:max-h-none"
              >
                {options.map((option) => {
                  const selected = option.value === value;
                  return (
                    <li key={option.value} role="option" aria-selected={selected}>
                      <button
                        type="button"
                        onClick={() => {
                          onChange(option.value);
                          handleClose();
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-control px-3 py-3 text-left font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99524]/40 ${
                          selected
                            ? "bg-[#F5EBDD] font-semibold text-[#21130D]"
                            : "text-[#6B5A4E] hover:bg-[#F5EBDD]/70 hover:text-[#21130D]"
                        }`}
                      >
                        <span>{option.label}</span>
                        {selected && (
                          <Check
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 text-[#C99524]"
                          />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
