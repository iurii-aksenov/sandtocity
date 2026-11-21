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
    "inline-flex shrink-0 items-center gap-1 max-[359px]:hidden rounded-full border border-sand/35 bg-ink/60 py-0.5 ps-1 pe-1.5 align-middle font-sans text-[10px] font-medium leading-none tracking-normal text-sand";
  if (!onWatch) {
    return (
      <span className={base} title={copy.line}>
        <Flag className="h-2 w-4" />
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
      className={`${base} group transition hover:border-sand/70 hover:bg-sand/15`}
    >
      <Flag className="h-2 w-4" />
      {copy.badge}
      {/* Phones: no room beside the wordmark; the badge still plays. */}
      <span className="hidden text-sand/70 transition group-hover:text-sand sm:inline">
        <PlayIcon size={9} />
      </span>
    </button>
  );
}
