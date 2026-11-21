"use client";

import { uae55Copy, useUae55 } from "@/lib/uae55";
import { PlayIcon } from "./icons";
import { useI18n } from "./language";

/** The UAE flag, drawn rather than an emoji (Windows shows 🇦🇪 as two letters). Never mirrored. */
function Flag({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 6" aria-hidden className={`shrink-0 rounded-[1.5px] ${className}`}>
      <rect width="12" height="2" y="0" fill="#00732f" />
      <rect width="12" height="2" y="2" fill="#ffffff" />
      <rect width="12" height="2" y="4" fill="#000000" />
      <rect width="3" height="6" fill="#ff0000" />
    </svg>
  );
}

/**
 * "UAE 55" beside the wordmark while the jubilee lasts. With `onWatch` it is a button that plays
 * every winter from the first one ("55 years, and a city rose from the sand"); without, a label.
 */
export function Uae55Badge({ onWatch }: { onWatch?: () => void }) {
  const { locale } = useI18n();
  if (!useUae55()) return null;
  const copy = uae55Copy(locale);
  const base =
    "inline-flex shrink-0 items-center gap-1.5 max-[359px]:hidden rounded-full border border-sand/50 bg-ink/70 py-1 ps-1.5 pe-2 align-middle font-sans text-[11px] font-medium leading-none tracking-normal text-sand backdrop-blur-md sm:text-xs";
  if (!onWatch) {
    return (
      <span className={base} title={copy.line}>
        <Flag className="h-2.5 w-5" />
        {copy.badge}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onWatch}
      title={copy.line}
      aria-label={`${copy.show}: ${copy.line}`}
      className={`${base} group pe-1 transition hover:border-sand hover:bg-sand/15`}
    >
      <Flag className="h-2.5 w-5" />
      {/* Phones: the flag already says which country, so the number alone keeps the wordmark whole. */}
      <span className="max-sm:hidden">{copy.badge}</span>
      <span aria-hidden className="sm:hidden">55</span>
      {/* The play disc says "press me": the jubilee film is the first thing to try here. */}
      <span className="grid size-5 place-items-center rounded-full bg-sand text-ink shadow-[0_0_14px_rgba(211,185,138,0.45)] transition group-hover:brightness-110 sm:size-6">
        <PlayIcon size={10} />
      </span>
    </button>
  );
}
