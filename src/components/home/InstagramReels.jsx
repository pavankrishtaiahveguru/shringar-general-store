"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FaInstagram } from "react-icons/fa";
import {
  FiArrowUpRight,
  FiChevronLeft,
  FiChevronRight,
  FiPause,
  FiPlay,
  FiVolume2,
  FiVolumeX,
} from "react-icons/fi";
import useReducedMotionPreference from "@/hooks/useReducedMotionPreference";
import { API_ORIGIN, apiRequest } from "@/lib/apiClient";
import { getPlayableVideoUrl, getReelPageUrl } from "@/lib/reelUrls";

const instagramProfileUrl =
  "https://www.instagram.com/shringar.general_store.kmr?utm_source=qr&cnvx=MW04YzZxdm5tNm5s";

const controlButtonClass =
  "flex h-9 w-9 items-center justify-center rounded-full bg-[#21130D]/70 text-[#FCF8F2] backdrop-blur-sm transition-colors hover:bg-[#C99524] hover:text-[#21130D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]";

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
  muted,
  setVideoRef,
  onSelect,
  onTogglePlay,
  onToggleMute,
  onVideoPlaying,
  onVideoPaused,
  shouldBlockClick,
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const isCenter = Math.abs(offset) < 0.5;
  const showImage = reel.thumbnail && !imageFailed;
  const videoUrl = videoFailed ? null : reel.videoUrl;
  const pageUrl = reel.pageUrl;
  /* Without a thumbnail the video's first frame is the cover, so every visible
     card needs one; otherwise only the centre card and its neighbours do. */
  const mountVideo = Boolean(videoUrl) && Math.abs(offset) <= (showImage ? 1.5 : 2.5);

  const handleClick = () => {
    if (shouldBlockClick()) return;

    if (!isCenter) {
      onSelect();
      return;
    }

    if (pageUrl) {
      window.open(pageUrl, "_blank", "noopener,noreferrer");
    } else if (videoUrl) {
      onTogglePlay();
    }
  };

  const hasAction = !isCenter || Boolean(pageUrl || videoUrl);

  return (
    <div
      style={getCardStyle(offset, total, animate)}
      className="group absolute inset-0 overflow-hidden rounded-[6px] bg-[#21130D] shadow-[0_10px_30px_rgba(33,19,13,0.22)]"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#4A2E18] to-[#21130D]"
      />
      {showImage && (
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
      )}
      {mountVideo && (
        <video
          ref={setVideoRef}
          /* #t makes iOS Safari paint a first frame when there is no poster. */
          src={showImage ? videoUrl : `${videoUrl}#t=0.001`}
          poster={showImage ? reel.thumbnail : undefined}
          muted={muted}
          loop
          playsInline
          disablePictureInPicture
          preload={isCenter ? "auto" : "metadata"}
          aria-hidden="true"
          onPlaying={() => {
            setIsPlaying(true);
            onVideoPlaying();
          }}
          onPause={() => {
            setIsPlaying(false);
            onVideoPaused();
          }}
          onError={() => setVideoFailed(true)}
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
        />
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#21130D]/45 via-transparent to-transparent"
      />
      {/* Click target: side cards come to the front, the centre card opens Instagram. */}
      <button
        type="button"
        aria-label={
          !isCenter
            ? "Bring this reel to the front"
            : pageUrl
              ? "Open this reel on Instagram"
              : !videoUrl
                ? "Video unavailable"
                : isPlaying
                  ? "Pause reel"
                  : "Play reel"
        }
        aria-hidden={Math.abs(offset) > 1.5 ? true : undefined}
        tabIndex={isCenter ? 0 : -1}
        onClick={handleClick}
        className={`absolute inset-0 z-10 block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] ${
          hasAction ? "cursor-pointer" : "cursor-default"
        }`}
      />
      {isCenter && pageUrl ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 z-20 flex items-center gap-1.5 rounded-full bg-[#21130D]/70 px-2.5 py-1.5 font-sans text-[10px] font-semibold tracking-[0.08em] text-[#FCF8F2] backdrop-blur-sm"
        >
          <FaInstagram className="h-3.5 w-3.5" />
          Watch on Instagram
        </span>
      ) : (
        <FaInstagram
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 h-5 w-5 text-[#FCF8F2] drop-shadow"
        />
      )}
      {!isCenter && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#FCF8F2]/70 bg-[#21130D]/40 text-[#FCF8F2] backdrop-blur-sm transition-colors duration-300 group-hover:border-[#C99524] group-hover:bg-[#C99524] group-hover:text-[#21130D]"
        >
          <FiPlay className="ml-0.5 h-4 w-4" />
        </span>
      )}
      {isCenter && !videoUrl && (
        <p className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4 pb-5 text-center font-heading text-lg leading-tight text-[#FCF8F2]">
          Video unavailable here
        </p>
      )}
      {isCenter && videoUrl && (
        <div className="absolute bottom-2.5 left-2.5 z-30 flex gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause reel" : "Play reel"}
            className={controlButtonClass}
          >
            {isPlaying ? <FiPause className="h-4 w-4" /> : <FiPlay className="ml-0.5 h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Unmute reel" : "Mute reel"}
            className={controlButtonClass}
          >
            {muted ? <FiVolumeX className="h-4 w-4" /> : <FiVolume2 className="h-4 w-4" />}
          </button>
        </div>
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
  const [playingId, setPlayingId] = useState(null);
  const [muted, setMuted] = useState(true);
  const [userPausedId, setUserPausedId] = useState(null);
  const videoRefs = useRef([]);
  const reduceMotion = useReducedMotionPreference();
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const drag = useRef({ startX: null, pointerId: null, moved: 0 });
  const blockClickUntil = useRef(0);
  const lastWheel = useRef(0);
  const total = reels.length;
  const activeId = reels[active]?.id ?? null;
  const isPlayingActive = playingId !== null && activeId === playingId;
  const isActivePausedByUser = userPausedId !== null && activeId === userPausedId;
  /* Browsers without IntersectionObserver are treated as always in view. */
  const inView = isVisible || typeof IntersectionObserver === "undefined";

  useEffect(() => {
    let alive = true;
    apiRequest("instagram-reels")
      .then((response) => {
        if (!alive) return;
        setReels(
          (response.data?.reels || []).map((reel) => ({
            id: reel.id,
            thumbnail: reel.thumbnail || null,
            /* The uploaded file. The Instagram page is never a video source. */
            videoUrl: getPlayableVideoUrl(reel.video_url, API_ORIGIN),
            pageUrl: getReelPageUrl(reel.reel_url),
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

  /* A newly centred reel starts muted and playing. */
  const resetPlayback = useCallback(() => {
    setPlayingId(null);
    setUserPausedId(null);
    setMuted(true);
  }, []);

  const go = useCallback(
    (step) => {
      if (total > 1) {
        resetPlayback();
        setActive((current) => (current + step + total) % total);
      }
    },
    [total, resetPlayback],
  );

  /* Only the centre video plays, and only while the section is on screen and the
     tab is in front. The others are paused and rewound. */
  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (!video) return;
      if (index !== active) {
        video.pause();
        if (video.currentTime > 0.01) video.currentTime = 0;
        return;
      }
      video.muted = muted;
      if (inView && !isTabHidden && !isActivePausedByUser) {
        /* Rejected when autoplay is blocked; the play button stays available. */
        video.play()?.catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [active, muted, inView, isTabHidden, isActivePausedByUser, isDragging, reels]);

  useEffect(() => {
    const videos = videoRefs.current;
    return () => videos.forEach((video) => video?.pause());
  }, []);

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
    if (
      total < 2 ||
      reduceMotion ||
      isPaused ||
      isTabHidden ||
      !isVisible ||
      isPlayingActive ||
      isActivePausedByUser
    ) {
      return undefined;
    }
    const timer = setInterval(() => go(1), AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [total, reduceMotion, isPaused, isTabHidden, isVisible, isPlayingActive, isActivePausedByUser, go, active]);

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

  const togglePlay = (id, index) => {
    const video = videoRefs.current[index];
    if (!video) return;
    if (video.paused) {
      setUserPausedId(null);
      video.play()?.catch(() => {});
    } else {
      setUserPausedId(id);
      video.pause();
    }
  };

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
                muted={muted}
                setVideoRef={(node) => {
                  videoRefs.current[index] = node;
                }}
                onSelect={() => {
                  resetPlayback();
                  setActive(index);
                }}
                onTogglePlay={() => togglePlay(reel.id, index)}
                onToggleMute={() => setMuted((current) => !current)}
                onVideoPlaying={() => setPlayingId(reel.id)}
                onVideoPaused={() =>
                  setPlayingId((current) => (current === reel.id ? null : current))
                }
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
