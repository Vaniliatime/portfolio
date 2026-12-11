"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface GalleryProps {
  /**
   * One group per heading. A project with nothing to separate passes a single
   * group with no label, which renders exactly as the old flat strip did.
   */
  groups: { label?: string; images: string[]; tab?: string }[];
  title: string;
  closeLabel: string;
  previousLabel: string;
  nextLabel: string;
  /** Screenshots need a landscape thumbnail; artwork suits a square one. */
  aspect?: "square" | "wide";
}

export function Gallery({
  groups,
  title,
  closeLabel,
  previousLabel,
  nextLabel,
  aspect = "square",
}: GalleryProps) {
  const [openAt, setOpenAt] = useState<number | null>(null);

  /*
   * Tabs, when the groups name at least two: a project that is two apps
   * shows one at a time. A group without a tab belongs to every tab.
   */
  const tabs = [...new Set(groups.flatMap((group) => (group.tab ? [group.tab] : [])))];
  const [tab, setTab] = useState(0);
  const shown = tabs.length > 1 ? groups.filter((group) => !group.tab || group.tab === tabs[tab]) : groups;

  /*
   * The lightbox works across the whole set rather than within a group: paging
   * that stopped at a heading would be a strange thing to explain, so the
   * groups are a heading over the thumbnails and nothing more. Each thumbnail
   * carries its position in the flattened list. With tabs, the set is the
   * open tab's.
   */
  const images = shown.flatMap((group) => group.images);

  /*
   * Fitted, a picture is shown at its own size or smaller, never stretched,
   * and never past the screen. A tall one (a full-page capture) fitted to the
   * height is a thin strip, so a click opens it at full width to scroll.
   * Both are kept by source, so paging to another picture starts it fitted.
   */
  const [zoomedSrc, setZoomedSrc] = useState<string | null>(null);
  const [zoomableSrc, setZoomableSrc] = useState<string | null>(null);
  const current = openAt === null ? null : images[openAt];
  const zoomed = current !== null && zoomedSrc === current;
  const canZoom = current !== null && zoomableSrc === current;

  /* Worth it only when the picture would grow by a quarter or more at full width. */
  const heightBound = (img: HTMLImageElement) => {
    const box = img.parentElement;
    if (!box) return false;
    const style = getComputedStyle(box);
    const room = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return img.clientWidth * 1.25 < Math.min(img.naturalWidth, room);
  };
  /* Measured on load and again on hover: a picture from the cache can load before its layout settles. */
  const measure = (img: HTMLImageElement, src: string) => {
    if (heightBound(img)) setZoomableSrc(src);
  };

  let cursor = -1;

  const step = useCallback(
    (delta: number) => setOpenAt((i) => (i === null ? i : (i + delta + images.length) % images.length)),
    [images.length],
  );

  useEffect(() => {
    if (openAt === null) {
      setZoomedSrc(null);
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenAt(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [openAt, step]);

  return (
    <>
      {tabs.length > 1 && (
        <div
          role="tablist"
          aria-label={title}
          className="mb-8 inline-flex flex-wrap gap-1 rounded-full border border-line bg-surface p-1.5 shadow-card"
        >
          {tabs.map((name, i) => {
            const selected = i === tab;
            return (
              <button
                key={name}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setTab(i)}
                className={cn(
                  "relative rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  selected ? "text-accent-ink" : "text-ink-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="gallery-tab-pill"
                    className="absolute inset-0 rounded-full bg-accent shadow-lift"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{name}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-10" role={tabs.length > 1 ? "tabpanel" : undefined}>
        {shown.map((group, g) => (
          <section key={`${group.tab ?? ""}:${group.label ?? g}`}>
            {group.label && (
              <h3 className="mb-4 flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.14em] text-accent">
                {group.label}
                <span aria-hidden className="h-px flex-1 bg-accent/25" />
              </h3>
            )}

            <ul
              className={cn(
                "grid gap-4",
                aspect === "wide" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-2 md:grid-cols-4",
              )}
            >
              {group.images.map((src) => {
                cursor += 1;
                const at = cursor;

                return (
                  <li key={src}>
                    <button
                      type="button"
                      onClick={() => setOpenAt(at)}
                      className={cn(
                        "group relative block w-full overflow-hidden rounded-xl border border-line bg-surface-2",
                        aspect === "wide" ? "aspect-[16/11]" : "aspect-square",
                      )}
                    >
                      <Image
                        src={src}
                        alt={`${title} · ${at + 1}`}
                        fill
                        sizes={
                          aspect === "wide"
                            ? "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                            : "(min-width: 768px) 25vw, 50vw"
                        }
                        className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <AnimatePresence>
        {openAt !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpenAt(null)}
            className="fixed inset-0 z-[100] grid place-items-center bg-black/85 backdrop-blur-sm"
          >
            <button
              type="button"
              aria-label={closeLabel}
              onClick={() => setOpenAt(null)}
              className="absolute right-5 top-5 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={previousLabel}
                  onClick={(e) => {
                    e.stopPropagation();
                    step(-1);
                  }}
                  className="absolute left-3 top-1/2 z-10 grid -translate-y-1/2 h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 md:left-8"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  aria-label={nextLabel}
                  onClick={(e) => {
                    e.stopPropagation();
                    step(1);
                  }}
                  className="absolute right-3 top-1/2 z-10 grid -translate-y-1/2 h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 md:right-8"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}

            <motion.div
              key={openAt}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22 }}
              className={cn(
                "flex w-full items-start justify-center px-4 md:px-24",
                /* Zoomed, this is the scrolling layer; a click beside the picture still closes. */
                zoomed ? "absolute inset-0 overflow-y-auto py-20" : "pointer-events-none",
              )}
            >
              <Image
                src={images[openAt]}
                alt={`${title} · ${openAt + 1}`}
                width={0}
                height={0}
                sizes="100vw"
                onLoad={(e) => measure(e.currentTarget, images[openAt])}
                onMouseEnter={(e) => measure(e.currentTarget, images[openAt])}
                onClick={(e) => {
                  e.stopPropagation();
                  if (zoomed) setZoomedSrc(null);
                  else if (heightBound(e.currentTarget)) setZoomedSrc(images[openAt]);
                }}
                className={cn(
                  "pointer-events-auto h-auto w-auto max-w-full rounded-lg shadow-2xl",
                  zoomed ? "cursor-zoom-out" : "max-h-[calc(100dvh-8rem)] object-contain",
                  !zoomed && canZoom && "cursor-zoom-in",
                )}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
