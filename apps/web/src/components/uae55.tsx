"use client";

import { uae55Copy, useUae55, useUae55Line } from "@/lib/uae55";
import { CloseIcon, PlayIcon } from "./icons";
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

/** "UAE 55" beside the wordmark while the jubilee lasts. Decoration inside the logo link. */
export function Uae55Badge() {
  const { locale } = useI18n();
  if (!useUae55()) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sand/35 bg-ink/60 py-0.5 ps-1 pe-1.5 align-middle font-sans text-[10px] font-medium leading-none tracking-normal text-sand">
      <Flag className="h-2 w-4" />
      {uae55Copy(locale).badge}
    </span>
  );
}

/** "55 years, and a city rose from the sand": Watch plays every winter from the first one. */
export function Uae55Line({ onShow }: { onShow: () => void }) {
  const { locale } = useI18n();
  const [shown, hide] = useUae55Line();
  if (!shown) return null;
  const copy = uae55Copy(locale);
  return (
    <div className="pointer-events-auto mt-2 flex w-fit max-w-full items-center sm:max-w-md rounded-full border border-sand/30 bg-ink/75 text-[11px] text-white/85 backdrop-blur-md animate-fade short:hidden sm:text-xs">
      <button
        type="button"
        onClick={onShow}
        className="group flex min-w-0 flex-1 items-center gap-2 rounded-full py-1 ps-2 pe-1 text-start"
      >
        <Flag className="h-2.5 w-5" />
        <span className="truncate">{copy.line}</span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sand px-2.5 py-1 font-medium text-ink transition group-hover:brightness-105">
          <PlayIcon size={11} />
          {copy.show}
        </span>
      </button>
      <button
        type="button"
        onClick={hide}
        aria-label={copy.hide}
        title={copy.hide}
        className="me-1 grid size-6 shrink-0 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"
      >
        <CloseIcon size={12} />
      </button>
    </div>
  );
}
