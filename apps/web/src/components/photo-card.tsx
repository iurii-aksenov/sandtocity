"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { photoMedium, photoThumb, titleWithYears, type ArchivePhoto } from "@/lib/archive";
import { PHOTO_CARD_ROW } from "@/lib/chrome";
import { dirFor } from "@/lib/locale";
import { photoCopy } from "@/lib/photo-copy";
import { ChevronIcon, CloseIcon, ExpandIcon } from "./icons";
import { useI18n } from "./language";
import PhotoLicense from "./photo-license";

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
};

/**
 * On phones the card is one row, so the map above it shows where the photo was taken and which way it
 * looks; a tap opens it whole, and it stays open from photo to photo until it is folded or closed.
 * Wide screens have the room beside the map: always whole.
 */
export default function PhotoCard({ photo, onClose, bottom, top = 0, space, nearby = [], onPick }: Props) {
  const { locale, t } = useI18n();
  const copy = photoCopy(locale, photo.id);
  const title = copy?.title ?? photo.title;
  const note = copy?.note ?? photo.note;
  // Full-screen photo, per photo: picking another photo closes it.
  const [fullId, setFullId] = useState<string | null>(null);
  const full = fullId === photo.id;
  const [open, setOpen] = useState(false);
  const whole = open ? "" : "max-sm:hidden";
  // The left column, the same box as the places and photo lists.
  const place = "start-3 end-3 mx-auto max-w-md sm:start-5 sm:end-auto sm:mx-0";
  const room = { bottom, ["--card-room" as string]: `calc(100dvh - ${bottom + top}px)` };

  const fromLabel = copy?.from ?? photo.shotFrom.label;
  const atLabel = copy?.at ?? photo.subject.label;
  const sourceLabel =
    photo.kind === "video" ? t.watch : photo.sourcePage.includes("commons.wikimedia.org") ? t.source : t.openOriginal;

  return (
    <aside
      data-photo-card
      className={`pointer-events-auto absolute z-30 flex max-h-[min(60dvh,var(--card-room))] flex-col overflow-hidden border border-white/12 bg-ink shadow-[0_18px_48px_rgba(0,0,0,0.3)] sm:max-h-[min(70dvh,var(--card-room))] sm:w-[24rem] ${place}`}
      style={room}
    >
      {!open && (
        <div className="relative flex sm:hidden" style={{ minHeight: PHOTO_CARD_ROW - 2 }}>
          <button
            type="button"
            onClick={() => setFullId(photo.id)}
            aria-label={t.fullScreen}
            className="relative w-27 shrink-0 cursor-zoom-in bg-black"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoMedium(photo)} alt="" className="absolute inset-0 size-full object-cover" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={false}
            className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-2 ps-3 pe-11 text-start"
          >
            <span className="line-clamp-2 font-display text-[17px] leading-tight text-sand">
              {titleWithYears(title, photo, " · ", dirFor(locale) === "rtl")}
            </span>
            {/* The legend of the map's dashed line: what it leads to. */}
            <span className="flex items-center gap-1.5 text-xs text-white/70">
              <span aria-hidden className="w-5 shrink-0 border-t-2 border-dashed border-sand/80" />
              <span className="sr-only">{t.lookingAt}</span>
              <span className="truncate">{atLabel}</span>
            </span>
            <ChevronIcon size={15} className="absolute end-3.5 bottom-3 rotate-180 text-white/70" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="absolute end-0 top-0 grid size-11 place-items-center text-white/70 hover:text-white"
            aria-label={t.close}
          >
            <CloseIcon size={15} />
          </button>
        </div>
      )}
      {/* A short picture so the text, the actions and "Nearby" fit without scrolling. */}
      <div className={`relative h-[clamp(6.5rem,18dvh,12rem)] shrink-0 bg-black ${whole}`}>
        <button
          type="button"
          onClick={() => setFullId(photo.id)}
          aria-label={t.fullScreen}
          className="block h-full w-full cursor-zoom-in"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.src}
            alt={title}
            // Not loaded while the card is folded.
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </button>
        <button
          type="button"
          onClick={() => setFullId(photo.id)}
          className="absolute bottom-2 end-2 grid size-8 place-items-center rounded-none bg-ink text-white hover:bg-ink"
          aria-label={t.fullScreen}
          title={t.fullScreen}
        >
          <ExpandIcon size={15} />
        </button>
        <div className="absolute end-2 top-2 flex gap-1.5">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="grid size-8 place-items-center rounded-none bg-ink text-white sm:hidden"
            aria-label={title}
            aria-expanded
          >
            <ChevronIcon size={15} />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-none bg-ink text-sm text-white hover:bg-ink"
            aria-label={t.close}
          >
            <CloseIcon size={15} />
          </button>
        </div>
        {photo.kind === "video" && (
          <span className="absolute bottom-0 start-0 bg-black/70 px-1.5 py-0.5 font-num text-[11px] text-[#fff]">{t.video}</span>
        )}
      </div>
      <div className={`min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4 ${whole}`}>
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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {space && (
            <button
              type="button"
              onClick={() => {
                // The answer is on the map.
                setOpen(false);
                space.onShow();
              }}
              className="bg-sand px-3 py-2 caps text-ink transition hover:opacity-85"
            >
              {t.fromSpace(space.year)}
            </button>
          )}
          <a
            href={photo.sourcePage}
            target="_blank"
            rel="noreferrer"
            className="caps text-white/60 underline-offset-4 transition hover:text-white hover:underline"
          >
            {sourceLabel} ↗
          </a>
        </div>
        {nearby.length > 0 && onPick && (
          <div>
            <p className="mb-1.5 caps text-white/60">{t.nearby}</p>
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
                    className="relative shrink-0 transition hover:opacity-80"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoThumb(p)} alt="" className="size-14 object-cover" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <p className="text-[11px] leading-snug text-white/60">
          {t.credit}: {photo.credit} · <PhotoLicense photo={photo} className="underline decoration-white/40 underline-offset-2 hover:decoration-white" />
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
        className="absolute end-3 top-3 grid size-10 place-items-center rounded-none bg-[#ffffff1a] text-[#fff] hover:bg-[#ffffff33]"
        aria-label={closeLabel}
      >
        <CloseIcon size={18} />
      </button>
    </div>,
    document.body,
  );
}
