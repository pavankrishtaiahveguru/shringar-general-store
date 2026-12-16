import { useId } from "react";

const SIZES = {
  small: { box: "h-8 w-8", text: "text-xs", gap: "gap-2" },
  medium: { box: "h-16 w-16", text: "text-sm", gap: "gap-3" },
  large: { box: "h-28 w-28", text: "text-base", gap: "gap-4" },
};

const STAR = "M0 -1 C0.08 -0.3 0.3 -0.08 1 0 C0.3 0.08 0.08 0.3 0 1 C-0.08 0.3 -0.3 0.08 -1 0 C-0.3 -0.08 -0.08 -0.3 0 -1Z";

export default function SparkleLoader({
  size = "medium",
  fullScreen = false,
  showText = false,
  text = "Loading...",
  delayed = false,
  className = "",
}) {
  const uid = useId().replace(/:/g, "");
  const s = SIZES[size] || SIZES.medium;
  const gold = `sl-gold-${uid}`;
  const arc = `sl-arc-${uid}`;
  const glow = `sl-glow-${uid}`;

  const loader = (
    <div
      role="status"
      aria-live="polite"
      aria-label={text}
      className={`inline-flex flex-col items-center justify-center ${s.gap} ${
        fullScreen ? "" : className
      }`}
    >
      <svg
        viewBox="-50 -50 100 100"
        aria-hidden="true"
        focusable="false"
        className={`${s.box} shrink-0 overflow-visible`}
      >
        <defs>
          <linearGradient id={gold} x1="0" y1="-1" x2="0" y2="1">
            <stop offset="0" stopColor="#F3DCA8" />
            <stop offset="0.35" stopColor="#C58A16" />
            <stop offset="1" stopColor="#A96F08" />
          </linearGradient>
          <linearGradient id={arc} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#C58A16" />
            <stop offset="0.55" stopColor="#F3DCA8" stopOpacity="0.7" />
            <stop offset="1" stopColor="#F8EBD0" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={glow}>
            <stop offset="0" stopColor="#F3DCA8" stopOpacity="0.85" />
            <stop offset="1" stopColor="#F3DCA8" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle r="24" fill={`url(#${glow})`} className="sgs-sparkle-glow" />

        <g className="sgs-sparkle-spin">
          <circle
            r="44"
            fill="none"
            stroke={`url(#${arc})`}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="190 87"
          />
        </g>

        <g className="sgs-sparkle-main">
          <path d={STAR} fill={`url(#${gold})`} transform="scale(21)" />
        </g>

        <g transform="translate(26 -33)">
          <g className="sgs-sparkle-small" style={{ animationDelay: "0s" }}>
            <path d={STAR} fill="#C58A16" transform="scale(5)" />
          </g>
        </g>
        <g transform="translate(36 -24)">
          <g className="sgs-sparkle-small" style={{ animationDelay: "0.5s" }}>
            <path d={STAR} fill="#C58A16" transform="scale(3.5)" />
          </g>
        </g>
        <g transform="translate(-37 -8)">
          <g className="sgs-sparkle-small" style={{ animationDelay: "1s" }}>
            <path d={STAR} fill="#A96F08" transform="scale(4.5)" />
          </g>
        </g>
      </svg>
      {showText && (
        <p className={`font-sans font-medium tracking-wide text-[#2B160C] ${s.text}`}>
          {text}
        </p>
      )}
    </div>
  );

  if (!fullScreen) return loader;

  return (
    <div
      data-sparkle-cover
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#FBF8F2]/65 p-4 backdrop-blur-xl ${
        delayed ? "sgs-sparkle-delayed" : ""
      } ${className}`}
    >
      {loader}
    </div>
  );
}
