"use client";

import { uae55Copy, useUae55 } from "@/lib/uae55";
import { PlayIcon } from "./icons";
import { useI18n } from "./language";
import QuietLink from "./quiet-link";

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
 * "UAE 55" in small capitals after the wordmark while the jubilee lasts: the way into the film of the
 * whole country, year by year. On the map it opens it in place (`onWatch`); on the text pages it is a
 * link that goes to the map and opens it there.
 */
export function Uae55Badge({ onWatch, className = "", slash = false }: { onWatch?: () => void; className?: string; slash?: boolean }) {
  const { locale, href } = useI18n();
  if (!useUae55()) return null;
  const copy = uae55Copy(locale);
  const shared = {
    title: copy.line,
    // Starts with the words on the badge, so a voice command finds it.
    "aria-label": `${copy.badge}. ${copy.show}: ${copy.line}`,
    className: `uae55-badge group inline-flex items-center gap-1.5 whitespace-nowrap font-sans text-[9.5px] font-medium uppercase leading-none tracking-[0.16em] text-white/60 transition hover:text-white ${className}`,
  };
  const inner = (
    <>
      {/* `slash`: set right after the wordmark as one name, "SAND TO CITY / UAE 55", a slash in place of the flag. */}
      {slash ? <span aria-hidden className="text-white/60">/</span> : <Flag className="h-[6px] w-3" />}
      {copy.badge}
      <span className="opacity-70 transition group-hover:translate-x-px group-hover:opacity-100 rtl:-scale-x-100">
        <PlayIcon size={9} />
      </span>
    </>
  );
  return onWatch ? (
    <button type="button" onClick={onWatch} {...shared}>
      {inner}
    </button>
  ) : (
    <QuietLink href={href("/?uae55=1")} {...shared}>
      {inner}
    </QuietLink>
  );
}
