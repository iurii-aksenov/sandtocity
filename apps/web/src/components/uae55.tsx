"use client";

import { uae55Copy, useUae55 } from "@/lib/uae55";
import { PlayIcon } from "./icons";
import { useI18n } from "./language";

/** The UAE flag, drawn rather than an emoji (Windows shows 🇦🇪 as two letters). Never mirrored. */
function Flag({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 6" aria-hidden className={`shrink-0 rounded-[1px] ring-1 ring-black/10 ${className}`}>
      <rect width="12" height="2" y="0" fill="#00732f" />
      <rect width="12" height="2" y="2" fill="#ffffff" />
      <rect width="12" height="2" y="4" fill="#000000" />
      <rect width="3" height="6" fill="#ff0000" />
    </svg>
  );
}

/**
 * "UAE 55" in small capitals under the wordmark while the jubilee lasts. With `onWatch` it is a
 * button that plays every winter from the first one ("55 years, and a city rose from the sand"),
 * marked by a small play glyph; without, a label.
 */
export function Uae55Badge({ onWatch, className = "", slash = false }: { onWatch?: () => void; className?: string; slash?: boolean }) {
  const { locale } = useI18n();
  if (!useUae55()) return null;
  const copy = uae55Copy(locale);
  const base = `inline-flex items-center gap-1.5 whitespace-nowrap font-sans text-[9.5px] font-medium uppercase leading-none tracking-[0.16em] text-white/55 ${className}`;
  // `slash`: set right after the wordmark as one name, "SAND TO CITY / UAE 55", a slash in place of the flag.
  const lead = slash ? <span aria-hidden className="text-white/35">/</span> : <Flag className="h-[6px] w-3" />;
  if (!onWatch) {
    return (
      <span className={base} title={copy.line}>
        {lead}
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
      className={`${base} group transition hover:text-white`}
    >
      {lead}
      {copy.badge}
      <span className="opacity-70 transition group-hover:translate-x-px group-hover:opacity-100 rtl:-scale-x-100">
        <PlayIcon size={9} />
      </span>
    </button>
  );
}
