"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PREVIEW_MESSAGE_TYPE } from "@/lib/maintenance";

const SIZES = {
  desktop: { width: 1440, height: 1300, label: "Desktop preview (1440 px wide)" },
  mobile: { width: 390, height: 844, label: "Mobile preview (390 px wide)" },
};

// The real customer maintenance page in an iframe at a real viewport width, so its
// responsive layout is exactly what customers get, scaled down to fit the admin
// screen. The draft is sent by postMessage on every change (live), and the iframe
// only renders what it is given: it cannot change the saved setting.
export default function MaintenancePreview(props) {
  // Keyed by device so switching size remounts the frame with fresh state.
  return <PreviewFrame key={props.device} {...props} />;
}

function PreviewFrame({ device, heading, message, reopening }) {
  const size = SIZES[device];
  const wrapRef = useRef(null);
  const frameRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [ready, setReady] = useState(false);
  const latest = useRef(null);

  useLayoutEffect(() => {
    const node = wrapRef.current;
    if (!node) return undefined;
    const measure = () => setScale(Math.min(1, node.clientWidth / size.width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [size.width]);

  useEffect(() => {
    const onReady = (event) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type !== `${PREVIEW_MESSAGE_TYPE}-ready`) return;
      setReady(true);
      frameRef.current.contentWindow.postMessage(latest.current, window.location.origin);
    };
    window.addEventListener("message", onReady);
    return () => window.removeEventListener("message", onReady);
  }, []);

  // Push every edit to the frame as it happens.
  useEffect(() => {
    const payload = { type: PREVIEW_MESSAGE_TYPE, heading, message, reopening_message: reopening };
    latest.current = payload;
    if (ready) frameRef.current?.contentWindow?.postMessage(payload, window.location.origin);
  }, [ready, heading, message, reopening]);

  const bezel = device === "mobile";
  return (
    <div ref={wrapRef} className="flex w-full justify-center overflow-hidden">
      <div
        style={{ width: size.width * scale, height: size.height * scale }}
        className={`relative shrink-0 overflow-hidden bg-white shadow-[0_18px_50px_rgba(74,46,24,0.18)] ${bezel ? "rounded-[34px] border-[6px] border-[#21130D]" : "rounded-xl border border-[#E5D8C8]"}`}
      >
        <iframe
          ref={frameRef}
          src="/maintenance-preview"
          title={size.label}
          tabIndex={-1}
          loading="eager"
          style={{ width: size.width, height: size.height, transform: `scale(${scale})`, transformOrigin: "top left" }}
          className="absolute left-0 top-0 border-0"
        />
      </div>
    </div>
  );
}
