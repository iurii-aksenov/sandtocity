"use client";

import { photoYears, titleWithYears, yearColor, type ArchivePhoto } from "@/lib/archive";
import { photoCopy } from "@/lib/photo-copy";
import { CloseIcon } from "./icons";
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
};

export default function PhotoCard({ photo, onClose, bottom, top = 0, space, nearby = [], onPick }: Props) {
  const { locale, t } = useI18n();
  const copy = photoCopy(locale, photo.id);
  const title = copy?.title ?? photo.title;
  const note = copy?.note ?? photo.note;
  return (
    <aside
      className="pointer-events-auto absolute start-3 end-3 z-30 mx-auto max-h-[min(42dvh,var(--card-room))] sm:max-h-[min(52dvh,var(--card-room))] max-w-md overflow-auto rounded-2xl border border-white/15 bg-ink/92 shadow-2xl backdrop-blur-xl sm:start-6 sm:end-auto"
      style={{ bottom, ["--card-room" as string]: `calc(100dvh - ${bottom + top}px)` }}
    >
      <div className="relative aspect-[2/1] bg-black sm:aspect-[16/10]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} alt={title} className="h-full w-full object-cover" />
        <button
          type="button"
          onClick={onClose}
          className="absolute end-2 top-2 grid size-8 place-items-center rounded-full bg-ink/70 text-sm text-white hover:bg-ink"
          aria-label={t.close}
        >
          <CloseIcon size={15} />
        </button>
        <div className="absolute bottom-2 start-2 flex gap-1.5">
          <span dir="ltr" className="rounded-full bg-sand px-2.5 py-1 font-mono text-[11px] font-medium text-ink">
            {photoYears(photo)}
          </span>
          {photo.kind === "video" && (
            <span className="rounded-full bg-ink/80 px-2.5 py-1 font-mono text-[11px] text-sand">
              {t.video}
            </span>
          )}
        </div>
      </div>
      <div className="space-y-2 p-4">
        <h2 className="font-display text-lg leading-snug text-sand">{title}</h2>
        <p className="text-sm text-white/70">{note}</p>
        <dl className="grid gap-1.5 text-xs text-white/80">
          <div className="flex gap-2">
            <dt className="shrink-0 font-mono uppercase tracking-[0.16em] text-white/45">{t.shotFrom}</dt>
            <dd>{copy?.from ?? photo.shotFrom.label}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="shrink-0 font-mono uppercase tracking-[0.16em] text-white/45">{t.lookingAt}</dt>
            <dd>{copy?.at ?? photo.subject.label}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="shrink-0 font-mono uppercase tracking-[0.16em] text-white/45">{t.credit}</dt>
            <dd>
              {photo.credit} · {photo.license}
            </dd>
          </div>
        </dl>
        {space && (
          <button
            type="button"
            onClick={space.onShow}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-gulf/40 bg-gulf/10 px-3 py-2 text-sm font-medium text-gulf hover:bg-gulf/20"
          >
            {t.fromSpace(space.year)}
          </button>
        )}
        {nearby.length > 0 && onPick && (
          <div>
            <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/45">{t.nearby}</p>
            <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                    <img src={p.src} alt="" className="h-12 w-16 object-cover" />
                    <span dir="ltr" className="absolute inset-x-0 bottom-0 bg-ink/75 text-center font-mono text-[9px] text-sand">
                      {photoYears(p)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <a
          href={photo.sourcePage}
          target="_blank"
          rel="noreferrer"
          className="inline-block text-xs text-gulf underline underline-offset-2 hover:text-sand"
        >
          {photo.kind === "video"
            ? t.watch
            : photo.sourcePage.includes("commons.wikimedia.org")
              ? t.source
              : t.openOriginal}
        </a>
      </div>
    </aside>
  );
}
