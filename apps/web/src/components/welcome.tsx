"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import { CATALOG, HAS_COUNTRY_THEN, areaById, frameFor, viewSmall, viewSrcSet } from "@/lib/catalog";
import { stripLocale } from "@/lib/locale";
import { FILM_EVENT, uae55Copy, useUae55 } from "@/lib/uae55";
import { FIRST, filmSrc, LAST } from "@/lib/uae55-film";
import { ENTERED_KEY, WELCOME } from "@/lib/welcome";
import { PlayIcon } from "./icons";
import { useI18n } from "./language";
import LanguageSelect from "./language-select";

/** The winters the welcome runs through: sea and sand, the Palm, the Marina, the city. */
const YEARS = [1986, 1990, 1994, 1998, 2001, 2003, 2004, 2005, 2007, 2010, 2013, 2016, 2019, 2022, 2026];
const STEP_MS = 650;
const HOLD_MS = 2200;

/**
 * True for the walk-in button, and for a visitor who came to the map from another page of the site
 * ("Map" in the header, "Open the map"): the browser loaded that page, not the home page, so they are
 * already inside and the welcome would only stand in front of the map they asked for.
 */
function readEntered() {
  if (!openedOnHome()) return true;
  try {
    return sessionStorage.getItem(ENTERED_KEY) !== null;
  } catch {
    return false;
  }
}
/** The browser loaded the home page itself, with no shared view in the address. */
function openedOnHome() {
  const entry = performance.getEntriesByType("navigation")[0];
  if (!entry) return true;
  const url = new URL(entry.name);
  return stripLocale(url.pathname) === "/" && url.search === "";
}
function remember() {
  try {
    sessionStorage.setItem(ENTERED_KEY, "1");
  } catch {
    // Private mode: the welcome comes back on the next visit to the home page.
  }
}
const noop = () => () => {};
const readStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The welcome page over the map on a plain visit to the home page: the Palm and the Marina growing
 * winter by winter in black and white, a greeting in the visitor's language, and a door into the map.
 * The map loads underneath meanwhile, so it is ready when the visitor walks in.
 */
export default function Welcome() {
  const { locale } = useI18n();
  const copy = WELCOME[locale];
  // Server and first paint: shown (the head script hides it for a returning visitor).
  const entered = useSyncExternalStore(noop, readEntered, () => false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const reel = useRef<HTMLDivElement>(null);

  // The picture the map lays under its old side first (compare-map `putBase`): in the page's head, ahead
  // of the frames below, so the map behind the door is not black. Same CORS mode as the map's request.
  if (HAS_COUNTRY_THEN) {
    preload(filmSrc("wide", CATALOG.areas[0]?.defaultBefore ?? FIRST, true), { as: "image", fetchPriority: "high", crossOrigin: "anonymous" });
  }

  const area = areaById("marina_palm");
  const frames = YEARS.map((y) => frameFor(area, y)).filter((f) => f !== undefined);
  const [step, setStep] = useState(0);
  // Less motion asked for: the newest winter, still.
  const still = useSyncExternalStore(noop, readStill, () => false);
  const index = still ? frames.length - 1 : step;
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set());

  const jubilee = useUae55();
  /** The invitation is under the pointer: the whole country shows behind the words. */
  const [peek, setPeek] = useState(false);
  const [peeked, setPeeked] = useState(false);
  const look = (on: boolean) => {
    setPeek(on);
    if (on) setPeeked(true);
  };

  const enter = () => {
    remember();
    setLeaving(true);
    window.setTimeout(() => setGone(true), 700);
  };

  /** Into the film of the whole country: it comes up over the welcome, which then leaves unseen. */
  const watch = () => {
    window.dispatchEvent(new Event(FILM_EVENT));
    window.setTimeout(enter, 1200);
  };

  // Already inside (came from another page): stays so for the session, also after a language switch.
  useEffect(() => {
    if (entered) remember();
  }, [entered]);

  useEffect(() => {
    if (entered || gone) return;
    // Enter opens the map at once; no ring until the visitor moves by keyboard.
    button.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    const onKey = (e: KeyboardEvent) => {
      // Escape in the language list closes the list.
      if (e.key === "Escape" && !(e.target instanceof HTMLSelectElement)) enter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entered, gone]);

  // Pictures that loaded before React hydrated never fire onLoad: count them in once mounted.
  useEffect(() => {
    const done = [...(reel.current?.querySelectorAll("img") ?? [])].flatMap((img, i) => (img.complete && img.naturalWidth ? [i] : []));
    if (done.length) setLoaded((s) => new Set([...s, ...done]));
  }, []);

  // Step to the next winter once its picture is in; hold on the last one, then start again.
  useEffect(() => {
    if (entered || gone || leaving || still) return;
    const next = (step + 1) % frames.length;
    if (!loaded.has(next)) return;
    const id = window.setTimeout(() => setStep(next), step === frames.length - 1 ? HOLD_MS : STEP_MS);
    return () => window.clearTimeout(id);
  }, [step, loaded, frames.length, entered, gone, leaving, still]);

  if (entered && !leaving) return null;
  if (gone) return null;

  const year = frames[index]?.year;

  return (
    <section
      aria-labelledby="welcome-title"
      className={`welcome on-photo fixed inset-0 z-[60] flex flex-col overflow-hidden bg-black text-white transition-[opacity,transform] duration-700 ease-out ${
        leaving ? "pointer-events-none -translate-y-4 opacity-0" : "opacity-100"
      }`}
    >
      {/* The timelapse: every frame stacked, the current one shown. Black and white, a touch of contrast. */}
      <div ref={reel} aria-hidden className="welcome-reel absolute inset-0">
        {frames.map((f, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={f.year}
            // A few winters ahead of the reel, not all fifteen at once: the map loads behind the door meanwhile.
            src={i < loaded.size + 3 ? viewSmall(f) : undefined}
            srcSet={i < loaded.size + 3 ? viewSrcSet(f) : undefined}
            sizes="100vw"
            alt=""
            fetchPriority={i === 0 ? "high" : "low"}
            decoding="async"
            onLoad={() => setLoaded((s) => (s.has(i) ? s : new Set(s).add(i)))}
            className="welcome-frame absolute inset-0 size-full object-cover"
            style={{ objectPosition: "54% 40%", opacity: i === index ? 1 : 0 }}
          />
        ))}
        {peeked && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={filmSrc("wide", LAST, true)} alt="" className={`welcome-peek absolute inset-0 size-full object-cover ${peek ? "is-on" : ""}`} />
        )}
        <div className="welcome-veil absolute inset-0" />
      </div>

      {/* Three quiet corners: the name, the language, the winter on show and whose pictures these are. */}
      <div className="absolute inset-x-0 top-0 z-[2] flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-7 sm:pt-5">
        <span translate="no" dir="ltr" className="font-brand text-lg leading-none text-white/85 uppercase">
          SandToCity
        </span>
        <LanguageSelect className="-me-1 min-[360px]:-me-2" />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex items-baseline justify-between px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-7 sm:pb-6">
        <span aria-hidden className="font-display tabular-nums text-2xl leading-none text-white/85">
          {year}
        </span>
        <span dir="ltr" className="text-[9px] leading-none tracking-[0.04em] text-white/60">
          Landsat · Sentinel-2
        </span>
      </div>

      <div className="relative z-[1] flex flex-1 flex-col items-center justify-center px-6 text-center">
        <h2 id="welcome-title" className="font-display welcome-title text-balance">
          {copy.title}
        </h2>
        <p className="font-sub welcome-sub mt-5 text-balance text-white/85 short:mt-3">{copy.sub}</p>
        <div className="welcome-doors relative mt-12 short:mt-6">
          <button
            ref={button}
            type="button"
            onClick={enter}
            className="caps bg-white px-9 py-3.5 text-black transition hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {copy.enter}
          </button>
          {/* Hung under the door, out of the column: it comes in after the page has settled and nothing moves. */}
          {jubilee && (
            <button
              type="button"
              onClick={watch}
              onPointerEnter={(e) => e.pointerType === "mouse" && look(true)}
              onPointerLeave={() => look(false)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && look(true)}
              onBlur={() => look(false)}
              aria-label={`${uae55Copy(locale).show}: ${copy.film}`}
              className="welcome-film text-white/75 transition-colors hover:text-white"
            >
              <span aria-hidden className="welcome-ring">
                <svg viewBox="0 0 44 44">
                  <circle cx="22" cy="22" r="21" />
                  <circle cx="22" cy="22" r="21" pathLength="1" className="welcome-ring-run" />
                </svg>
                <PlayIcon size={9} />
              </span>
              <span className="font-sub text-[1.05rem] leading-tight">{copy.film}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
