"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import FullScreenLoader from "@/components/common/FullScreenLoader";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

// Timeline (total 500ms when the route is ready within the hold):
//   0 - 150ms    current page fades out under the cream cover (loader visible)
//   150 - 350ms  loader held
//   350 - 500ms  cover fades out, revealing the new page
// If the new route has not committed by 350ms the cover waits for it, and
// FAILSAFE_MS guarantees it can never stay up if navigation never happens.
const FADE_SECONDS = 0.15;
const MIN_COVER_MS = 350;
const FAILSAFE_MS = 6000;

function internalTarget(anchor) {
  if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) {
    return null;
  }
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  return url.pathname;
}

const MotionCover = motion.create(FullScreenLoader);

export default function PageTransition() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotionPreference();
  const pathnameRef = useRef(pathname);
  const [nav, setNav] = useState(null);
  const [minDone, setMinDone] = useState(false);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const arrived = nav !== null && pathname !== nav.from;

  const navId = nav?.id;
  const navFrom = nav?.from;
  const active = navId !== undefined;

  useEffect(() => {
    if (reduceMotion) return undefined;

    const begin = (target) => {
      if (!target || target === pathnameRef.current) return;
      setMinDone(false);
      setNav((current) =>
        current ? current : { id: Date.now(), from: pathnameRef.current },
      );
    };
    const onClick = (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = event.target.closest?.("a[href]");
      const href = anchor?.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      begin(internalTarget(anchor));
    };
    const onPopState = () => begin(window.location.pathname);

    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPopState);
    };
  }, [reduceMotion]);

  // Release the cover once the route has committed and the minimum hold is
  // over. If a route-level loader (loading.jsx fallback) is already mounted
  // for the new page, keep the cover until it unmounts, so the two never
  // stack or flash and the user sees one continuous loader.
  useEffect(() => {
    if (!(nav && minDone && arrived)) return undefined;
    const routeLoader = '[data-sparkle-cover="route"]';
    if (!document.querySelector(routeLoader)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNav(null);
      return undefined;
    }
    const observer = new MutationObserver(() => {
      if (!document.querySelector(routeLoader)) {
        observer.disconnect();
        setNav(null);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [nav, minDone, arrived]);

  useEffect(() => {
    if (!active) return undefined;
    const hold = setTimeout(() => setMinDone(true), MIN_COVER_MS);
    const failsafe = setTimeout(() => setNav(null), FAILSAFE_MS);
    return () => {
      clearTimeout(hold);
      clearTimeout(failsafe);
    };
  }, [active, navId, navFrom]);

  return (
    <AnimatePresence>
      {active && !reduceMotion && (
        <MotionCover
          key="page-transition"
          variant="transition"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: "none" }}
          transition={{ duration: FADE_SECONDS, ease: "easeInOut" }}
        />
      )}
    </AnimatePresence>
  );
}
