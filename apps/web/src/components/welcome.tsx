"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import { CATALOG, HAS_COUNTRY_THEN, areaById, frameFor, viewSmall, viewSrcSet } from "@/lib/catalog";
import { stripLocale } from "@/lib/locale";
import { FILM_EVENT, useUae55 } from "@/lib/uae55";
import { FIRST, filmSrc, LAST } from "@/lib/uae55-film";
import { ENTERED_KEY } from "@/lib/welcome";
import { PlayIcon } from "./icons";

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
 * winter by winter in black and white, a greeting in English and Arabic, and a door into the map.
 * The map loads underneath meanwhile, so it is ready when the visitor walks in.
 */
export default function Welcome() {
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
    button.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") enter();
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
  const first = frames[0]?.year;
  const last = frames[frames.length - 1]?.year;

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
        <div className="welcome-grain absolute inset-0" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.25),rgba(0,0,0,0.75))]" />
      </div>

      {/* Four corners, as a magazine runs its folio: name and issue on top, the year and the place below. */}
      <div dir="ltr" className="pointer-events-none absolute inset-0 z-[2] text-white/80">
        <span translate="no" className="absolute start-4 top-[1rem] text-lg leading-none sm:start-7 sm:top-[1.45rem]">
          <span className="font-brand uppercase">SandToCity</span>
        </span>
        <span className="caps absolute end-4 top-[1.15rem] sm:end-7 sm:top-[1.6rem]">
          Vol. {first}–{last}
        </span>
        <span aria-hidden className="absolute start-4 bottom-4 font-display text-3xl leading-none text-white tabular-nums sm:start-7 sm:bottom-6 sm:text-4xl">
          {year}
          <span className="ms-1 text-[0.5em] text-white/60">/{last}</span>
        </span>
        <span className="caps absolute bottom-5 left-1/2 hidden -translate-x-1/2 text-white/60 sm:bottom-7 sm:block">Landsat · Sentinel-2</span>
        <span className="caps absolute end-4 bottom-5 flex items-center gap-2 sm:end-7 sm:bottom-7">
          <span className="hidden min-[400px]:inline">Dubai Marina · Palm Jumeirah</span>
          <span className="min-[400px]:hidden">Dubai</span>
          <UaeFlag />
        </span>
        {/* One dot per winter, the current one lit: where the reel is. */}
        <ol aria-hidden className="absolute start-4 top-1/2 hidden -translate-y-1/2 flex-col gap-2 sm:start-7 sm:flex">
          {frames.map((f, i) => (
            <li key={f.year} className={`size-1 rounded-full transition-colors duration-300 ${i === index ? "bg-white" : "bg-white/35"}`} />
          ))}
        </ol>
      </div>

      <div className="relative z-[1] flex flex-1 flex-col items-center justify-center px-4 text-center [@media(max-height:700px)]:pb-14 short:pb-0">
        <h2 id="welcome-title" lang="en" dir="ltr" className="font-display text-[4.2rem] leading-[0.9] sm:text-8xl lg:text-9xl short:text-6xl">
          Welcome
          <span className="font-sub mt-3 block text-balance text-[0.42em] leading-[1.05]">explore how the sand became a city</span>
        </h2>
        <p lang="ar" dir="rtl" className="welcome-ar mt-8 text-[2.6rem] leading-[1.15] sm:text-6xl short:mt-4 short:text-4xl">
          أهلاً وسهلاً
          <span className="mt-2 block text-[0.45em] text-white/85">اكتشف كيف تحوّلت الرمال إلى مدينة</span>
        </p>
        <div className="welcome-doors relative mt-10 short:mt-5">
          <button
            ref={button}
            type="button"
            onClick={enter}
            className="caps inline-flex items-center gap-4 bg-white px-7 py-4 text-[12px] text-black transition hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <span lang="en">Enter</span>
            <span aria-hidden className="h-3 w-px bg-black/40" />
            <span lang="ar" className="welcome-ar text-sm normal-case tracking-normal">
              ادخل
            </span>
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
              className="welcome-film group"
            >
              <span aria-hidden className="welcome-ring">
                <svg viewBox="0 0 44 44">
                  <circle cx="22" cy="22" r="21" />
                  <circle cx="22" cy="22" r="21" pathLength="1" className="welcome-ring-run" />
                </svg>
                <PlayIcon size={12} />
              </span>
              <span className="text-start">
                <span lang="en" dir="ltr" className="font-sub block text-[1.2rem] leading-tight text-white sm:text-[1.4rem]">
                  Watch 55 years in half a minute
                </span>
                <span lang="ar" dir="rtl" className="welcome-ar mt-1 block text-start text-[0.95rem] leading-tight text-white/65">
                  شاهد 55 عامًا في نصف دقيقة
                </span>
              </span>
            </button>
          )}
        </div>
      </div>

    </section>
  );
}

/** The UAE flag, 3:2 at caption size: red at the hoist, green, white and black. */
function UaeFlag() {
  return (
    <svg viewBox="0 0 12 6" aria-hidden className="h-2.5 w-[1.25rem] shrink-0 ring-1 ring-white/30">
      <rect width="12" height="2" fill="#00732f" />
      <rect y="2" width="12" height="2" fill="#ffffff" />
      <rect y="4" width="12" height="2" fill="#000000" />
      <rect width="3" height="6" fill="#ff0000" />
    </svg>
  );
}
