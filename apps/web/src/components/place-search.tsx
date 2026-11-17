"use client";

import { useEffect, useRef, useState } from "react";
import { SearchIcon } from "./icons";
import { useI18n } from "./language";

export type PlaceHit = { lat: number; lng: number; label: string };

type Props = {
  onPick: (hit: PlaceHit) => void;
  autoFocus?: boolean;
  /** Every edit of the text by the visitor (not when a pick fills it in). */
  onQuery?: (text: string) => void;
};

export default function PlaceSearch({ onPick, autoFocus = false, onQuery }: Props) {
  const { locale, t } = useI18n();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<PlaceHit[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, []);

  async function run(query: string) {
    const text = query.trim();
    if (text.length < 2) {
      setHits([]);
      setEmpty(false);
      return;
    }
    setBusy(true);
    setEmpty(false);
    try {
      let res = await fetch(`/api/geocode?q=${encodeURIComponent(text)}&lang=${locale}`);
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 1100));
        res = await fetch(`/api/geocode?q=${encodeURIComponent(text)}&lang=${locale}`);
      }
      const data = (await res.json()) as {
        results?: PlaceHit[];
        confident?: boolean;
        reason?: string;
      };
      const results = data.results ?? [];
      const reason =
        data.reason === "pobox" ? t.poBox : data.reason === "makani" ? t.makaniMiss : null;
      setHits(results);
      setEmpty(results.length === 0 && !reason);
      setNote(reason ?? (!data.confident && results.length > 1 ? t.severalMatches : null));
      if (data.confident && results[0]) {
        setQ(results[0].label);
        onPick(results[0]);
      }
      setOpen(results.length > 1 || Boolean(reason) || (results.length === 0 && !data.confident));
    } catch {
      setHits([]);
      setEmpty(true);
      setOpen(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={box} className="pointer-events-auto relative w-full">
      <form
        className="flex items-center gap-1 rounded-full border border-white/15 bg-ink/70 p-1 ps-3 backdrop-blur-md focus-within:border-sand/60"
        onSubmit={(e) => {
          e.preventDefault();
          void run(q);
        }}
      >
        <SearchIcon size={15} className="shrink-0 text-white/45" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            onQuery?.(e.target.value);
            setEmpty(false);
            setNote(null);
          }}
          autoFocus={autoFocus}
          enterKeyHint="search"
          type="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          className="min-w-0 flex-1 bg-transparent px-2 py-1 text-base text-white outline-none placeholder:text-white/40 sm:text-sm"
        />
        <button
          type="submit"
          className="shrink-0 rounded-full bg-sand px-3 py-1.5 text-xs font-medium text-ink"
        >
          {busy ? t.searching : t.searchButton}
        </button>
      </form>
      {open && (hits.length > 0 || empty || note) && (
        <ul className="absolute inset-x-0 top-full z-40 mt-1 max-h-56 overflow-auto rounded-2xl border border-white/15 bg-ink/95 p-1 text-sm shadow-xl">
          {note && <li className="px-3 py-2 text-white/55">{note}</li>}
          {empty && <li className="px-3 py-2 text-white/55">{t.noMatches}</li>}
          {hits.map((h) => (
            <li key={`${h.lat},${h.lng}`}>
              <button
                type="button"
                className="w-full rounded-xl px-3 py-2 text-start text-white/85 hover:bg-white/10"
                onClick={() => {
                  setQ(h.label);
                  setOpen(false);
                  onPick(h);
                }}
              >
                {h.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
