"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dirFor } from "@/lib/locale";
import { emirateName } from "@/lib/messages";
import { ATTRIBUTION } from "@/lib/site";
import { uae55Copy } from "@/lib/uae55";
import {
  cameraAt,
  descent,
  filmSrc,
  FIRST,
  FOUNDED,
  LAST,
  layersAt,
  LIGHT_BOX,
  LIGHT_LIST,
  lightSrc,
  mapView,
  pace,
  project,
  SEATS,
  smooth,
  SPOTS_SRC,
  type Camera,
  type Layer,
  type Rect,
  type Shot,
  type Spots,
} from "@/lib/uae55-film";
import { CloseIcon, PauseIcon, PlayIcon } from "./icons";
import { useI18n } from "./language";

type View = { lng: number; lat: number; zoom: number };
type Props = {
  /** The first picture is in. */
  onShown: () => void;
  /** "Explore the map": the film dissolves into this very view of the map. */
  onLand: (view: View) => void;
  /** It starts to dissolve: what is behind must be the map by now. */
  onLeave: () => void;
  /** The film has gone. */
  onClose: () => void;
};

const LEAVE_MS = 900;
/** Names closer than this, one above the other, are stacked apart (px). */
const LINE = 13;
/** The words over the picture a name gives way to: what is on screen of the year, the lines, the buttons. */
const WORDS =
  ".film-words > :first-child :is(.film-figures, .film-age), .film-line.is-on :is(.film-title, .film-sub, button), .film-since.is-on";
const TICKS = [FOUNDED, FIRST, 2000, 2010, LAST];
const noop = () => () => {};
const readStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const at = (year: number) => ((year - FOUNDED) / (LAST - FOUNDED)) * 100;

/** The winter on screen: `i` is FIRST + i, `mix` how far it has dissolved into the next. */
function winterAt(pos: number) {
  const y = Math.min(LAST, Math.max(FIRST, pos)) - FIRST;
  const i = Math.min(LAST - FIRST, Math.floor(y));
  return { i, mix: i === LAST - FIRST ? 0 : smooth(0.15, 1, y - i) };
}
/** The year the counter shows: the one that fills most of the picture. */
const yearAt = (pos: number) => (pos < FIRST ? Math.floor(pos) : FIRST + winterAt(pos).i + (winterAt(pos).mix > 0.5 ? 1 : 0));

/**
 * The frames: compressed copies of all of them, decoded pictures only for the shots and years around
 * the one on screen (a full-size picture is 15 to 30 MB decoded). Decoding off the main thread keeps
 * the dissolve even.
 */
class Reel {
  private blobs = new Map<string, Blob>();
  private pictures = new Map<string, ImageBitmap>();
  private asked = new Set<string>();
  private queue: [Shot, number][];
  private stop = new AbortController();
  private running = 0;

  constructor(private small: boolean) {
    // In the order they are needed: the middle view from the start (the camera comes down from the
    // first years on), the coast only at the end, its earlier years last of all.
    const need = (shot: Shot, year: number) =>
      shot === "wide" ? year : shot === "mid" ? year + 0.3 : year + 0.6 + (year < 2000 ? 100 : 0);
    this.queue = (["wide", "mid", "coast"] as const)
      .flatMap((shot) => Array.from({ length: LAST - FIRST + 1 }, (_, i): [Shot, number] => [shot, FIRST + i]))
      .sort((a, b) => need(...a) - need(...b));
    for (let k = 0; k < 5; k++) void this.load();
  }

  private async load() {
    this.running += 1;
    for (let next = this.queue.shift(); next && !this.stop.signal.aborted; next = this.queue.shift()) {
      const [shot, year] = next;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetch(filmSrc(shot, year, this.small), { signal: this.stop.signal, priority: "high" });
          if (!res.ok) throw new Error(String(res.status));
          this.blobs.set(shot + year, await res.blob());
          break;
        } catch {
          if (this.stop.signal.aborted) return;
          await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        }
      }
    }
    this.running -= 1;
  }

  /** Nothing more is coming: a frame that failed is passed over instead of waited for. */
  private get settled() {
    return this.running === 0;
  }

  /**
   * Decoded pictures of `shots` for the years around `year` in, the others out. `held` is the winter
   * on screen: all of `shown` for it stay, so a shot still fading out is never left without its picture.
   */
  keep(year: number, shots: readonly Shot[], held: number, shown: readonly Shot[]) {
    const wanted = new Set<string>();
    for (const y of [year, year + 1, year + 2, year - 1, held, held + 1]) {
      if (y < FIRST || y > LAST) continue;
      for (const shot of shots) wanted.add(shot + y);
    }
    for (const shot of shown) if (held >= FIRST && held <= LAST) wanted.add(shot + held);
    // Scrubbed ahead of the download: that year comes next.
    if (shots.some((shot) => !this.blobs.has(shot + year))) {
      const first = (q: [Shot, number]) => (q[1] === year && shots.includes(q[0]) ? 0 : 1);
      this.queue.sort((a, b) => first(a) - first(b));
    }
    for (const [key, picture] of this.pictures) {
      if (wanted.has(key)) continue;
      picture.close();
      this.pictures.delete(key);
    }
    for (const key of wanted) {
      const blob = this.blobs.get(key);
      if (!blob || this.pictures.has(key) || this.asked.has(key)) continue;
      this.asked.add(key);
      createImageBitmap(blob)
        .then((picture) => {
          if (this.stop.signal.aborted) picture.close();
          else this.pictures.set(key, picture);
        })
        .catch(() => this.blobs.delete(key))
        .finally(() => this.asked.delete(key));
    }
  }

  get(shot: Shot, year: number) {
    return this.pictures.get(shot + year);
  }

  ready(year: number, shots: readonly Shot[]) {
    const has = (key: string) => this.pictures.has(key) || (this.settled && !this.blobs.has(key));
    return shots.every((shot) => has(shot + year));
  }

  destroy() {
    this.stop.abort();
    this.queue = [];
    for (const picture of this.pictures.values()) picture.close();
    this.pictures.clear();
    this.blobs.clear();
  }
}

/** The year in large serif figures; a figure that changes rises into place. */
function Figures({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span dir="ltr" className={`film-figures inline-flex ${className}`}>
      {String(value)
        .split("")
        .map((d, i) => (
          <span key={`${i}-${d}`} className="film-figure">
            {d}
          </span>
        ))}
    </span>
  );
}

/**
 * The UAE 55 film: the whole country from space, black and white while the counter runs from 1971 up
 * to the first picture, then in colour, a winter at a time, while the camera comes down to all seven
 * emirates, Abu Dhabi to Ras Al Khaimah and Fujairah. What was new each winter lights up in white. The
 * words live on the open water of the Gulf. It ends on the same view the map underneath can take over.
 */
export default function Uae55Film({ onShown, onLand, onLeave, onClose }: Props) {
  const { locale, t } = useI18n();
  const copy = uae55Copy(locale);
  const film = copy.film;
  const still = useSyncExternalStore(noop, readStill, () => false);

  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const seats = useRef<HTMLDivElement>(null);

  const [year, setYear] = useState(FOUNDED);
  const [shown, setShown] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [ended, setEnded] = useState(false);
  const [leaving, setLeaving] = useState(false);

  /** What the animation loop reads and writes; React only hears of a new year. */
  const live = useRef({
    pos: FOUNDED as number,
    playing: true,
    /** Once the film has run, scrubbing stays on the seven emirates: then and now in the same place. */
    down: false,
    descent: 0,
    camera: null as Camera | null,
    dragging: false,
  });

  const gone = useRef(onClose);
  useEffect(() => {
    gone.current = onClose;
  });

  const play = useCallback((on: boolean) => {
    live.current.playing = on;
    setPlaying(on);
  }, []);

  const again = () => {
    live.current.pos = FOUNDED;
    live.current.down = false;
    setEnded(false);
    play(true);
  };

  const seek = useCallback(
    (pos: number) => {
      live.current.pos = Math.min(LAST, Math.max(FOUNDED, pos));
      play(false);
    },
    [play],
  );

  const leave = useCallback(
    (land: boolean) => {
      const camera = live.current.camera;
      if (land && camera) onLand(mapView(camera, window.innerWidth));
      play(false);
      onLeave();
      setLeaving(true);
      window.setTimeout(onClose, LEAVE_MS);
    },
    [onClose, onLand, onLeave, play],
  );

  // The browser's own modal: the page behind is inert, focus stays inside and goes back to the badge.
  useEffect(() => {
    const el = dialog.current;
    if (!el || el.open) return;
    const opener = document.activeElement;
    const path = window.location.pathname;
    el.showModal();
    // The space bar pauses; the browser's own pick is the first button, the cross.
    playButton.current?.focus({ preventScroll: true });
    return () => {
      el.close();
      // Back or forward: the map is kept alive off screen (cacheComponents) and must not come back with the film on.
      if (window.location.pathname !== path) gone.current();
      // By now React has taken the dialog off the page, and the browser no longer gives the focus back.
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const small = Math.max(window.innerWidth, window.innerHeight * 0.8) * dpr < 1500;
    const reel = new Reel(small);
    const labels = [...(seats.current?.children ?? [])] as HTMLElement[];
    const widths = labels.map((el) => el.querySelector("b")?.offsetWidth ?? 80);
    const points = SEATS.map((s) => project(s.lng, s.lat));
    let raf = 0;
    let before = 0;
    let begun = 0;
    let lastYear = -1;
    /** Where the words are on the canvas, read a few times a second: they only move as they come in. */
    let words: DOMRect[] = [];
    let wordsAt = -Infinity;
    /** The winter on screen: it stays until the one asked for is in. */
    let held = winterAt(live.current.pos);
    /**
     * What was new each winter: white light over the middle picture, and the places to keep bright
     * while the rest dims a little. Not with reduced motion.
     */
    const lights = new Map<number, ImageBitmap>();
    let places: Spots | null = null;
    const ask = new AbortController();
    const veil = document.createElement("canvas");
    const vc = veil.getContext("2d");
    if (!still) {
      fetch(SPOTS_SRC, { signal: ask.signal })
        .then((r) => (r.ok ? (r.json() as Promise<Spots>) : null))
        .then((got) => (places = got))
        .catch(() => {});
      fetch(LIGHT_LIST, { signal: ask.signal })
        .then((r) => (r.ok ? (r.json() as Promise<number[]>) : []))
        .then((years) =>
          Promise.all(
            years.map((year) =>
              fetch(lightSrc(year), { signal: ask.signal })
                .then((r) => r.blob())
                .then((b) => createImageBitmap(b))
                .then((bmp) => lights.set(year, bmp)),
            ),
          ),
        )
        .catch(() => {});
    }

    const size = () => {
      cv.width = Math.round(cv.clientWidth * dpr);
      cv.height = Math.round(cv.clientHeight * dpr);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);

    const draw = (shot: Shot, box: Rect, y: number, alpha: number, cam: Camera) => {
      const picture = reel.get(shot, y);
      if (!picture || alpha <= 0.003) return;
      const k = cv.width / cam.w;
      ctx.globalAlpha = alpha;
      ctx.drawImage(
        picture,
        (box.x - cam.x) * k + cv.width / 2,
        (box.y - cam.y) * k + cv.height / 2,
        box.w * k,
        box.h * k,
      );
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, before ? (now - before) / 1000 : 0);
      before = now;
      const s = live.current;
      if (now - wordsAt > 250) {
        wordsAt = now;
        const box = cv.getBoundingClientRect();
        words = [...(dialog.current?.querySelectorAll(WORDS) ?? [])]
          .flatMap((el) => {
            if (el.tagName === "BUTTON") return [el.getBoundingClientRect()];
            const range = document.createRange();
            range.selectNodeContents(el);
            return [...range.getClientRects()];
          })
          .map((r) => new DOMRect(r.x - box.x, r.y - box.y, r.width, r.height));
      }

      const here = FIRST + winterAt(s.pos).i;
      const aspect = cv.width / cv.height;
      // Scrubbing moves the target at once; the camera glides after it.
      const goal = s.down ? 1 : descent(s.pos);
      // The shots wanted: those on screen, where the camera is heading and two winters on. Under one
      // that covers the screen nothing is decoded.
      const shots = new Set<Shot>();
      for (const t of [s.descent, goal, s.down ? 1 : descent(Math.min(LAST, here + 2))]) {
        const list = layersAt(cameraAt(t, aspect), aspect);
        const top = list.findLastIndex((l) => l.covers);
        for (const l of list.slice(Math.max(0, top))) shots.add(l.shot);
      }
      const need = [...shots];
      const shown = layersAt(cameraAt(s.descent, aspect), aspect).map((l) => l.shot);
      reel.keep(here, need, held.i + FIRST, shown);
      const opened = reel.ready(here, need);
      if (opened && !begun) {
        begun = now;
        setShown(true);
        onShown();
      }

      // The counter waits for the first picture, then for each next one.
      if (s.playing && begun && now - begun > 1100) {
        const next = s.pos + pace(s.pos) * dt;
        const into = Math.min(LAST, Math.floor(next) + 1);
        const loaded = next < FIRST || reel.ready(Math.min(LAST, Math.max(FIRST, into)), need);
        s.pos = loaded ? Math.min(LAST, next) : Math.min(next, Math.max(s.pos, Math.floor(s.pos) + 0.12));
        if (s.pos >= LAST - 0.001) {
          s.pos = LAST;
          s.playing = false;
          s.down = true;
          setPlaying(false);
          setEnded(true);
        }
      }

      s.descent = still ? (s.down || descent(s.pos) >= 0.5 ? 1 : 0) : s.descent + (goal - s.descent) * (1 - Math.exp(-dt * 3.2));
      const cam = cameraAt(s.descent, aspect);
      // A slow breath at the start: the country settles into the frame.
      if (!still && begun) cam.w *= 1 + 0.07 * (1 - smooth(0, 7, (now - begun) / 1000)) * (1 - s.descent);
      s.camera = cam;

      ctx.globalAlpha = 1;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, cv.width, cv.height);
      if (opened) held = winterAt(s.pos);
      const { i, mix } = held;
      const y = FIRST + i;
      ctx.imageSmoothingQuality = "high";
      // From the top down, the first layer that covers the screen and has its picture hides the rest:
      // on a phone that halves what is drawn at every frame.
      const layers: Layer[] = layersAt(cam, aspect);
      const top = layers.findLastIndex((l) => l.covers && reel.get(l.shot, y));
      for (const l of layers.slice(Math.max(0, top))) {
        draw(l.shot, l.box, y, l.alpha, cam);
        draw(l.shot, l.box, y + 1, l.alpha * mix, cam);
      }

      // A winter comes in over the one before it (pos from Y - 0.85 to Y): what was new in it lights
      // up slowly, holds and slowly goes; all is out by the end, when everything is built. As it
      // lights, the rest of the picture dims a fifth at most, round soft holes: no flashes.
      const glow = (Y: number) => {
        const u = s.pos - (Y - 0.85);
        return smooth(0, 1.2, u) * (1 - smooth(1.2, 3.5, u)) * (1 - smooth(LAST - 1.5, LAST - 0.2, s.pos));
      };
      const from = Math.ceil(s.pos - 2.65);
      const to = Math.floor(s.pos + 0.85);
      const kc = cv.width / cam.w;
      if (places && vc) {
        if (veil.width !== cv.width || veil.height !== cv.height) {
          veil.width = cv.width;
          veil.height = cv.height;
        }
        let deepest = 0;
        vc.globalCompositeOperation = "source-over";
        vc.fillStyle = "#000";
        vc.fillRect(0, 0, veil.width, veil.height);
        vc.globalCompositeOperation = "destination-out";
        for (let Y = from; Y <= to; Y++) {
          const e = glow(Y);
          if (e <= 0.01) continue;
          for (const [lng, lat, reach] of places[Y] ?? []) {
            const p = project(lng, lat);
            const x = (p.x - cam.x) * kc + cv.width / 2;
            const yy = (p.y - cam.y) * kc + cv.height / 2;
            const r = Math.max(80 * dpr, (reach / 360) * kc * 1.2);
            if (x < -r || yy < -r || x > cv.width + r || yy > cv.height + r) continue;
            deepest = Math.max(deepest, e);
            const hole = vc.createRadialGradient(x, yy, 0, x, yy, r);
            hole.addColorStop(0, `rgba(0, 0, 0, ${e})`);
            hole.addColorStop(0.5, `rgba(0, 0, 0, ${0.7 * e})`);
            hole.addColorStop(1, "rgba(0, 0, 0, 0)");
            vc.fillStyle = hole;
            vc.fillRect(x - r, yy - r, r * 2, r * 2);
          }
        }
        if (deepest > 0.01) {
          ctx.globalAlpha = 0.2 * deepest;
          ctx.drawImage(veil, 0, 0);
        }
      }
      for (let Y = from; Y <= to; Y++) {
        const light = lights.get(Y);
        const e = glow(Y);
        if (!light || e <= 0.01) continue;
        const x = (LIGHT_BOX.x - cam.x) * kc + cv.width / 2;
        const yy = (LIGHT_BOX.y - cam.y) * kc + cv.height / 2;
        ctx.save();
        ctx.globalAlpha = e;
        ctx.drawImage(light, x, yy, LIGHT_BOX.w * kc, LIGHT_BOX.h * kc);
        // A breath more on top: on the dark sea it blooms, on pale ground it hardly shows.
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.65 * e;
        ctx.drawImage(light, x, yy, LIGHT_BOX.w * kc, LIGHT_BOX.h * kc);
        ctx.restore();
      }

      const w = cv.clientWidth;
      const h = cv.clientHeight;
      const k = w / cam.w;
      // All seven from the first picture. Seen from far, Dubai to Umm Al Quwain are a few pixels
      // apart: going north from the south, a name that would sit on one already placed beside it
      // goes up a line. Closer in they part by themselves.
      const on = begun ? smooth(0.3, 1.5, (now - begun) / 1000) : 0;
      const placed: { l: number; r: number; y: number }[] = [];
      const spots = labels.map((el, n) => {
        const x = (points[n].x - cam.x) * k + w / 2;
        const yy = (points[n].y - cam.y) * k + h / 2;
        // A name that would run off the screen goes to the other side of its ring.
        const room = widths[n] + 18;
        const east = SEATS[n].east ? x + room < w : x - room < 0;
        el.classList.toggle("is-east", east);
        el.style.transform = `translate(${x.toFixed(1)}px, ${yy.toFixed(1)}px)`;
        // Its ring leaving the screen, the name goes too, not cut off at the edge.
        const shown = on * smooth(4, 24, Math.min(x, w - x, yy, h - yy));
        return { el, n, x, y: yy, east, shown };
      });
      for (const { el, n, x, y: ring, east, shown } of spots.sort((a, b) => b.y - a.y)) {
        const l = east ? x + 11 : x - 11 - widths[n];
        const r = east ? x + 11 + widths[n] : x - 11;
        let line = ring;
        for (const p of placed) if (p.l < r && l < p.r && line > p.y - LINE) line = p.y - LINE;
        // One off the screen makes no room.
        if (shown > 0.05) placed.push({ l, r, y: line });
        placed.sort((a, b) => b.y - a.y);
        el.style.setProperty("--dy", `${(line - ring).toFixed(1)}px`);
        // A name under the words (the end's buttons on a phone) gives way to them.
        const clear = words.reduce((m, b) => Math.min(m, Math.max(b.left - r, l - b.right, b.top - line - 7, line - 7 - b.bottom)), Infinity);
        el.style.opacity = (shown * smooth(0, 10, clear)).toFixed(3);
      }

      if (fill.current) fill.current.style.transform = `scaleX(${at(s.pos) / 100})`;
      if (knob.current) knob.current.style.left = `${at(s.pos)}%`;
      const counted = yearAt(s.pos);
      if (counted !== lastYear) {
        lastYear = counted;
        setYear(counted);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      reel.destroy();
      ask.abort();
      for (const b of lights.values()) b.close();
    };
  }, [still, onShown]);

  const pick = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    if (r) seek(FOUNDED + ((clientX - r.left) / r.width) * (LAST - FOUNDED));
  };

  const toggle = () => {
    if (!playing && live.current.pos >= LAST) again();
    else play(!playing);
  };

  const dir = dirFor(locale);
  const intro = year < FIRST;
  const finale = ended && year === LAST;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="film-title"
      onCancel={(e) => {
        e.preventDefault();
        leave(false);
      }}
      // A second Esc in a row closes a dialog whatever `cancel` says; the film then goes at once.
      onClose={(e) => {
        if (!e.currentTarget.open) onClose();
      }}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLElement && e.target.closest("button, [role=slider]") && e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        if (e.key === " ") {
          e.preventDefault();
          toggle();
        }
        if (e.key === "ArrowLeft") seek(year - 1);
        if (e.key === "ArrowRight") seek(year + 1);
      }}
      className={`film on-photo ${shown ? "is-shown" : ""} ${leaving ? "is-leaving" : ""}`}
    >
      <canvas ref={canvas} aria-hidden className={`absolute inset-0 size-full ${intro ? "film-grey" : "film-colour"}`} />
      <div aria-hidden className="film-grain" />
      <div aria-hidden className="film-shade" />

      {/* The seats of the emirates, set on the water beside their coast. */}
      <div ref={seats} aria-hidden dir="ltr" className="pointer-events-none absolute inset-0 overflow-hidden">
        {SEATS.map((s) => (
          <span key={s.id} className="film-seat" style={{ opacity: 0 }}>
            <i />
            <b lang={locale}>{emirateName(locale, s.id, s.title)}</b>
          </span>
        ))}
      </div>

      <div dir="ltr" className="film-bar absolute inset-x-0 top-0 flex items-center justify-between text-white">
        <span className="flex items-center gap-3 leading-none">
          <span translate="no" className="text-lg leading-none">
            <span className="font-brand uppercase">SandToCity</span>
          </span>
          <span aria-hidden className="h-3 w-px bg-white/35" />
          <span lang={locale} className="caps text-white/80">
            {copy.badge}
          </span>
        </span>
        <button
          type="button"
          onClick={() => leave(false)}
          aria-label={t.close}
          title={t.close}
          className="grid size-10 place-items-center text-white/75 transition hover:text-white"
        >
          <CloseIcon size={20} />
        </button>
      </div>

      {/* On the open water: the year, how old the country is, the two lines. */}
      <div dir={dir} className="film-words">
        <div className={`film-rise flex items-end gap-4 sm:gap-6 ${intro ? "film-quick" : ""}`} style={{ transitionDelay: "500ms" }}>
          <Figures value={year} className="film-year" />
          <p lang={locale} dir="auto" className="film-age">
            <span className="caps block text-white/60">{film.age}</span>
            <Figures value={year - FOUNDED} className="film-age-figures" />
          </p>
        </div>
        <div className="film-lines">
          <div className={`film-line ${finale ? "" : "is-on"}`} aria-hidden={finale}>
            <h2 id="film-title" lang={locale} dir="auto" className="film-rise font-display film-title" style={{ transitionDelay: "750ms" }}>
              {film.title}
            </h2>
            <p lang={locale} dir="auto" className="film-rise font-sub film-sub" style={{ transitionDelay: "950ms" }}>
              {film.sub}
            </p>
            <p lang={locale} dir="auto" className={`film-since ${intro ? "is-on" : ""}`}>
              {film.since}
            </p>
          </div>
          <div className={`film-line ${finale ? "is-on" : ""}`} aria-hidden={!finale} inert={!finale}>
            <p lang={locale} dir="auto" className="font-display film-title">
              {film.endTitle}
            </p>
            <p lang={locale} dir="auto" className="font-sub film-sub">
              {film.endSub}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button
                type="button"
                onClick={() => leave(true)}
                className="caps inline-flex items-center gap-3 bg-white px-6 py-3.5 text-black transition hover:bg-white/85"
              >
                {film.explore}
                <span aria-hidden className="rtl:rotate-180">
                  →
                </span>
              </button>
              <button type="button" onClick={again} className="caps py-2 text-white/75 underline-offset-[6px] transition hover:text-white hover:underline">
                {film.again}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div dir="ltr" className="film-foot film-rise" style={{ transitionDelay: "1100ms" }}>
        <div className="flex items-start gap-4 sm:gap-6">
          <button
            ref={playButton}
            type="button"
            onClick={toggle}
            aria-label={playing ? t.pause : t.play}
            title={playing ? t.pause : t.play}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-white/45 text-white transition hover:border-white hover:bg-white hover:text-black active:scale-95"
          >
            {playing ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
          </button>
          <div
            ref={track}
            role="slider"
            tabIndex={0}
            aria-label={film.year}
            aria-valuemin={FOUNDED}
            aria-valuemax={LAST}
            aria-valuenow={year}
            className="relative h-10 min-w-0 flex-1 cursor-pointer touch-none select-none outline-none after:absolute after:-inset-x-4 after:inset-y-0 focus-visible:ring-1 focus-visible:ring-white/60"
            onPointerDown={(e) => {
              live.current.dragging = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              pick(e.clientX);
            }}
            onPointerMove={(e) => {
              if (live.current.dragging) pick(e.clientX);
            }}
            onPointerUp={() => {
              live.current.dragging = false;
            }}
            onPointerCancel={() => {
              live.current.dragging = false;
            }}
          >
            {/* Dashed before the first picture from space. */}
            <span aria-hidden className="absolute start-0 top-[19px] border-t border-dashed border-white/40" style={{ width: `${at(FIRST)}%` }} />
            <span aria-hidden className="absolute end-0 top-[19px] h-px bg-white/30" style={{ left: `${at(FIRST)}%` }} />
            <span ref={fill} aria-hidden className="absolute inset-x-0 top-[19px] h-px origin-left bg-white" style={{ transform: "scaleX(0)" }} />
            {TICKS.map((y, i) => (
              <span
                key={y}
                aria-hidden
                className={`absolute top-[26px] whitespace-nowrap font-num text-[10px] leading-none transition-colors duration-500 ${
                  i === 0 ? "" : i === TICKS.length - 1 ? "-translate-x-full" : "-translate-x-1/2"
                } ${year >= y ? "text-white/85" : "text-white/60"}`}
                style={{ left: `${at(y)}%` }}
              >
                {y}
              </span>
            ))}
            <span ref={knob} aria-hidden className="absolute top-[19.5px] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_5px_rgba(255,255,255,0.18)]" />
          </div>
        </div>
        <p className="mt-2 truncate text-[9.5px] leading-snug text-white/60">{ATTRIBUTION}</p>
      </div>
    </dialog>
  );
}
