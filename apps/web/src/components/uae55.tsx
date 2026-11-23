"use client";

import { HEADER_PILL } from "@/lib/chrome";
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
  // The same pill as the rest of the map header; only the play disc is gold.
  const base = `inline-flex shrink-0 max-[359px]:hidden align-middle font-sans tracking-normal ps-1.5 sm:ps-2.5 ${HEADER_PILL}`;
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
      className={`${base} group pe-1 sm:pe-1.5`}
    >
      <Flag className="h-2.5 w-5" />
      {/* Phones: the flag already says which country, so the number alone keeps the wordmark whole. */}
      <span className="max-sm:hidden">{copy.badge}</span>
      <span aria-hidden className="sm:hidden">55</span>
      {/* The play disc says "press me": the jubilee film is the first thing to try here. */}
      <span className="grid size-5 place-items-center rounded-none bg-sand sm:size-6 text-ink shadow-[0_0_14px_rgba(255,255,255,0.45)] transition group-hover:brightness-110">
        <PlayIcon size={10} />
      </span>
    </button>
  );
}
