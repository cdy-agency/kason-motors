"use client";

import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Props = {
  title: string;
  images: string[];
  compact?: boolean;
  layout?: "slideshow" | "grid";
};

export default function PromotionFlyerGallery({
  title,
  images,
  compact = false,
  layout = "slideshow",
}: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (layout === "grid" || !isPlaying || images.length < 2) return;

    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % images.length);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [images.length, isPlaying, layout]);

  const showPrevious = () => {
    setActiveIndex((current) => (current - 1 + images.length) % images.length);
  };
  const showNext = () => {
    setActiveIndex((current) => (current + 1) % images.length);
  };

  useEffect(() => {
    if (!lightboxOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowLeft" && images.length > 1) {
        setActiveIndex((current) => (current - 1 + images.length) % images.length);
      }
      if (event.key === "ArrowRight" && images.length > 1) {
        setActiveIndex((current) => (current + 1) % images.length);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, images.length]);

  if (images.length === 0) return null;

  return (
    <div className={compact ? "" : "space-y-3"}>
      {layout === "grid" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => {
                setActiveIndex(index);
                setLightboxOpen(true);
              }}
              aria-label={`View promotion flyer ${index + 1} full size`}
              className="group relative overflow-hidden border border-line/25 bg-[#101210] text-left shadow-md transition duration-300 hover:border-primary-light hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-light"
            >
              <span className="relative block aspect-[3/4]">
                <Image
                  src={image}
                  alt={`${title} flyer ${index + 1}`}
                  fill
                  fetchPriority={index === 0 ? "high" : "auto"}
                  unoptimized
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 560px"
                  className="object-contain transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
                />
              </span>
              <span className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-between bg-black/75 px-4 py-3 text-xs font-semibold text-white backdrop-blur-sm transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0">
                <span>Promotion flyer {index + 1}</span>
                <span className="inline-flex items-center gap-2 text-primary-light">
                  <Maximize2 size={14} />
                  View full size
                </span>
              </span>
            </button>
          ))}
        </div>
      ) : (
      <>
      <div className="relative overflow-hidden border border-line/25 bg-[#101210] shadow-xl shadow-black/20">
        <div
          className={
            compact
              ? "relative h-[min(62vh,38rem)] w-full"
              : "relative aspect-[4/5] min-h-[320px] max-h-[76vh]"
          }
        >
          <div className="absolute inset-0 overflow-hidden">
            <div
              className="flex h-full transition-transform duration-1000 ease-in-out motion-reduce:transition-none"
              style={{ transform: `translateX(-${activeIndex * 100}%)` }}
            >
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={`Enlarge flyer ${index + 1}`}
                  className="relative h-full w-full shrink-0 cursor-zoom-in"
                >
                  <Image
                    src={image}
                    alt={`${title} flyer ${index + 1}`}
                    fill
                    fetchPriority={index === 0 ? "high" : "auto"}
                    unoptimized
                    sizes={
                      compact
                        ? "(max-width: 448px) 100vw, 448px"
                        : "(max-width: 1024px) 100vw, 42vw"
                    }
                    className="object-contain"
                  />
                </button>
              ))}
            </div>
          </div>
          {images.length > 1 ? (
            <div
              role="progressbar"
              aria-label="Promotion flyer slideshow progress"
              aria-valuemin={1}
              aria-valuemax={images.length}
              aria-valuenow={activeIndex + 1}
              className="absolute inset-x-3 top-3 z-10 flex gap-1.5"
            >
              {images.map((image, index) => (
                <span
                  key={`${image}-${index}`}
                  aria-hidden="true"
                  className="h-1 flex-1 overflow-hidden bg-white/40"
                >
                  <span
                    key={`${index}-${activeIndex}`}
                    className={`block h-full origin-left bg-primary-light ${
                      index < activeIndex
                        ? "scale-x-100"
                        : index === activeIndex
                          ? "promotion-slide-progress-fill"
                          : "scale-x-0"
                    }`}
                    style={{
                      animationPlayState:
                        isPlaying && index === activeIndex ? "running" : "paused",
                    }}
                  />
                </span>
              ))}
            </div>
          ) : null}
          {!compact ? (
            <span className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 border border-white/15 bg-black/70 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
              <Maximize2 size={13} />
              View full size
            </span>
          ) : null}
        </div>
        {!compact ? (
          <span className="absolute left-3 top-3 border border-white/15 bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
            Flyer {activeIndex + 1} of {images.length}
          </span>
        ) : null}
        {images.length > 1 && !compact ? (
          <button
            type="button"
            onClick={() => setIsPlaying((playing) => !playing)}
            aria-label={isPlaying ? "Pause flyer slideshow" : "Play flyer slideshow"}
            aria-pressed={isPlaying}
            className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center border border-white/20 bg-black/70 text-white backdrop-blur-sm transition hover:border-primary-light hover:bg-primary"
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          </button>
        ) : null}
        {images.length > 1 ? (
          <>
            <button
              type="button"
              onClick={showPrevious}
              aria-label="Show previous promotion flyer"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-white/20 bg-black/65 text-white backdrop-blur-sm transition hover:border-primary-light hover:bg-primary"
            >
              <ChevronLeft size={21} />
            </button>
            <button
              type="button"
              onClick={showNext}
              aria-label="Show next promotion flyer"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-white/20 bg-black/65 text-white backdrop-blur-sm transition hover:border-primary-light hover:bg-primary"
            >
              <ChevronRight size={21} />
            </button>
          </>
        ) : null}
      </div>

      {images.length > 1 && !compact ? (
        <div
          aria-label="Promotion flyers"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show flyer ${index + 1}`}
              aria-current={activeIndex === index ? "true" : undefined}
              className={`relative w-16 shrink-0 border p-1 transition sm:w-[4.5rem] ${
                activeIndex === index
                  ? "border-primary-light bg-primary/10"
                  : "border-line/25 bg-gray-dark hover:border-primary/50"
              }`}
            >
              <span className="relative block aspect-[3/4] bg-[#101210]">
                <Image
                  src={image}
                  alt=""
                  fill
                  unoptimized
                  sizes="72px"
                  className="object-contain"
                />
              </span>
            </button>
          ))}
        </div>
      ) : null}
      </>
      )}

      {lightboxOpen ? (
        <div
          className="fixed inset-0 z-[120] flex flex-col bg-black/95 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} flyer gallery`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setLightboxOpen(false);
            }
          }}
        >
          <div className="flex items-center justify-between gap-4 pb-3 text-white">
            <p className="min-w-0 truncate text-sm font-semibold sm:text-base">
              {title}
              <span className="ml-2 font-normal text-white/60">
                Flyer {activeIndex + 1} of {images.length}
              </span>
            </p>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close flyer viewer"
              className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/20 text-white transition hover:border-primary-light hover:bg-primary"
            >
              <X size={20} />
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            <Image
              src={images[activeIndex]}
              alt={`${title} flyer ${activeIndex + 1}`}
              fill
              unoptimized
              sizes="100vw"
              className="object-contain"
            />
            {images.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={showPrevious}
                  aria-label="Show previous promotion flyer"
                  className="absolute left-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/20 bg-black/65 text-white transition hover:border-primary-light hover:bg-primary sm:left-4"
                >
                  <ChevronLeft size={23} />
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Show next promotion flyer"
                  className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-white/20 bg-black/65 text-white transition hover:border-primary-light hover:bg-primary sm:right-4"
                >
                  <ChevronRight size={23} />
                </button>
              </>
            ) : null}
          </div>

          {images.length > 1 ? (
            <div className="flex justify-center gap-2 overflow-x-auto pt-3">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Show flyer ${index + 1}`}
                  aria-current={activeIndex === index ? "true" : undefined}
                  className={`relative w-12 shrink-0 border p-0.5 sm:w-14 ${
                    activeIndex === index
                      ? "border-primary-light"
                      : "border-white/20 hover:border-white/60"
                  }`}
                >
                  <span className="relative block aspect-[3/4] bg-black">
                    <Image
                      src={image}
                      alt=""
                      fill
                      unoptimized
                      sizes="56px"
                      className="object-contain"
                    />
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
