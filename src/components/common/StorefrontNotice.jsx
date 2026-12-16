"use client";

import { useCallback, useEffect, useState } from "react";
import ImportantNoticePopup from "@/components/common/ImportantNoticePopup";
import { apiRequest } from "@/lib/apiClient";
import {
  NOTICE_DELAY_MS,
  markSeen,
  shouldShowNotice,
} from "@/lib/noticeSession.mjs";

const RECHECK_MS = 500;
const MAX_RECHECKS = 20;

// True while a full-screen SparkleLoader (root fallback or page transition)
// covers the site.
function loaderIsCovering() {
  return Boolean(document.querySelector("[data-sparkle-cover]"));
}

export default function StorefrontNotice() {
  const [notice, setNotice] = useState(null);
  const close = useCallback(() => setNotice(null), []);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    let cancelled = false;

    const reveal = async () => {
      try {
        const response = await apiRequest("notices/active", {
          cache: "no-store",
          signal: controller.signal,
        });
        const active = response.data?.notice;
        if (cancelled || !shouldShowNotice(window.sessionStorage, active)) {
          return;
        }
        let attempts = 0;
        const show = () => {
          if (cancelled) return;
          if (loaderIsCovering() && attempts++ < MAX_RECHECKS) {
            timer = setTimeout(show, RECHECK_MS);
            return;
          }
          // Marked as seen when shown, so a refresh or route change in this
          // session never shows it again.
          markSeen(window.sessionStorage, active);
          setNotice(active);
        };
        show();
      } catch {
        // The popup is optional: a failed request must never affect the page.
      }
    };

    timer = setTimeout(reveal, NOTICE_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return (
    <ImportantNoticePopup
      open={Boolean(notice)}
      title={notice?.title}
      points={notice?.points}
      onClose={close}
    />
  );
}
