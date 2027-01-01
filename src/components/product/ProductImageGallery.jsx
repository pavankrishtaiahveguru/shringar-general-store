"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { isSupportedProductBadge } from "@/utils/productBadge";

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

function isRemoteImage(src) {
  return typeof src === "string" && /^https?:\/\//i.test(src);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getDistance(first, second) {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

function getMidpoint(first, second) {
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
  };
}

export default function ProductImageGallery({
  productName,
  images: requestedImages,
  badge,
}) {
  // A file that fails to load is skipped, never shown as a broken image.
  const [failedImages, setFailedImages] = useState([]);
  const images = requestedImages.filter((image) => !failedImages.includes(image));
  const markFailed = (image) =>
    setFailedImages((current) =>
      current.includes(image) ? current : [...current, image],
    );
  const visibleBadge = isSupportedProductBadge(badge) ? badge : null;
  const [selectedImage, setSelectedImage] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const imageButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const stageRef = useRef(null);
  const zoomedImageRef = useRef(null);
  const imageElementRef = useRef(null);
  const focusRestoreFrameRef = useRef(null);
  const tapRef = useRef(null);
  const lastTouchDoubleTapRef = useRef(0);
  const zoomRef = useRef({ scale: MIN_ZOOM, x: 0, y: 0 });
  const gestureRef = useRef({
    pointers: new Map(),
    start: null,
    moved: false,
    pinching: false,
    pinchStart: null,
  });

  const safeIndex = images.length ? selectedImage % images.length : 0;
  const activeImage = images[safeIndex];

  const applyTransform = useCallback((next, immediate = false) => {
    const scale = clamp(next.scale, MIN_ZOOM, MAX_ZOOM);
    let x = next.x;
    let y = next.y;

    if (scale === MIN_ZOOM) {
      x = 0;
      y = 0;
    } else {
      const stage = stageRef.current;
      const image = imageElementRef.current;
      if (stage) {
        const stageWidth = stage.clientWidth;
        const stageHeight = stage.clientHeight;
        const aspect =
          image?.naturalWidth && image?.naturalHeight
            ? image.naturalWidth / image.naturalHeight
            : stageWidth / stageHeight;
        const baseWidth = Math.min(stageWidth, stageHeight * aspect);
        const baseHeight = Math.min(stageHeight, stageWidth / aspect);
        const maxX = (baseWidth * (scale - 1)) / 2;
        const maxY = (baseHeight * (scale - 1)) / 2;
        x = clamp(x, -maxX, maxX);
        y = clamp(y, -maxY, maxY);
      }
    }

    zoomRef.current = { scale, x, y };
    const surface = zoomedImageRef.current;
    if (surface) {
      surface.style.transition = immediate ? "none" : "";
      surface.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    }
  }, []);

  const resetZoom = (immediate = false) => {
    applyTransform({ scale: MIN_ZOOM, x: 0, y: 0 }, immediate);
  };

  const zoomAroundPoint = useCallback((scale, point) => {
    const stage = stageRef.current;
    const current = zoomRef.current;
    const nextScale = clamp(scale, MIN_ZOOM, MAX_ZOOM);
    if (!stage) {
      applyTransform({ scale: nextScale, x: current.x, y: current.y });
      return;
    }

    const rect = stage.getBoundingClientRect();
    const pointX = point.x - rect.left - rect.width / 2;
    const pointY = point.y - rect.top - rect.height / 2;
    const ratio = nextScale / current.scale;
    applyTransform({
      scale: nextScale,
      x: pointX - (pointX - current.x) * ratio,
      y: pointY - (pointY - current.y) * ratio,
    });
  }, [applyTransform]);

  const zoomBy = (factor) => {
    const current = zoomRef.current;
    const nextScale = clamp(current.scale * factor, MIN_ZOOM, MAX_ZOOM);
    const ratio = nextScale / current.scale;
    applyTransform({
      scale: nextScale,
      x: current.x * ratio,
      y: current.y * ratio,
    });
  };

  const changeImage = (index) => {
    if (!images.length) return;
    const nextIndex = (index + images.length) % images.length;
    setSelectedImage(nextIndex);
    resetZoom(true);
    const gesture = gestureRef.current;
    gesture.pointers.clear();
    gesture.start = null;
    gesture.moved = false;
    gesture.pinching = false;
    gesture.pinchStart = null;
  };

  const showNextImage = () => changeImage(safeIndex + 1);
  const showPreviousImage = () => changeImage(safeIndex - 1);

  useEffect(() => {
    if (!viewerOpen) return undefined;

    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const imageButton = imageButtonRef.current;
    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();

    const focusFrame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(focusFrame);
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
      if (imageButton?.isConnected) {
        focusRestoreFrameRef.current = window.requestAnimationFrame(() => {
          imageButton.focus({ preventScroll: true });
        });
      }
    };
  }, [viewerOpen]);

  useEffect(
    () => () => {
      if (focusRestoreFrameRef.current !== null) {
        window.cancelAnimationFrame(focusRestoreFrameRef.current);
      }
    },
    [],
  );

  const openViewer = () => {
    if (!images.length) return;
    if (focusRestoreFrameRef.current !== null) {
      window.cancelAnimationFrame(focusRestoreFrameRef.current);
      focusRestoreFrameRef.current = null;
    }
    resetZoom(true);
    setViewerOpen(true);
  };

  const toggleDoubleTapZoom = (point) => {
    if (zoomRef.current.scale > MIN_ZOOM) {
      resetZoom();
    } else {
      zoomAroundPoint(2, point);
    }
  };

  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const stage = event.currentTarget;
    stage.setPointerCapture(event.pointerId);
    const gesture = gestureRef.current;
    gesture.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (gesture.pointers.size >= 2) {
      const [first, second] = [...gesture.pointers.values()];
      gesture.pinching = true;
      gesture.moved = true;
      gesture.pinchStart = {
        distance: Math.max(getDistance(first, second), 1),
        midpoint: getMidpoint(first, second),
        ...zoomRef.current,
      };
      if (zoomedImageRef.current) {
        zoomedImageRef.current.style.transition = "none";
      }
      return;
    }

    gesture.moved = false;
    gesture.start = {
      clientX: event.clientX,
      clientY: event.clientY,
      scale: zoomRef.current.scale,
      panX: zoomRef.current.x,
      panY: zoomRef.current.y,
    };
    if (zoomedImageRef.current) {
      zoomedImageRef.current.style.transition = "none";
    }
  };

  const handlePointerMove = (event) => {
    const gesture = gestureRef.current;
    if (!gesture.pointers.has(event.pointerId)) return;
    gesture.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (gesture.pointers.size >= 2 && gesture.pinchStart) {
      const [first, second] = [...gesture.pointers.values()];
      const midpoint = getMidpoint(first, second);
      const scale = clamp(
        gesture.pinchStart.scale *
          (getDistance(first, second) / gesture.pinchStart.distance),
        MIN_ZOOM,
        MAX_ZOOM,
      );
      const stageRect = stageRef.current?.getBoundingClientRect();
      if (!stageRect) return;

      const startX =
        gesture.pinchStart.midpoint.x -
        stageRect.left -
        stageRect.width / 2;
      const startY =
        gesture.pinchStart.midpoint.y -
        stageRect.top -
        stageRect.height / 2;
      const currentX = midpoint.x - stageRect.left - stageRect.width / 2;
      const currentY = midpoint.y - stageRect.top - stageRect.height / 2;
      const contentX = (startX - gesture.pinchStart.x) / gesture.pinchStart.scale;
      const contentY = (startY - gesture.pinchStart.y) / gesture.pinchStart.scale;

      gesture.moved = true;
      applyTransform({
        scale,
        x: currentX - scale * contentX,
        y: currentY - scale * contentY,
      }, true);
      return;
    }

    const pointer = gesture.pointers.get(event.pointerId);
    if (gesture.pinching) {
      gesture.pinching = false;
      gesture.pinchStart = null;
      gesture.start = {
        clientX: pointer.x,
        clientY: pointer.y,
        scale: zoomRef.current.scale,
        panX: zoomRef.current.x,
        panY: zoomRef.current.y,
      };
      gesture.moved = true;
    }

    if (!gesture.start) return;
    const deltaX = pointer.x - gesture.start.clientX;
    const deltaY = pointer.y - gesture.start.clientY;
    if (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8) gesture.moved = true;

    if (gesture.start.scale > MIN_ZOOM) {
      applyTransform({
        scale: gesture.start.scale,
        x: gesture.start.panX + deltaX,
        y: gesture.start.panY + deltaY,
      }, true);
    }
  };

  const finishPointer = (event, cancelled = false) => {
    const gesture = gestureRef.current;
    const pointer = gesture.pointers.get(event.pointerId);
    if (!pointer) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;

    const start = gesture.start;
    const wasPinching = gesture.pinching;
    gesture.pointers.delete(event.pointerId);

    if (gesture.pointers.size) {
      if (wasPinching) {
        const remaining = [...gesture.pointers.values()][0];
        gesture.pinching = false;
        gesture.pinchStart = null;
        gesture.start = {
          clientX: remaining.x,
          clientY: remaining.y,
          scale: zoomRef.current.scale,
          panX: zoomRef.current.x,
          panY: zoomRef.current.y,
        };
        gesture.moved = true;
      }
      return;
    }

    gesture.pinching = false;
    gesture.pinchStart = null;
    if (zoomedImageRef.current) zoomedImageRef.current.style.transition = "";

    if (!cancelled && start && !wasPinching) {
      const deltaX = event.clientX - start.clientX;
      const deltaY = event.clientY - start.clientY;

      if (
        start.scale <= MIN_ZOOM &&
        gesture.moved &&
        Math.abs(deltaX) > 50 &&
        Math.abs(deltaX) > Math.abs(deltaY) * 1.25
      ) {
        if (deltaX < 0) showNextImage();
        else showPreviousImage();
      } else if (
        event.pointerType === "touch" &&
        !gesture.moved &&
        start.scale <= MIN_ZOOM
      ) {
        const now = Date.now();
        const previousTap = tapRef.current;
        if (
          previousTap &&
          now - previousTap.time < 320 &&
          getDistance(previousTap, { x: event.clientX, y: event.clientY }) < 28
        ) {
          tapRef.current = null;
          lastTouchDoubleTapRef.current = now;
          toggleDoubleTapZoom({ x: event.clientX, y: event.clientY });
        } else {
          tapRef.current = { x: event.clientX, y: event.clientY, time: now };
        }
      }
    }

    gesture.start = null;
    gesture.moved = false;
  };

  const handleDoubleClick = (event) => {
    event.preventDefault();
    if (Date.now() - lastTouchDoubleTapRef.current < 500) return;
    toggleDoubleTapZoom({ x: event.clientX, y: event.clientY });
  };

  useEffect(() => {
    if (!viewerOpen || !stageRef.current) return undefined;

    const stage = stageRef.current;
    const handleWheel = (event) => {
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0015);
      zoomAroundPoint(zoomRef.current.scale * factor, {
        x: event.clientX,
        y: event.clientY,
      });
    };

    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [viewerOpen, zoomAroundPoint]);

  const handleViewerKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setViewerOpen(false);
    } else if (event.key === "ArrowLeft" && images.length > 1) {
      event.preventDefault();
      showPreviousImage();
    } else if (event.key === "ArrowRight" && images.length > 1) {
      event.preventDefault();
      showNextImage();
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomBy(1.25);
    } else if (event.key === "-") {
      event.preventDefault();
      zoomBy(1 / 1.25);
    } else if (event.key === "0") {
      event.preventDefault();
      resetZoom();
    }
  };

  if (!images.length) {
    return (
      <div className="relative aspect-square overflow-hidden rounded-feature bg-[#F5EBDD] shadow-[0_6px_18px_rgba(80,48,16,0.08)]">
        <div
          role="img"
          aria-label={`${productName} image is not available`}
          className="absolute inset-0 flex items-center justify-center px-6 text-center font-sans text-sm text-[#9A8B7E]"
        >
          Image not available
        </div>
        {visibleBadge && (
          <span className="absolute left-3 top-3 rounded-full bg-[#21130D] px-3 py-1.5 font-sans text-[7px] font-bold tracking-[0.16em] text-[#F5EBDD] sm:left-4 sm:top-4 sm:text-[8px]">
            {visibleBadge}
          </span>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-feature bg-[#F5EBDD] shadow-[0_6px_18px_rgba(80,48,16,0.08)]">
        <div className="group relative aspect-square">
          <button
            ref={imageButtonRef}
            type="button"
            onClick={openViewer}
            aria-label={`Open ${productName} image ${safeIndex + 1} in full-screen viewer`}
            className="absolute inset-0 block h-full w-full focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]"
          >
            <Image
              src={activeImage}
              onError={() => markFailed(activeImage)}
              alt={productName}
              fill
              priority
              unoptimized={isRemoteImage(activeImage)}
              sizes="(max-width: 1024px) 80vw, 400px"
              className="object-contain object-center transition-transform duration-300 group-hover:scale-[1.015] motion-reduce:transition-none"
            />
            <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#FCF8F2]/90 text-[#21130D] shadow-sm transition-colors group-hover:bg-[#C99524]">
              <Maximize2 aria-hidden="true" className="h-4 w-4" />
            </span>
          </button>

          {visibleBadge && (
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#21130D] px-3 py-1.5 font-sans text-[7px] font-bold tracking-[0.16em] text-[#F5EBDD] sm:left-4 sm:top-4 sm:text-[8px]">
              {visibleBadge}
            </span>
          )}

          {images.length > 1 && (
            <>
              <span
                aria-live="polite"
                className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#21130D]/80 px-2.5 py-1.5 font-sans text-[8px] font-semibold tracking-[0.12em] text-[#F5EBDD]"
              >
                {safeIndex + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={showPreviousImage}
                aria-label="Previous product image"
                className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#FCF8F2]/90 text-[#21130D] transition-colors hover:bg-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] sm:left-4"
              >
                <ChevronLeft aria-hidden="true" className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={showNextImage}
                aria-label="Next product image"
                className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-[#FCF8F2]/90 text-[#21130D] transition-colors hover:bg-[#C99524] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] sm:right-4"
              >
                <ChevronRight aria-hidden="true" className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </div>

      {images.length > 1 && (
        <>
          <div className="mt-3 flex items-center justify-center">
            <div className="flex max-w-full gap-2 overflow-x-auto scrollbar-none">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => changeImage(index)}
                  aria-label={`View product image ${index + 1}`}
                  aria-pressed={safeIndex === index}
                  className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-control border focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] ${
                    safeIndex === index
                      ? "border-2 border-[#C99524]"
                      : "border border-[#E5D8C8] hover:border-[#C99524]/60"
                  }`}
                >
                  <Image
                    src={image}
                    onError={() => markFailed(image)}
                    alt={`${productName} image ${index + 1}`}
                    fill
                    unoptimized={isRemoteImage(image)}
                    sizes="56px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 flex justify-center gap-1.5">
            {images.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => changeImage(index)}
                aria-label={`View image ${index + 1}`}
                aria-pressed={safeIndex === index}
                className={`h-1 rounded-full transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524] motion-reduce:transition-none ${
                  safeIndex === index
                    ? "w-5 bg-[#C99524]"
                    : "w-1.5 bg-[#C9B9AA]"
                }`}
              />
            ))}
          </div>
        </>
      )}

      {viewerOpen && (
        <dialog
          ref={dialogRef}
          aria-label={`${productName} product image viewer`}
          onCancel={(event) => {
            event.preventDefault();
            setViewerOpen(false);
          }}
          onKeyDown={handleViewerKeyDown}
          className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-[#100C0A]/95 p-0 text-white backdrop:bg-[#100C0A]/95"
        >
          <div className="flex h-full w-full flex-col">
            <header className="z-20 flex shrink-0 items-center justify-between px-4 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:px-6">
              <p
                aria-live="polite"
                className="font-sans text-sm font-medium tracking-wide text-white/85"
              >
                {safeIndex + 1} / {images.length}
              </p>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setViewerOpen(false)}
                aria-label="Close image viewer"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7B83E]"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </header>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-14 sm:px-20">
              <div
                ref={stageRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={(event) => finishPointer(event)}
                onPointerCancel={(event) => finishPointer(event, true)}
                onLostPointerCapture={(event) => finishPointer(event, true)}
                onDoubleClick={handleDoubleClick}
                className="relative h-full w-full max-w-[min(100%,1200px)] touch-none select-none overflow-hidden"
              >
                <div
                  ref={zoomedImageRef}
                  className="absolute inset-0 will-change-transform"
                  style={{ transform: "translate3d(0, 0, 0) scale(1)" }}
                >
                  <Image
                    ref={imageElementRef}
                    src={activeImage}
                    alt={productName}
                    fill
                    priority
                    draggable={false}
                    unoptimized={isRemoteImage(activeImage)}
                    sizes="100vw"
                    className="pointer-events-none object-contain"
                  />
                </div>
              </div>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPreviousImage}
                    aria-label="Previous product image"
                    className="absolute left-1 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7B83E] sm:left-5 sm:h-12 sm:w-12"
                  >
                    <ChevronLeft aria-hidden="true" className="h-6 w-6" />
                  </button>
                  <button
                    type="button"
                    onClick={showNextImage}
                    aria-label="Next product image"
                    className="absolute right-1 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7B83E] sm:right-5 sm:h-12 sm:w-12"
                  >
                    <ChevronRight aria-hidden="true" className="h-6 w-6" />
                  </button>
                </>
              )}
            </div>

            <footer className="z-20 flex shrink-0 justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3">
              <div className="flex items-center gap-2 rounded-full bg-white/10 p-1.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => zoomBy(1 / 1.25)}
                  aria-label="Zoom out"
                  className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7B83E]"
                >
                  <ZoomOut aria-hidden="true" className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => resetZoom()}
                  aria-label="Reset zoom"
                  className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7B83E]"
                >
                  <RotateCcw aria-hidden="true" className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => zoomBy(1.25)}
                  aria-label="Zoom in"
                  className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E7B83E]"
                >
                  <ZoomIn aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>
            </footer>
          </div>
        </dialog>
      )}
    </>
  );
}
