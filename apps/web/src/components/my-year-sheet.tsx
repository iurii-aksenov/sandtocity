"use client";

import { useState } from "react";
import { MY_YEAR_OPTIONS, myYearCopy } from "@/lib/my-year";
import { ChevronIcon, CloseIcon } from "./icons";
import { useI18n } from "./language";
import PlaceSearch, { type PlaceHit } from "./place-search";

type Props = {
  open: boolean;
  initialYear: number | null;
  onClose: () => void;
  /** At least one of the two is set: a year alone, a place alone, or both. */
  onShow: (year: number | null, place: PlaceHit | null) => void;
};

/**
 * The one entry question, "Where and since when?": the year the visitor arrived or was born here,
 * and a place (home, office, any address). Either is optional. Picking a place shows it at once.
 */
export default function MyYearSheet({ open, initialYear, onClose, onShow }: Props) {
  const { locale } = useI18n();
  const copy = myYearCopy(locale);
  const [year, setYear] = useState<number | null>(initialYear);
  const [needOne, setNeedOne] = useState(false);
  const [place, setPlace] = useState<PlaceHit | null>(null);
  // Text typed but not searched yet: "Show" looks it up instead of dropping it.
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);

  const show = async () => {
    const text = query.trim();
    if (place || text.length < 2) {
      if (!place && year == null) {
        setNeedOne(true);
        return;
      }
      onShow(year, place);
      return;
    }
    setBusy(true);
    let hit: PlaceHit | null = null;
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(text)}&lang=${locale}`);
      const data = (await res.json()) as { results?: PlaceHit[] };
      hit = data.results?.[0] ?? null;
    } catch {
      hit = null;
    }
    setBusy(false);
    if (!hit && year == null) {
      setNeedOne(true);
      return;
    }
    onShow(year, hit);
  };

  if (!open) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-end justify-center bg-ink/60 p-3 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={copy.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-[26px] border border-white/12 bg-ink/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_20px_60px_rgba(0,0,0,0.6)]"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="font-display text-2xl leading-tight text-sand">{copy.title}</p>
          <button type="button" onClick={onClose} aria-label={copy.close} className="grid size-8 shrink-0 place-items-center rounded-full text-white/55 hover:bg-white/10 hover:text-white">
            <CloseIcon size={15} />
          </button>
        </div>

        {/* Same order as the title: where first, then since when; both fields the same height. */}
        <div className="mt-4">
          <span className="text-xs text-white/60">{copy.placeLabel}</span>
          <div className="mt-1.5">
            <PlaceSearch
              autoFocus
              onPick={(hit) => {
                // Picking a place is the answer: show it, with the year if one is set.
                setPlace(hit);
                onShow(year, hit);
              }}
              onQuery={(text) => {
                setNeedOne(false);
                setQuery(text);
                setPlace(null);
              }}
            />
          </div>
          {place && <p className="mt-1.5 truncate text-[11px] text-white/45">✓ {place.label}</p>}
        </div>


        <label className="mt-4 block">
          <span className="text-xs text-white/60">{copy.yearLabel}</span>
          <span className="relative mt-1.5 block">
            <select
              value={year ?? ""}
              onChange={(e) => {
                setNeedOne(false);
                setYear(e.target.value ? Number(e.target.value) : null);
              }}
              className="w-full cursor-pointer appearance-none rounded-full border border-white/15 bg-ink/70 py-2.5 ps-4 pe-10 text-base font-medium tabular-nums text-sand outline-none focus-visible:border-sand/60 sm:text-sm"
            >
              <option value="">{copy.anyYear}</option>
              {MY_YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <ChevronIcon size={16} className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-white/50" />
          </span>
        </label>

        {needOne && (
          <p role="alert" className="mt-3 text-xs text-sand">
            {copy.needOne}
          </p>
        )}
        {/* Not a form: the address search inside is its own form. */}
        <button type="button" disabled={busy} onClick={() => void show()} className="mt-5 w-full rounded-full bg-sand py-3 text-sm font-medium text-ink shadow-[0_0_28px_rgba(228,196,138,0.3)] hover:brightness-105">
          {busy ? copy.searching : copy.show}
        </button>
      </div>
    </div>
  );
}
