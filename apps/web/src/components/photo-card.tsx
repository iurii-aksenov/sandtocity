"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { photoThumb, photoYears, titleWithYears, yearColor, type ArchivePhoto } from "@/lib/archive";
import { photoCopy } from "@/lib/photo-copy";
import { ChevronIcon, CloseIcon, ExpandIcon } from "./icons";
import { useI18n } from "./language";

type Props = {
  photo: ArchivePhoto;
  onClose: () => void;
  /** Pixels the bottom panel covers, so the card sits above it. */
  bottom: number;
  /** Pixels at the top the card must leave free (header and the map's old-layer button). */
  top?: number;
  /** The nearest satellite winter of the place in the photo; opens Swipe there. */
  space?: { year: number; onShow: () => void } | null;
  /** Other photos of the same spot, nearest first (PastVu's "nearby images"). */
  nearby?: ArchivePhoto[];
  onPick?: (id: string) => void;
  /**
   * On the Swipe screen: a small card on the "now" side that leaves the old winter visible.
   * Tapping the thumbnail opens the full card.
   */
  compact?: boolean;
  /** Back to the photo list in the left column (the card and the list share it). */
  onList?: { label: string; onClick: () => void };
};

export default function PhotoCard({ photo, onClose, bottom, top = 0, space, nearby = [], onPick, compact = false, onList }: Props) {
  const { locale, t } = useI18n();
  const copy = photoCopy(locale, photo.id);
  const title = copy?.title ?? photo.title;
  const note = copy?.note ?? photo.note;
  // Expanded per photo: a new photo opens small again.
  const [expandedId, setExpandedId] = useState<string | null>(null);
  // Full-screen photo, per photo: picking another photo closes it.
  const [fullId, setFullId] = useState<string | null>(null);
  const full = fullId === photo.id;
  const small = compact && expandedId !== photo.id;
  const place = compact
    ? // Physically right in every language: the Swipe map always has the old winter on the left.
      "left-3 right-3 mx-auto max-w-md sm:left-auto sm:right-6 sm:mx-0 sm:w-[22rem]"
    : // The left column, the same box as the places and photo lists.
      "start-3 end-3 mx-auto max-w-md sm:start-5 sm:end-auto sm:mx-0";
  const room = { bottom, ["--card-room" as string]: `calc(100dvh - ${bottom + top}px)` };

  if (small) {
    return (
      <aside
        className={`pointer-events-auto absolute z-30 max-h-[min(42dvh,var(--card-room))] overflow-auto rounded-2xl border border-white/15 bg-ink/92 p-2.5 shadow-2xl backdrop-blur-xl ${place}`}
        style={room}
      >
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setExpandedId(photo.id)}
            aria-label={t.openPhoto}
            className="relative h-[4.5rem] w-24 shrink-0 overflow-hidden rounded-xl bg-black"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoThumb(photo)} alt={title} className="h-full w-full object-cover" />
            <span dir="ltr" className="absolute bottom-1 start-1 rounded-full bg-sand px-1.5 py-0.5 font-num text-[10px] font-medium text-ink">
              {photoYears(photo)}
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-2">
              <h2 className="line-clamp-2 min-w-0 flex-1 font-display text-[15px] leading-snug text-sand">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                className="-me-1 -mt-1 grid size-7 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
                aria-label={t.close}
              >
                <CloseIcon size={14} />
              </button>
            </div>
            <p className="mt-0.5 line-clamp-2 text-xs text-white/60">{note}</p>
            <button type="button" onClick={() => setExpandedId(photo.id)} className="mt-1 text-[11px] text-gulf underline underline-offset-2 hover:text-sand">
              {t.openPhoto}
            </button>
          </div>
        </div>
        {nearby.length > 0 && onPick && (
          <div className="mt-2 flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {nearby.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPick(p.id)}
                aria-label={titleWithYears(photoCopy(locale, p.id)?.title ?? p.title, p, ", ", true)}
                className="relative shrink-0 overflow-hidden rounded-md border-2 hover:opacity-90"
                style={{ borderColor: yearColor(p.year) }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoThumb(p)} alt="" className="h-8 w-11 object-cover" />
              </button>
            ))}
          </div>
        )}
      </aside>
    );
  }

  const fromLabel = copy?.from ?? photo.shotFrom.label;
  const atLabel = copy?.at ?? photo.subject.label;
  const sourceLabel =
    photo.kind === "video" ? t.watch : photo.sourcePage.includes("commons.wikimedia.org") ? t.source : t.openOriginal;

  return (
    <aside
      data-photo-card
      className={`pointer-events-auto absolute z-30 flex max-h-[min(60dvh,var(--card-room))] flex-col overflow-hidden rounded-2xl border border-white/15 bg-ink/92 shadow-2xl backdrop-blur-xl sm:max-h-[min(70dvh,var(--card-room))] sm:w-[24rem] ${place}`}
      style={room}
    >
      {/* A short picture so the text, the actions and "Nearby" fit without scrolling. */}
      <div className="relative h-[clamp(6.5rem,18dvh,12rem)] shrink-0 bg-black">
        <button
          type="button"
          onClick={() => setFullId(photo.id)}
          aria-label={t.fullScreen}
          className="block h-full w-full cursor-zoom-in"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.src} alt={title} className="h-full w-full object-cover" />
        </button>
        <button
          type="button"
          onClick={() => setFullId(photo.id)}
          className="absolute bottom-2 end-2 grid size-8 place-items-center rounded-full bg-ink/70 text-white hover:bg-ink"
          aria-label={t.fullScreen}
          title={t.fullScreen}
        >
          <ExpandIcon size={15} />
        </button>
        {onList && (
          <button
            type="button"
            onClick={onList.onClick}
            title={t.photoListShow}
            className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink/75 py-1.5 ps-2 pe-3 caps text-white backdrop-blur-md hover:bg-ink"
          >
            <ChevronIcon size={14} className="rotate-90 rtl:-rotate-90" />
            {onList.label}
          </button>
        )}
        <div className="absolute end-2 top-2 flex gap-1.5">
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-full bg-ink/70 text-sm text-white hover:bg-ink"
            aria-label={t.close}
          >
            <CloseIcon size={15} />
          </button>
        </div>
        <div className="absolute bottom-2 start-2 flex gap-1.5">
          <span dir="ltr" className="rounded-full bg-sand px-2.5 py-1 font-num text-[11px] font-medium text-ink">
            {photoYears(photo)}
          </span>
          {photo.kind === "video" && (
            <span className="rounded-full bg-ink/80 px-2.5 py-1 font-num text-[11px] text-sand">
              {t.video}
            </span>
          )}
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3.5">
        <h2 className="font-display text-[17px] leading-snug text-sand">{title}</h2>
        <p className="text-[13px] leading-snug text-white/70">{note}</p>
        {/* Camera → subject in one line, the same as the dashed line on the map. */}
        <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-white/80">
          <span className="sr-only">{t.shotFrom}</span>
          <span>{fromLabel}</span>
          {/* The legend of the map's dashed line: camera → subject. */}
          <span aria-hidden title={t.dashed} className="inline-block w-5 border-t-2 border-dashed border-sand/80" />
          <span className="sr-only">{t.lookingAt}</span>
          <span>{atLabel}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {space && (
            <button
              type="button"
              onClick={space.onShow}
              className="rounded-full border border-gulf/40 bg-gulf/10 px-3 py-1.5 caps text-gulf hover:bg-gulf/20"
            >
              {t.fromSpace(space.year)}
            </button>
          )}
          <a
            href={photo.sourcePage}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-white/15 px-3 py-1.5 caps text-white/80 hover:bg-white/10 hover:text-white"
          >
            {sourceLabel} ↗
          </a>
        </div>
        {nearby.length > 0 && onPick && (
          <div>
            <p className="mb-1 caps text-white/45">{t.nearby}</p>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {nearby.map((p) => {
                const name = photoCopy(locale, p.id)?.title ?? p.title;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onPick(p.id)}
                    title={name}
                    aria-label={titleWithYears(name, p, ", ", true)}
                    className="relative shrink-0 overflow-hidden rounded-lg border-2 hover:opacity-90"
                    style={{ borderColor: yearColor(p.year) }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoThumb(p)} alt="" className="h-11 w-[3.75rem] object-cover" />
                    <span dir="ltr" className="absolute inset-x-0 bottom-0 bg-ink/75 text-center font-num text-[9px] text-sand">
                      {photoYears(p)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <p className="text-[11px] leading-snug text-white/45">
          {t.credit}: {photo.credit} · {photo.license}
        </p>
      </div>
      {full && <PhotoFull src={photo.src} alt={title} closeLabel={t.close} onClose={() => setFullId(null)} />}
    </aside>
  );
}

/**
 * The photo over the whole screen. Portaled to <body>: the card's backdrop-blur
 * would otherwise trap a fixed overlay inside the card.
 */
function PhotoFull({ src, alt, closeLabel, onClose }: { src: string; alt: string; closeLabel: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center bg-black/95 p-3 sm:p-8"
    >
      {/* Flex, not grid: in an auto grid row h-full took the photo's own height and pushed it off the bottom. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="max-h-full max-w-full object-contain" />
      <button
        type="button"
        onClick={onClose}
        autoFocus
        // Always white on the black viewer, whatever the theme.
        className="absolute end-3 top-3 grid size-10 place-items-center rounded-full bg-[#ffffff1a] text-[#fff] hover:bg-[#ffffff33]"
        aria-label={closeLabel}
      >
        <CloseIcon size={18} />
      </button>
    </div>,
    document.body,
  );
}
