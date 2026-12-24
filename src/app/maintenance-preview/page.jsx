"use client";

import { useEffect, useState } from "react";
import MaintenanceView from "@/components/maintenance/MaintenanceView";
import { DEFAULT_COPY, PREVIEW_MESSAGE_TYPE } from "@/lib/maintenance";

// The admin's live preview of the customer maintenance page. It lives at its own
// route, shows only what the parent admin window sends it, and never reads or
// writes the maintenance setting, so opening it can never switch maintenance on.
export default function MaintenancePreviewPage() {
  const [copy, setCopy] = useState(DEFAULT_COPY);

  useEffect(() => {
    const onMessage = (event) => {
      // Same origin and from the embedding admin window only.
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data;
      if (data?.type !== PREVIEW_MESSAGE_TYPE) return;
      setCopy({
        heading: String(data.heading ?? "").slice(0, 200),
        message: String(data.message ?? "").slice(0, 800),
        reopening_message: String(data.reopening_message ?? "").slice(0, 300),
      });
    };
    window.addEventListener("message", onMessage);
    window.parent?.postMessage({ type: `${PREVIEW_MESSAGE_TYPE}-ready` }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <MaintenanceView
      heading={copy.heading || DEFAULT_COPY.heading}
      message={copy.message || DEFAULT_COPY.message}
      reopeningMessage={copy.reopening_message}
    />
  );
}
