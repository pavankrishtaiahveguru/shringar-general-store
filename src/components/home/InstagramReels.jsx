"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FaInstagram } from "react-icons/fa";
import {
  FiArrowUpRight,
  FiChevronLeft,
  FiChevronRight,
  FiPlay,
  FiX,
} from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { apiRequest } from "@/lib/apiClient";

const instagramProfileUrl =
  "https://www.instagram.com/shringar.general_store.kmr?utm_source=qr&cnvx=MW04YzZxdm5tNm5s";

/* Instagram embed geometry (px at its native width) used to crop the embed to the card. */
const EMBED_W = 360;
const EMBED_HEADER = 56;
const EMBED_MEDIA_H = (EMBED_W * 16) / 9;
const CARD_RATIO = 7 / 5;

const INSTAGRAM_HOSTS = new Set(["instagram.com", "www.instagram.com"]);
const REEL_PATH = /^\/(?:reel|reels|p)\/([A-Za-z0-9_-]{5,40})\/?$/i;

/* Only https Instagram reel/post URLs are accepted; the ID is re-validated and
   the embed URL is rebuilt from scratch so no user-supplied path or query is reused. */
function getReelId(reelUrl) {
  try {
    const url = new URL(reelUrl);
    if (url.protocol !== "https:" || !INSTAGRAM_HOSTS.has(url.hostname)) return null;
    const match = url.pathname.match(REEL_PATH);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function getEmbedUrl(reelUrl) {
  const id = getReelId(reelUrl);
  return id ? `https://www.instagram.com/reel/${id}/embed/` : null;
}

function getReelPageUrl(reelUrl) {
  const id = getReelId(reelUrl);
  return id ? `https://www.instagram.com/reel/${id}/` : null;
}

const PLAYER_LOAD_TIMEOUT_MS = 12000;

/* Official Instagram embed, cropped to the card and playing inside it. The embed
   is sandboxed without popup permissions, so nothing can navigate away from the site. */
function InlinePlayer({ reel, cardWidth, onStop }) {
  const embedUrl = getEmbedUrl(reel.reelUrl);
  const pageUrl = getReelPageUrl(reel.reelUrl);
  const [loaded, setLoaded] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [errored, setErrored] = useState(false);
  const embedTop = EMBED_HEADER + (EMBED_MEDIA_H - EMBED_W * CARD_RATIO) / 2;

  useEffect(() => {
    if (!embedUrl || loaded) return undefined;
    const timer = setTimeout(() => setTimedOut(true), PLAYER_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [embedUrl, loaded]);

  const unavailable = !embedUrl || errored || (timedOut && !loaded);

  return (
    <div className="absolute inset-0 z-20 overflow-hidden bg-[#21130D]">
      {!unavailable && cardWidth > 0 && (
        <>
          {!loaded && (
            <p className="absolute inset-0 flex items-center justify-center font-sans text-xs tracking-[0.12em] text-[#FCF8F2]/80">
              Loading reel...
            </p>
          )}
          <iframe
            src={embedUrl}
            title="Instagram reel"
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            scrolling="no"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setLoaded(true)}
            onError={() => setErrored(true)}
            style={{
              position: "absolute",
              left: 0,
              top: -embedTop,
              width: EMBED_W,
              height: EMBED_HEADER + EMBED_MEDIA_H + 120,
              border: 0,
              transformOrigin: "0 0",
              transform: `scale(${cardWidth / EMBED_W})`,
            }}
          />
        </>
      )}
      {unavailable && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#4A2E18] to-[#21130D] px-5 text-center">
          <FaInstagram className="h-8 w-8 text-[#C99524]" aria-hidden="true" />
          <p className="font-heading text-xl leading-tight text-[#FCF8F2]">
            This reel can&apos;t be played here
          </p>
          {pageUrl && (
            <a
              href={pageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C99524] px-4 py-2 font-sans text-[11px] font-semibold tracking-[0.08em] text-[#FCF8F2] transition-colors hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
            >
              Open on Instagram
              <FiArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={onStop}
        aria-label="Stop reel"
        className="absolute left-2 top-2 z-30 flex h-8 w-8 items-center justify-center rounded-full bg-[#21130D]/70 text-[#FCF8F2] backdrop-blur-sm transition-colors hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
      >
        <FiX className="h-4 w-4" />
      </button>
    </div>
  );
}

const AUTOPLAY_MS = 4000;
const SWIPE_THRESHOLD = 40;
const DRAG_SUPPRESS_CLICK = 6;
const WHEEL_COOLDOWN_MS = 450;

/* Fan shape measured from the reference: |offset| -> x (in card widths), tilt, scale. */
const FAN = [
  { d: 0, x: 0, rot: 0, scale: 1 },
  { d: 1, x: 1.02, rot: 7, scale: 0.97 },
  { d: 2, x: 1.88, rot: 15, scale: 0.91 },
  { d: 3, x: 2.5, rot: 24, scale: 0.85 },
  { d: 4, x: 2.95, rot: 30, scale: 0.8 },
];

function lerpFan(distance) {
  const clamped = Math.min(distance, FAN[FAN.length - 1].d);
  const upper = FAN.findIndex((point) => point.d >= clamped);
  if (upper <= 0) return FAN[0];
  const from = FAN[upper - 1];
  const to = FAN[upper];
  const t = (clamped - from.d) / (to.d - from.d);
  return {
    x: from.x + (to.x - from.x) * t,
    rot: from.rot + (to.rot - from.rot) * t,
    scale: from.scale + (to.scale - from.scale) * t,
  };
}

/* Signed shortest distance of card `index` from the (fractional) position. */
function getOffset(index, position, total) {
  let offset = (((index - position) % total) + total) % total;
  if (offset > total / 2) offset -= total;
  return offset;
}

function getCardStyle(offset, total, animate) {
  const distance = Math.abs(offset);
  const { x, rot, scale } = lerpFan(distance);
  const sign = offset < 0 ? -1 : 1;
  let opacity = distance <= 2 ? 1 : Math.max(0, 1 - (distance - 2) * 2);
  /* With few reels the loop seam is on screen; fade cards as they cross it. */
  if (total < 8) {
    opacity *= Math.min(1, Math.max(0, (total / 2 - distance) / 0.5));
  }
  const hidden = opacity <= 0.01;
  return {
    transform: `translateX(calc(var(--reel-w) * ${sign * x})) translateZ(${-Math.min(distance, 4) * 60}px) rotateY(${-sign * rot}deg) scale(${scale})`,
    opacity,
    zIndex: 100 - Math.round(distance * 10),
    visibility: hidden ? "hidden" : "visible",
    pointerEvents: hidden ? "none" : "auto",
    transition: animate
      ? "transform 800ms cubic-bezier(0.25,0.8,0.25,1), opacity 500ms ease"
      : "none",
  };
}

function ReelCard({
  reel,
  offset,
  total,
  animate,
  cardWidth,
  isPlaying,
  onSelect,
  onPlay,
  onStop,
  shouldBlockClick,
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const isCenter = Math.abs(offset) < 0.5;
  const showImage = reel.thumbnail && !imageFailed;
  const embedUrl = !showImage && !isPlaying && Math.abs(offset) <= 2.5 ? getEmbedUrl(reel.reelUrl) : null;
  const embedTop =
    EMBED_HEADER + (EMBED_MEDIA_H - EMBED_W * CARD_RATIO) / 2;

  const handleClick = (event) => {
    if (shouldBlockClick()) return;
    if (isCenter) onPlay();
    else onSelect();
  };

  return (
    <div
      style={getCardStyle(offset, total, animate)}
      className="group absolute inset-0 overflow-hidden rounded-[6px] bg-[#21130D] shadow-[0_10px_30px_rgba(33,19,13,0.22)]"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#4A2E18] to-[#21130D]"
      />
      {showImage ? (
        <Image
          src={reel.thumbnail}
          alt=""
          fill
          unoptimized
          draggable={false}
          sizes="(max-width: 640px) 58vw, 300px"
          onError={() => setImageFailed(true)}
          className="select-none object-cover"
        />
      ) : (
        embedUrl &&
        cardWidth > 0 && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <iframe
              src={embedUrl}
              title=""
              tabIndex={-1}
              loading="lazy"
              scrolling="no"
              referrerPolicy="strict-origin-when-cross-origin"
              style={{
                position: "absolute",
                left: 0,
                top: -embedTop,
                width: EMBED_W,
                height: EMBED_HEADER + EMBED_MEDIA_H + 120,
                border: 0,
                transformOrigin: "0 0",
                transform: `scale(${cardWidth / EMBED_W})`,
              }}
            />
          </div>
        )
      )}
      {!isPlaying && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#21130D]/45 via-transparent to-transparent"
          />
          <FaInstagram
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-3 h-5 w-5 text-[#FCF8F2] drop-shadow"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#FCF8F2]/70 bg-[#21130D]/40 text-[#FCF8F2] backdrop-blur-sm transition-colors duration-300 group-hover:border-[#C99524] group-hover:bg-[#C99524] group-hover:text-[#21130D]"
          >
            <FiPlay className="ml-0.5 h-4 w-4" />
          </span>
        </>
      )}
      {isPlaying && (
        <InlinePlayer reel={reel} cardWidth={cardWidth} onStop={onStop} />
      )}
      {/* Transparent button on top: the centre card starts inline playback. */}
      {!isPlaying && (
        <button
          type="button"
          aria-label={isCenter ? "Play this reel here" : "Bring this reel to the front"}
          aria-hidden={Math.abs(offset) > 1.5 ? true : undefined}
          tabIndex={isCenter ? 0 : -1}
          onClick={handleClick}
          className="absolute inset-0 z-10 block cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
        />
      )}
    </div>
  );
}

export default function InstagramReels() {
  const [reels, setReels] = useState([]);
  const [active, setActive] = useState(0);
  const [dragCards, setDragCards] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [cardWidth, setCardWidth] = useState(0);
  const [playingId, setPlayingId] = useState(null);
  const reduceMotion = useReducedMotionPreference();
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const drag = useRef({ startX: null, pointerId: null, moved: 0 });
  const blockClickUntil = useRef(0);
  const lastWheel = useRef(0);
  const total = reels.length;
  const isPlayingActive = playingId !== null && reels[active]?.id === playingId;

  useEffect(() => {
    let alive = true;
    apiRequest("instagram-reels")
      .then((response) => {
        if (!alive) return;
        setReels(
          (response.data?.reels || []).map((reel) => ({
            ...reel,
            reelUrl: reel.reel_url,
          })),
        );
      })
      .catch(() => {
        if (alive) setReels([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const go = useCallback(
    (step) => {
      if (total > 1) {
        setPlayingId(null);
        setActive((current) => (current + step + total) % total);
      }
    },
    [total],
  );

  /* Autoplay only while the section is on screen and the tab is in front. */
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [total]);

  useEffect(() => {
    const onChange = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  useEffect(() => {
    if (total < 2 || reduceMotion || isPaused || isTabHidden || !isVisible || isPlayingActive) {
      return undefined;
    }
    const timer = setInterval(() => go(1), AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [total, reduceMotion, isPaused, isTabHidden, isVisible, isPlayingActive, go, active]);

  /* Trackpad / horizontal wheel scrolling moves the carousel one card at a time. */
  useEffect(() => {
    const node = trackRef.current;
    if (!node || total < 2) return undefined;
    const onWheel = (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const now = Date.now();
      if (Math.abs(event.deltaX) < 8 || now - lastWheel.current < WHEEL_COOLDOWN_MS) {
        return;
      }
      lastWheel.current = now;
      go(event.deltaX > 0 ? 1 : -1);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [total, go]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => setCardWidth(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [total]);

  const getStepPx = () => stageRef.current?.offsetWidth || 300;

  const onPointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    drag.current = { startX: event.clientX, pointerId: event.pointerId, moved: 0 };
    setIsPaused(true);
  };

  const onPointerMove = (event) => {
    const state = drag.current;
    if (state.startX === null) return;
    state.moved = event.clientX - state.startX;
    if (Math.abs(state.moved) > DRAG_SUPPRESS_CLICK) {
      if (!isDragging) {
        setIsDragging(true);
        event.currentTarget.setPointerCapture?.(state.pointerId);
      }
      setDragCards(state.moved / getStepPx());
    }
  };

  const endDrag = (event) => {
    const { startX, moved, pointerId } = drag.current;
    if (startX === null) return;
    drag.current = { startX: null, pointerId: null, moved: 0 };
    event?.currentTarget?.releasePointerCapture?.(pointerId);
    if (Math.abs(moved) > DRAG_SUPPRESS_CLICK) {
      blockClickUntil.current = Date.now() + 250;
    }
    if (Math.abs(moved) >= SWIPE_THRESHOLD && total > 1) {
      const cards = Math.max(1, Math.round(Math.abs(moved) / getStepPx()));
      go(moved < 0 ? cards : -cards);
    }
    setDragCards(0);
    setIsDragging(false);
    setIsPaused(false);
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowLeft") go(-1);
    if (event.key === "ArrowRight") go(1);
  };

  if (total === 0) return null;

  const multiple = total > 1;
  const position = active - dragCards;
  const animate = !reduceMotion && !isDragging;

  const arrowClass =
    "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#21130D] text-[#21130D] transition-colors duration-300 hover:bg-[#21130D] hover:text-[#FCF8F2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]";

  return (
    <section
      ref={sectionRef}
      aria-labelledby="instagram-reels-title"
      className="w-full overflow-hidden bg-[#FCF8F2] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        <h2
          id="instagram-reels-title"
          className="text-center font-heading text-4xl leading-[1.05] tracking-[-0.03em] text-[#21130D] sm:text-5xl lg:text-6xl"
        >
          Discover Us on Instagram
        </h2>
      </div>

      <div
        ref={trackRef}
        role="group"
        aria-roledescription="carousel"
        aria-label="Instagram reels"
        onKeyDown={onKeyDown}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => {
          if (drag.current.startX === null) setIsPaused(false);
        }}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        className="mt-10 overflow-x-clip py-8 [--reel-w:58vw] sm:mt-12 sm:[--reel-w:260px] lg:[--reel-w:220px] xl:[--reel-w:260px] 2xl:[--reel-w:300px]"
      >
        <div
          onPointerDown={multiple ? onPointerDown : undefined}
          onPointerMove={multiple ? onPointerMove : undefined}
          onPointerUp={multiple ? endDrag : undefined}
          onPointerCancel={multiple ? endDrag : undefined}
          onDragStart={(event) => event.preventDefault()}
          className={`mx-auto select-none [perspective:1500px] ${
            multiple ? "cursor-grab active:cursor-grabbing" : ""
          }`}
          style={{ touchAction: "pan-y" }}
        >
          <div
            ref={stageRef}
            className="relative mx-auto aspect-[5/7] max-w-[300px] sm:max-w-none"
            style={{ width: "var(--reel-w)", transformStyle: "preserve-3d" }}
          >
            {reels.map((reel, index) => (
              <ReelCard
                key={reel.id}
                reel={reel}
                offset={getOffset(index, position, total)}
                total={total}
                animate={animate}
                cardWidth={cardWidth}
                isPlaying={isPlayingActive && index === active}
                onSelect={() => {
                  setPlayingId(null);
                  setActive(index);
                }}
                onPlay={() => setPlayingId(reel.id)}
                onStop={() => setPlayingId(null)}
                shouldBlockClick={() => Date.now() < blockClickUntil.current}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-3 px-5 sm:mt-8 sm:gap-5">
        {multiple && (
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous reel"
            className={arrowClass}
          >
            <FiChevronLeft className="h-5 w-5" />
          </button>
        )}
        <Link
          href={instagramProfileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-[#21130D] px-6 font-sans text-xs font-semibold tracking-[0.1em] text-[#FCF8F2] transition-colors duration-300 hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] sm:px-8 sm:text-sm"
        >
          Visit Our Instagram
          <FiArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
        {multiple && (
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next reel"
            className={arrowClass}
          >
            <FiChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </section>
  );
}
