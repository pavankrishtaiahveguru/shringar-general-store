"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";

const presets = {
  fade: {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  },
  slideUp: {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0 },
  },
  slideDown: {
    hidden: { opacity: 0, y: -30 },
    visible: { opacity: 1, y: 0 },
  },
  slideLeft: {
    hidden: { opacity: 0, x: 30 },
    visible: { opacity: 1, x: 0 },
  },
  slideRight: {
    hidden: { opacity: 0, x: -30 },
    visible: { opacity: 1, x: 0 },
  },
  scale: {
    hidden: { opacity: 0, scale: 0.85 },
    visible: { opacity: 1, scale: 1 },
  },
  rotate: {
    hidden: { opacity: 0, rotate: -10, scale: 0.9 },
    visible: { opacity: 1, rotate: 0, scale: 1 },
  },
};

export default function AnimatedElement({
  children,
  animation = "fade",
  trigger = "viewport",
  duration = 0.7,
  delay = 0,
  once = true,
  amount = 0.2,
  className = "",
  whileHover,
  whileTap,
  shimmer = false,
  shimmerDelay = 800,
  shimmerDuration = 3000,
  shimmerInterval = 1500,
  shimmerColor = "#E7B83E",
  shimmerMask,
  onAnimationComplete,
  ...props
}) {
  const selectedAnimation = presets[animation] || presets.fade;
  const shouldReduceMotion = useReducedMotionPreference();
  const isMountTrigger = trigger === "mount";
  const shouldAnimate = !shouldReduceMotion;
  const [entranceComplete, setEntranceComplete] = useState(false);
  const shimmerAnimationDuration = Math.max(1, Number(shimmerDuration));
  const shimmerCycleDuration =
    shimmerAnimationDuration + Math.max(0, Number(shimmerInterval));
  const shimmerActivePercent =
    (shimmerAnimationDuration / shimmerCycleDuration) * 100;
  const shimmerFadeInPercent = shimmerActivePercent * 0.1;
  const shimmerFadeOutPercent = shimmerActivePercent * 0.9;
  const shimmerAnimationName = `animated-element-shimmer-${shimmerAnimationDuration}-${shimmerCycleDuration}`.replace(
    /[^a-zA-Z0-9_-]/g,
    "-",
  );
  const shimmerMaskClassName = `${shimmerAnimationName}-mask`;
  const shimmerBandClassName = `${shimmerAnimationName}-band`;

  const handleAnimationComplete = (definition) => {
    if (definition === "visible") {
      setEntranceComplete(true);
    }
    onAnimationComplete?.(definition);
  };

  return (
    <>
      <motion.div
        {...props}
        initial="hidden"
        animate={
          shouldReduceMotion || (isMountTrigger && shouldAnimate)
            ? "visible"
            : undefined
        }
        whileInView={!isMountTrigger && shouldAnimate ? "visible" : undefined}
        viewport={!isMountTrigger ? { once, amount } : undefined}
        variants={selectedAnimation}
        transition={{
          duration: shouldAnimate ? duration : 0,
          delay: shouldAnimate ? delay : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
        whileHover={shouldAnimate ? whileHover : undefined}
        whileTap={shouldAnimate ? whileTap : undefined}
        onAnimationComplete={
          shimmer ? handleAnimationComplete : onAnimationComplete
        }
        className={`${className}${shimmer ? " relative overflow-hidden" : ""}`}
      >
        {children}
        {shimmer && entranceComplete && shouldAnimate && (
          <span
            aria-hidden="true"
            className={shimmerMaskClassName}
            style={{
              ...(shimmerMask
                ? {
                    maskImage: `url("${shimmerMask}")`,
                    WebkitMaskImage: `url("${shimmerMask}")`,
                    maskSize: "contain",
                    WebkitMaskSize: "contain",
                    maskPosition: "center",
                    WebkitMaskPosition: "center",
                    maskRepeat: "no-repeat",
                    WebkitMaskRepeat: "no-repeat",
                  }
                : {}),
            }}
          >
            <span
              className={shimmerBandClassName}
              style={{
                "--animated-element-shimmer-color": shimmerColor,
              }}
            />
          </span>
        )}
      </motion.div>
      {shimmer && (
        <style>{`
          @keyframes ${shimmerAnimationName} {
            0% {
              opacity: 0;
              transform: translateX(-150%) skewX(-18deg);
            }
            ${shimmerFadeInPercent}% {
              opacity: 1;
            }
            ${shimmerFadeOutPercent}% {
              opacity: 1;
            }
            ${shimmerActivePercent}% {
              opacity: 0;
              transform: translateX(350%) skewX(-18deg);
            }
            100% {
              opacity: 0;
              transform: translateX(350%) skewX(-18deg);
            }
          }

          .${shimmerMaskClassName} {
            position: absolute;
            inset: 0;
            z-index: 1;
            display: block;
            overflow: hidden;
            pointer-events: none;
          }

          .${shimmerBandClassName} {
            position: absolute;
            top: -20%;
            bottom: -20%;
            left: 0;
            width: 50%;
            opacity: 0;
            transform: translateX(-150%) skewX(-18deg);
            background-image: linear-gradient(
              110deg,
              transparent 0%,
              rgba(201, 149, 36, 0.08) 30%,
              rgba(255, 244, 210, 0.65) 45%,
              rgba(255, 255, 255, 0.9) 50%,
              color-mix(
                  in srgb,
                  var(--animated-element-shimmer-color) 55%,
                  transparent
                )
                55%,
              rgba(201, 149, 36, 0.08) 70%,
              transparent 100%
            );
            animation: ${shimmerAnimationName} ${shimmerCycleDuration}ms
              ease-in-out ${shimmerDelay}ms infinite;
            animation-fill-mode: both;
            will-change: transform, opacity;
          }

          @media (prefers-reduced-motion: reduce) {
            .${shimmerBandClassName} {
              display: none;
              animation: none !important;
            }
          }
        `}</style>
      )}
    </>
  );
}
