"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ARCHIVE,
  ARCHIVE_FIRST_YEAR,
  ARCHIVE_LAST_YEAR,
  nearbyPhotos,
  photoById,
  photoMidYear,
  photoThumb,
  photoYears,
  titleWithYears,
  photosForEmirate,
  yearColor,
  type ArchivePhoto,
} from "@/lib/archive";
import { CATALOG, areaAt, areaById, areasForEmirate, frameFor, mediaUrl, nearestArea, nearestFrame, viewSrc, withEmirate } from "@/lib/catalog";
import { useChromeInset } from "@/lib/chrome";
import { EMIRATES, emirateById } from "@/lib/emirates";
import { dirFor } from "@/lib/locale";
import { myYearCopy, ogMine, yearsSince } from "@/lib/my-year";
import { photoCopy } from "@/lib/photo-copy";
import { ogPair } from "@/lib/seo";
import { uae55Copy } from "@/lib/uae55";
import { areaName, emirateName } from "@/lib/messages";
import { buildShareUrl, readShareParams, type ShareParams } from "@/lib/share-link";
import {
  ATTRIBUTION,
  ATTRIBUTION_SHORT,
  MAPBOX_LINKS,
  SATELLITE_ATTRIBUTION,
  SATELLITE_ATTRIBUTION_SHORT,
  SATELLITE_PROVIDER,
  SITE,
  type ViewMode,
} from "@/lib/site";
import { ChevronIcon, CloseIcon, InfoIcon, PauseIcon, PhotoIcon, PhotoOffIcon, PinIcon, PlayIcon, SearchIcon, ShareIcon } from "./icons";
import { LanguageSwitch, useI18n } from "./language";
import MyYearSheet from "./my-year-sheet";
import PhotoCard from "./photo-card";
import type { MarkerStyle } from "./photo-map";
import type { PlaceHit } from "./place-search";
import ShareSheet from "./share-sheet";
import { Uae55Badge } from "./uae55";
import YearTrack from "./year-track";

const PhotoMap = dynamic(() => import("./photo-map"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-ink" />,
});

const CompareMap = dynamic(() => import("./compare-map"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-ink" />,
});

const PLAY_MS = 650;

// Narrow window (small phone, resizable scene on a foldable) or a phone in landscape,
// where the panel is a single row: the year pickers drop the resolution.
// Phones up to 439 px (every iPhone): the year pickers show the year alone, "1990 · 30 m" does not fit.
const NARROW = "(max-width: 439px), (max-height: 520px)";

function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** `since` ("My year") puts the nearest frame to the visitor's year on the left. */
function yearsForArea(id: string, shared: ShareParams | null, since: number | null = null) {
  let current;
  try {
    current = areaById(id);
  } catch {
    return null;
  }
  const yearOk = (year?: number) => year != null && current.frames.some((frame) => frame.year === year);
  // A shared year that is not (or no longer) a frame opens the nearest one, as the link preview
  // does (seo.ogPair), not the first winter: rejected years leave gaps in the list.
  const sharedYear = shared?.year != null && current.frames.length ? nearestFrame(current, shared.year).year : undefined;
  return {
    before: since != null ? nearestFrame(current, since).year : (sharedYear ?? current.defaultBefore),
    after: yearOk(shared?.after) ? shared!.after! : current.defaultAfter,
    sharpNow: !(shared && yearOk(shared.after)),
  };
}

/** The photo's subject lies inside a place's lon/lat frame. */
function inBox(photo: ArchivePhoto, bbox: number[]) {
  const [x0, y0, x1, y1] = bbox;
  return photo.subject.lng >= x0 && photo.subject.lng <= x1 && photo.subject.lat >= y0 && photo.subject.lat <= y1;
}

type Option = { value: string; label: string };

/** Native select (good on phones), styled as a pill with the side's colour. */
function YearSelect({
  label,
  tone,
  value,
  options,
  onChange,
  dir,
}: {
  dir: "ltr" | "rtl";
  label: string;
  tone: "sand" | "gulf";
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  const dot = tone === "sand" ? "bg-sand" : "bg-gulf";
  const text = tone === "sand" ? "text-sand" : "text-gulf";
  return (
    <label dir={dir} className="relative block min-w-0">
      <span className="sr-only">{label}</span>
      <span className={`pointer-events-none absolute start-3 top-1/2 size-2 -translate-y-1/2 rounded-full ${dot}`} />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full cursor-pointer appearance-none truncate rounded-full border border-white/12 bg-white/[0.06] py-2 ps-7 pe-8 max-[359px]:ps-6 max-[359px]:pe-6 text-base font-medium sm:text-sm tabular-nums outline-none transition hover:bg-white/10 focus-visible:border-white/40 ${text}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronIcon size={14} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-white/50 max-[359px]:end-2" />
    </label>
  );
}

export default function Explorer() {
  const { locale, t, href } = useI18n();
  const inset = useChromeInset();
  const firstArea = CATALOG.areas[0];
  const [areaId, setAreaId] = useState(firstArea?.id ?? "marina_palm");
  const [mode, setMode] = useState<ViewMode>("swipe");
  const [sharpNow, setSharpNow] = useState(true);
  const [lookAt, setLookAt] = useState<{ lng: number; lat: number } | null>(null);
  const [photoFilter, setPhotoFilter] = useState<string | "all">("all");
  const [since, setSince] = useState<number | null>(null);
  // false: the year came with someone else's link, so the card speaks about them, not the viewer.
  const [sinceOwn, setSinceOwn] = useState(false);
  const [myYearOpen, setMyYearOpen] = useState(false);

  const area = useMemo(() => {
    try {
      return areaById(areaId);
    } catch {
      return firstArea ? withEmirate(firstArea) : null;
    }
  }, [areaId, firstArea]);

  const frames = useMemo(() => area?.frames ?? [], [area]);
  const [before, setBefore] = useState(area?.defaultBefore ?? 1990);
  const [after, setAfter] = useState(area?.defaultAfter ?? 2026);
  const [playing, setPlaying] = useState(false);
  /** A photo opened from its pin or timeline dot on the Swipe screen. */
  const [swipePhotoId, setSwipePhotoId] = useState<string | null>(null);
  const [creditsOpen, setCreditsOpen] = useState(false);
  /** The bottom panel out of the way, for looking around; the header stays. */
  const [chromeHidden, setChromeHidden] = useState(false);
  // Photo map: dots with a direction tick or thumbnails (remembered on this device).
  const [markerStyle, setMarkerStyle] = useState<MarkerStyle>(() => {
    try {
      return typeof window !== "undefined" && window.localStorage.getItem("stc.photoMarkers") === "thumbs" ? "thumbs" : "dots";
    } catch {
      return "dots";
    }
  });
  const toggleMarkers = () => {
    setMarkerStyle((s) => {
      const next = s === "dots" ? "thumbs" : "dots";
      try {
        window.localStorage.setItem("stc.photoMarkers", next);
      } catch {
        /* private mode: the choice lasts for this visit only */
      }
      return next;
    });
  };
  // Photo pins can cover the place on a phone: one tap hides them (remembered on this device).
  const [pinsHidden, setPinsHidden] = useState(() => {
    try {
      return typeof window !== "undefined" && window.localStorage.getItem("stc.photoPins") === "off";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!chromeHidden) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setChromeHidden(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [chromeHidden]);
  /** The list of places, tucked away like the photo list: the map stays clear until it is asked for. */
  const [placesOpen, setPlacesOpen] = useState(false);
  useEffect(() => {
    if (!placesOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPlacesOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [placesOpen]);
  const togglePins = () => {
    setPinsHidden((hidden) => {
      try {
        window.localStorage.setItem("stc.photoPins", hidden ? "on" : "off");
      } catch {
        /* private mode: the choice lasts for this visit only */
      }
      return !hidden;
    });
  };
  /** An old `mode=animate` link to another place: start playing once that place has loaded. */
  const [queuedPlay, setQueuedPlay] = useState(false);
  /** The visitor's "My year", kept as a mark on the timeline after they move the slider. */
  const [markYear, setMarkYear] = useState<number | null>(null);

  // PastVu-style period filter on the photo map: photos whose date (or date range) overlaps it.
  // The two thumbs are unordered so they can pass each other; the period is their min and max.
  const [thumbA, setThumbA] = useState(ARCHIVE_FIRST_YEAR);
  const [thumbB, setThumbB] = useState(ARCHIVE_LAST_YEAR);
  const yearFrom = Math.min(thumbA, thumbB);
  const yearTo = Math.max(thumbA, thumbB);
  const resetPeriod = () => {
    setThumbA(ARCHIVE_FIRST_YEAR);
    setThumbB(ARCHIVE_LAST_YEAR);
  };
  const periodPct = (y: number) => `${((y - ARCHIVE_FIRST_YEAR) / Math.max(1, ARCHIVE_LAST_YEAR - ARCHIVE_FIRST_YEAR)) * 100}%`;
  const inRange = (p: ArchivePhoto) => p.year <= yearTo && (p.yearTo ?? p.year) >= yearFrom;
  const archivePhotos = useMemo(
    () =>
      photosForEmirate(photoFilter)
        .filter((p) => p.year <= yearTo && (p.yearTo ?? p.year) >= yearFrom)
        .sort((a, b) => a.year - b.year),
    [photoFilter, yearFrom, yearTo],
  );
  const [photoId, setPhotoId] = useState<string | null>(ARCHIVE.photos[0]?.id ?? null);
  /** The photo card tucked away: the picked spot keeps its view wedge and thumbnail on the map. */
  const [cardHidden, setCardHidden] = useState(false);
  /** Wide screens: every photo of the current filter in a list beside the map (remembered on this device). */
  const [listOpen, setListOpen] = useState(() => {
    try {
      return typeof window === "undefined" || window.localStorage.getItem("stc.photoList") !== "off";
    } catch {
      return true;
    }
  });
  const toggleList = () => {
    setListOpen((open) => {
      try {
        window.localStorage.setItem("stc.photoList", open ? "off" : "on");
      } catch {
        /* private mode: the choice lasts for this visit only */
      }
      return !open;
    });
  };
  const listRef = useRef<HTMLUListElement>(null);
  // The picked photo stays in sight in the list, also when it was picked on the map.
  useEffect(() => {
    if (mode !== "photos" || !listOpen || !photoId) return;
    listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(photoId)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [mode, listOpen, photoId]);
  const [place, setPlace] = useState<PlaceHit | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [urlReady, setUrlReady] = useState(false);
  const [queuedShare, setQueuedShare] = useState<ShareParams | null>(null);
  const [yearArea, setYearArea] = useState(firstArea?.id ?? "marina_palm");
  const [seenFilter, setSeenFilter] = useState<string | "all">("all");
  // The path of the page being rendered. During a client-side navigation the address bar
  // still shows the previous page while this renders, so never build URLs from it here.
  const pathname = usePathname();
  const [booted, setBooted] = useState(false);
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);

  const mapFocus = useMemo(() => {
    if (photoFilter === "all") return { center: [54.5, 24.4] as [number, number], zoom: 7.2 };
    const e = emirateById(photoFilter);
    return { center: e.center, zoom: e.zoom };
  }, [photoFilter]);

  if (yearArea !== areaId) {
    const shared = queuedShare;
    const next = yearsForArea(areaId, shared, since);
    setYearArea(areaId);
    // A photo opened from another place's card stays open if it shows this place.
    setSwipePhotoId((cur) => {
      const p = cur ? photoById(cur) : undefined;
      const next = CATALOG.areas.find((a) => a.id === areaId);
      return p && next && inBox(p, next.bbox) ? cur : null;
    });
    if (shared) setQueuedShare(null);
    if (next) {
      setBefore(next.before);
      setAfter(next.after);
      setSharpNow(next.sharpNow);
      setPlaying(queuedPlay);
      setQueuedPlay(false);
    }
  }

  const rangeKey = `${yearFrom}-${yearTo}`;
  const [seenRange, setSeenRange] = useState(rangeKey);
  if (seenFilter !== photoFilter || seenRange !== rangeKey) {
    setSeenFilter(photoFilter);
    setSeenRange(rangeKey);
    const list = photosForEmirate(photoFilter).filter(inRange).sort((a, b) => a.year - b.year);
    setPhotoId((current) => {
      if (list.length === 0) return null;
      return current && list.some((p) => p.id === current) ? current : list[0].id;
    });
  }

  /** Restore the view a link or a shared URL asks for: place, years, mode, photo, pin. */
  const bootFrom = (search: string) => {
    setBooted(true);
    setUrlReady(true);
    if (search) {
      const shared = readShareParams(search);
      const tile = (() => {
        if (shared.area) {
          try {
            return areaById(shared.area);
          } catch {
            return undefined;
          }
        }
        return shared.lat != null && shared.lng != null ? areaAt(shared.lng, shared.lat) : undefined;
      })();
      setSince(shared.since ?? null);
      setMarkYear(shared.since ?? null);
      setSinceOwn(false);
      // "/?my=1" (the About page button) opens the question straight away.
      if (new URLSearchParams(search).get("my") === "1") setMyYearOpen(true);
      if (tile) {
        if (tile.id !== areaId) {
          setQueuedShare(shared);
          setAreaId(tile.id);
        } else {
          const next = yearsForArea(tile.id, shared, shared.since ?? null);
          if (next) {
            setBefore(next.before);
            setAfter(next.after);
            setSharpNow(next.sharpNow);
          }
        }
      }
      // The timelapse is now the play button on the Swipe screen: old `mode=animate` links play there.
      if (shared.mode === "animate") {
        setMode("swipe");
        if (tile && tile.id !== areaId) setQueuedPlay(true);
        else setPlaying(true);
      } else if (shared.mode) setMode(shared.mode);
      if (shared.photo) {
        const photo = photoById(shared.photo);
        if (photo) {
          setPhotoId(photo.id);
          setPhotoFilter(photo.emirate ?? "all");
          setSeenFilter(photo.emirate ?? "all");
          setMode("photos");
        }
      }
      if (shared.lat != null && shared.lng != null) {
        setPlace({ lat: shared.lat, lng: shared.lng, label: shared.label || "" });
        setLookAt({ lng: shared.lng, lat: shared.lat });
        if (!shared.mode) setMode("swipe");
      } else {
        // A link into the map without a pin: drop the pin of an earlier address search.
        setPlace(null);
        setLookAt(null);
      }
    }
  };

  // The query this view last read from or wrote to the address bar.
  const syncedSearch = useRef<string | null>(null);
  // Each read of the address gets a number. The URL-writing effect below only writes state
  // rendered after the latest read, so the view from before a read never reaches the address
  // bar (React runs effects twice in development, and a revealed page runs them again).
  const latestBoot = useRef(0);
  const [bootSeq, setBootSeq] = useState(0);

  // Read the address after the navigation has committed, never during render: a link from
  // a place page ("Compare 1990 ↔ 2026") renders this page while the address bar still shows
  // the place page. The effect also runs again when Next shows this page from its cache
  // (cacheComponents keeps visited pages alive), so a second link into the map applies its
  // own place and years instead of the old view. Back to the same address keeps the view.
  useEffect(() => {
    const search = window.location.search;
    if (search === syncedSearch.current) return;
    syncedSearch.current = search;
    latestBoot.current += 1;
    setBootSeq(latestBoot.current);
    bootFrom(search);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on mount and on every reveal, not on state changes
  }, []);

  // Play on the Swipe screen: the old side steps through every winter and stops at the last.
  useEffect(() => {
    if (mode !== "swipe" || !playing || frames.length === 0) return;
    const timer = setInterval(() => {
      setBefore((year) => {
        const i = frames.findIndex((f) => f.year >= year);
        const next = frames[i + 1];
        if (!next) {
          setPlaying(false);
          return year;
        }
        return next.year;
      });
    }, PLAY_MS);
    return () => clearInterval(timer);
  }, [mode, playing, frames]);

  const beforeFrame = area ? (frameFor(area, before) ?? nearestFrame(area, before)) : null;
  const afterFrame = area ? (frameFor(area, after) ?? nearestFrame(area, after)) : null;
  const selectedPhoto = photoId ? photoById(photoId) : undefined;

  // On mobile data a frame starts loading only when it is due, and play blinks.
  // Fetch the next winter while the current one is on screen.
  const beforeIdx = beforeFrame ? frames.findIndex((f) => f.year === beforeFrame.year) : -1;
  const nextBefore = beforeIdx >= 0 ? frames[beforeIdx + 1] : undefined;
  const nextSrc = mode === "swipe" && playing && nextBefore ? viewSrc(nextBefore) : "";
  useEffect(() => {
    if (nextSrc) new Image().src = nextSrc;
  }, [nextSrc]);

  const writePlaceUrl = (hit: PlaceHit | null) => {
    const url = new URL(window.location.href);
    if (!hit) {
      url.searchParams.delete("lat");
      url.searchParams.delete("lng");
      url.searchParams.delete("label");
    } else {
      url.searchParams.set("lat", hit.lat.toFixed(5));
      url.searchParams.set("lng", hit.lng.toFixed(5));
      url.searchParams.set("label", hit.label);
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  };

  const clearPlace = () => {
    setPlace(null);
    setLookAt(null);
    writePlaceUrl(null);
  };

  const goToPlace = (hit: PlaceHit) => {
    setPlace(hit);
    writePlaceUrl(hit);
    setLookAt({ lng: hit.lng, lat: hit.lat });
    const tile = areaAt(hit.lng, hit.lat);
    if (tile) setAreaId(tile.id);
    setMode("swipe");
  };

  // Swap the two sides. "Now" is the live picture, not a frame, so it cannot go left:
  // the left side then takes the newest winter and the right side the old year.
  const swapSides = () => {
    if (!beforeFrame) return;
    const right = sharpNow || !afterFrame ? frames.at(-1)?.year : afterFrame.year;
    if (right == null) return;
    setSince(null);
    setSharpNow(false);
    setAfter(beforeFrame.year);
    setBefore(right);
  };

  const openNearest = () => {
    if (!place) return;
    setAreaId(nearestArea(place.lng, place.lat).id);
    setLookAt(null);
    setMode("swipe");
  };

  /** The one entry question: a place alone opens it as a search does, a year (with or without a place) is "My year". */
  const showEntry = (year: number | null, hit: PlaceHit | null) => {
    setMyYearOpen(false);
    if (year != null) showMyYear(year, hit);
    else if (hit) goToPlace(hit);
  };

  /** "My year": the visitor's year on the left, today on the right, their pin if they gave one. */
  const showMyYear = (year: number, hit: PlaceHit | null) => {
    setMyYearOpen(false);
    setSince(year);
    setMarkYear(year);
    setSinceOwn(true);
    setMode("swipe");
    setPlaying(false);
    setSharpNow(true);
    const tile = hit ? areaAt(hit.lng, hit.lat) : undefined;
    if (hit) {
      setPlace(hit);
      writePlaceUrl(hit);
      setLookAt({ lng: hit.lng, lat: hit.lat });
    }
    // Another tile: the area-change block above picks the frame from `since`.
    if (tile && tile.id !== areaId) setAreaId(tile.id);
    else if (area) setBefore(nearestFrame(area, year).year);
  };

  /** The place in the photo on the Swipe map: its nearest winter on the left, today on the right. */
  const spaceArea = selectedPhoto ? areaAt(selectedPhoto.subject.lng, selectedPhoto.subject.lat) : undefined;
  const spaceYear = spaceArea && selectedPhoto ? nearestFrame(spaceArea, photoMidYear(selectedPhoto)).year : null;
  /** A nearby photo may be outside the emirate or period filter: widen both so its pin shows. */
  const pickPhoto = (id: string) => {
    const next = photoById(id);
    if (!next) return;
    setPhotoId(id);
    if (!archivePhotos.some((p) => p.id === id)) {
      setPhotoFilter("all");
      resetPeriod();
    }
  };
  const showFromSpace = () => {
    if (!selectedPhoto || !spaceArea || spaceYear == null) return;
    setMode("swipe");
    setPlaying(false);
    setSince(null);
    setSinceOwn(false);
    setSharpNow(true);
    // Orbital shots show the whole frame; a street photo zooms to what it shows.
    setLookAt(selectedPhoto.kind === "orbital" ? null : { lng: selectedPhoto.subject.lng, lat: selectedPhoto.subject.lat });
    if (spaceArea.id !== areaId) {
      setQueuedShare({ year: spaceYear });
      setAreaId(spaceArea.id);
    } else {
      setBefore(spaceYear);
    }
  };

  /** Archive photos whose subject lies inside this place's frame, oldest first. */
  const placePhotos = useMemo(
    () => (area ? ARCHIVE.photos.filter((p) => inBox(p, area.bbox)).sort((a, b) => a.year - b.year) : []),
    [area],
  );
  const swipePhoto = mode === "swipe" && swipePhotoId ? photoById(swipePhotoId) : undefined;
  // The other places, like regions on a game map: outlined, and on the old side their winter of the
  // same year, so changing the year moves the whole visible map, not one rectangle.
  const beforeYear = beforeFrame?.year;
  const neighbours =
    !area || beforeYear == null
      ? []
      : CATALOG.areas
          .filter((a) => a.id !== area.id && a.frames.length > 0)
          .map((a) => {
            const f = nearestFrame(a, beforeYear);
            return {
              id: a.id,
              bbox: [a.bbox[0], a.bbox[1], a.bbox[2], a.bbox[3]] as [number, number, number, number],
              // A winter years away would pass for this year: show only the outline then.
              src: Math.abs(f.year - beforeYear) <= 3 ? viewSrc(f) : "",
              name: areaName(locale, a.id, a.title),
            };
          });
  const [centerPlaceId, setCenterPlaceId] = useState<string | null>(null);
  const centerPlace = centerPlaceId && centerPlaceId !== areaId ? neighbours.find((n) => n.id === centerPlaceId) : undefined;
  /** Make another place the open one, keeping the year on the old side. */
  const pickPlace = (id: string) => {
    if (id === areaId) return;
    setPlaying(false);
    clearPlace();
    if (beforeYear != null) setQueuedShare({ year: beforeYear });
    setCenterPlaceId(null);
    setAreaId(id);
  };
  /** Open a photo on the Swipe screen: its place, and the winter nearest to when it was taken. */
  const openSwipePhoto = (id: string) => {
    const photo = photoById(id);
    if (!photo) return;
    setPlaying(false);
    setSince(null);
    setSwipePhotoId(id);
    const tile = areaAt(photo.subject.lng, photo.subject.lat);
    if (tile && tile.id !== areaId) {
      setQueuedShare({ year: photoMidYear(photo) });
      setAreaId(tile.id);
    } else if (area) {
      setBefore(nearestFrame(area, photoMidYear(photo)).year);
    }
  };
  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    // From the last winter, start again at the first.
    if (beforeIdx >= frames.length - 1 && frames[0]) setBefore(frames[0].year);
    setSince(null);
    setSwipePhotoId(null);
    setPlaying(true);
  };

  const shareYear = beforeFrame?.year;
  const shareUrl =
    typeof window === "undefined"
      ? SITE.url
      : buildShareUrl(`${window.location.origin}${pathname}`, {
          areaId,
          mode,
          year: mode === "photos" ? selectedPhoto?.year : shareYear,
          after: mode === "swipe" && !sharpNow ? afterFrame?.year : undefined,
          photoId: mode === "photos" ? photoId : null,
          place,
          since: mode === "swipe" ? since : null,
        });

  useEffect(() => {
    if (!urlReady || bootSeq !== latestBoot.current || typeof window === "undefined") return;
    syncedSearch.current = new URL(shareUrl).search;
    if (window.location.href !== shareUrl) window.history.replaceState(null, "", shareUrl);
  }, [urlReady, shareUrl, bootSeq]);

  const openShare = () => {
    window.history.replaceState(null, "", shareUrl);
    setPlaying(false);
    setShareOpen(true);
  };

  const located = place ? areaAt(place.lng, place.lat) : undefined;
  const nearest = place && !located ? nearestArea(place.lng, place.lat) : null;

  const placeTitle = area ? areaName(locale, area.id, area.title) : t.uae;
  const photoTitle = selectedPhoto ? (photoCopy(locale, selectedPhoto.id)?.title ?? selectedPhoto.title) : "";
  const myYear = myYearCopy(locale);
  const future = uae55Copy(locale);
  const mine = mode === "swipe" && since != null && beforeFrame ? since : null;
  const shareTitleText =
    mine != null
      ? myYear.shareTitle(placeTitle, mine)
      : mode === "photos" && selectedPhoto
      ? titleWithYears(photoTitle, selectedPhoto, " · ", dirFor(locale) === "rtl")
      : mode === "swipe" && beforeFrame
        ? `${placeTitle} · ${beforeFrame.year} → ${sharpNow ? t.now : (afterFrame?.year ?? "")}`
        : placeTitle;
  // A link can open any of the 25 places; the chip row starts at the first one. Bring the
  // selected chip into view (scrollIntoView also handles right-to-left rows).
  const chipRow = useRef<HTMLDivElement>(null);
  const chipsPlaced = useRef(false);
  // Centre the chosen chip by scrolling the row itself. scrollIntoView also nudges the page and its
  // smooth animation was cut short while the map loaded, leaving the chosen place off screen.
  // The first placement jumps; later ones (a tap on a chip) glide.
  useEffect(() => {
    const row = chipRow.current;
    const active = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !active) return;
    const left = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
    row.scrollTo({ left, behavior: chipsPlaced.current ? "smooth" : "instant" });
    chipsPlaced.current = true;
  }, [areaId, mode, photoFilter, booted]);

  // The server sets the tab title for the address it was asked for. Choosing another place,
  // year or photo on the map changes the view, so the title follows it (same wording).
  const docTitle =
    mine != null
      ? shareTitleText
      : mode === "photos" && selectedPhoto
      ? titleWithYears(photoTitle, selectedPhoto, " · ", dirFor(locale) === "rtl")
      : mode === "photos"
      ? // No photo picked (card closed, or none in the chosen years): not the Swipe place title.
        t.seo.siteTitle
      : area && beforeFrame && frames.length && mode === "swipe"
        ? // Against "Now" the pair is the chosen year and the newest winter, as in the server title.
          t.seo.placeTitle(placeTitle, beforeFrame.year, (sharpNow ? undefined : afterFrame?.year) ?? frames.at(-1)!.year)
        : area && frames.length
          ? t.seo.placeTitle(placeTitle, frames[0].year, frames.at(-1)!.year)
          : t.seo.siteTitle;
  useEffect(() => {
    if (booted) document.title = docTitle;
  }, [booted, docTitle]);

  const geo = place
    ? { lat: place.lat, lng: place.lng }
    : mode === "photos" && selectedPhoto
      ? { lat: selectedPhoto.subject.lat, lng: selectedPhoto.subject.lng }
      : area
        ? { lat: (area.bbox[1] + area.bbox[3]) / 2, lng: (area.bbox[0] + area.bbox[2]) / 2 }
        : null;
  const coords = geo ? `${geo.lat.toFixed(5)}, ${geo.lng.toFixed(5)}` : null;
  const showsEsri = mode === "photos" || (mode === "swipe" && sharpNow);
  const notice = [
    mode === "photos" && selectedPhoto ? `${selectedPhoto.credit}. ${selectedPhoto.license}` : "",
    ATTRIBUTION,
    showsEsri ? SATELLITE_ATTRIBUTION : "",
  ]
    .filter(Boolean)
    .join("\n");
  const shareBlurb = [shareTitleText, mine != null ? myYear.invite : coords].filter(Boolean).join("\n");
  const shareCaption = [shareBlurb, shareUrl, notice].filter(Boolean).join("\n\n");
  const mineCard = mine != null && area ? ogMine(area.id, mine) : null;
  // The point of the site is the comparison, so a shared place is the before | after card
  // (old winter next to the newest one, drawn at build time like the link preview), not one frame.
  const pairCard = area && beforeFrame && frames.length > 1 ? ogPair(area.id, beforeFrame.year) : null;
  const shareStill =
    mineCard && area && mine != null
      ? { href: mineCard, filename: `sandtocity-${area.id}-${mine}.jpg`, label: myYear.cardLabel }
      : mode === "photos" && selectedPhoto
      ? { href: selectedPhoto.src, filename: `${selectedPhoto.id}.jpg`, label: t.downloadPhoto }
      : pairCard && area
        ? {
            href: pairCard.path,
            filename: `sandtocity-${area.id}-${pairCard.before}-${pairCard.last}.jpg`,
            label: t.downloadPair(pairCard.before, pairCard.last),
          }
        : null;
  const shareVideo =
    mode !== "photos" && area ? { href: mediaUrl(area.video), filename: `${area.id}-timelapse.mp4`, label: t.downloadVideo } : null;

  const unit = t.metreUnit;
  const yearLabel = (f: { year: number; metres: number }) => (narrow ? `${f.year}` : `${f.year} · ${f.metres} ${unit}`);
  // The place is on its own button and the years on the timeline: only the photo screen needs a hint.
  const subtitle = mode === "photos" ? t.photosHint : null;

  const currentEmirate = area ? withEmirate(area).emirate : EMIRATES[0].id;
  /** Sand to city: every winter from the first, so something visibly happens (the UAE 55 badge). */
  const watchAll =
    mode === "swipe" && frames.length > 0
      ? () => {
          setSince(null);
          setSwipePhotoId(null);
          setBefore(frames[0].year);
          setPlaying(true);
        }
      : undefined;
  const pickArea = (id: string) => {
    if (id !== areaId) {
      clearPlace();
      setAreaId(id);
    }
    // Wide screens keep the list beside the map, as the photo list stays; on phones it covers the map.
    if (!window.matchMedia("(min-width: 1024px)").matches) setPlacesOpen(false);
  };
  const placeButton = (className: string) => (
    <button
      type="button"
      onClick={() => setPlacesOpen((open) => !open)}
      aria-expanded={placesOpen}
      aria-controls="place-list"
      className={`min-w-0 max-w-full items-center gap-1.5 rounded-full border px-3 py-2 text-xs backdrop-blur-md transition sm:py-1.5 ${
        placesOpen ? "border-gulf/80 bg-gulf/20" : "border-white/15 bg-ink/60 hover:border-gulf/60"
      } ${className}`}
    >
      <PinIcon size={13} className="shrink-0 text-gulf" />
      {area && <span className="shrink-0 text-white/55">{emirateName(locale, currentEmirate, emirateById(currentEmirate).title)}</span>}
      <span className="truncate font-medium text-gulf">{placeTitle}</span>
      <ChevronIcon size={13} className={`shrink-0 text-white/60 transition ${placesOpen ? "rotate-180" : ""}`} />
    </button>
  );

  const chip = (active: boolean, tone: "sand" | "gulf") =>
    `shrink-0 rounded-full border px-3 py-2 text-xs transition backdrop-blur-md sm:py-1.5 ${
      active
        ? tone === "sand"
          ? "border-sand/80 bg-sand/20 text-sand"
          : "border-gulf/80 bg-gulf/20 text-gulf"
        : "border-white/12 bg-ink/55 text-white/75 hover:border-white/35 hover:text-white"
    }`;

  // One short credit line that names the visible imagery (Esri / Mapbox must stay on the map);
  // the info button opens the full list. The full line also goes with every shared picture.
  const creditRow = (className: string) => (
    <div className={`flex items-start gap-1.5 text-[9.5px] leading-snug text-white/35 short:text-[9px] sm:text-[10px] ${className}`}>
      <p className={`min-w-0 flex-1 ${creditsOpen ? "" : "truncate"}`}>
        {showsEsri && SATELLITE_PROVIDER === "mapbox" ? (
          <>
            {MAPBOX_LINKS.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noopener" className="mr-1.5 underline-offset-2 hover:underline">
                {l.label}
              </a>
            ))}
            <a href="https://www.mapbox.com/" target="_blank" rel="noopener" aria-label="Mapbox" className="mr-1.5 inline-block align-middle">
              {/* eslint-disable-next-line @next/next/no-img-element -- Mapbox requires its wordmark unaltered */}
              <img src="/mapbox-logo.svg" alt="Mapbox" width={66} height={17} />
            </a>
            {" · "}
          </>
        ) : null}
        {showsEsri && SATELLITE_PROVIDER === "esri" ? `${creditsOpen ? SATELLITE_ATTRIBUTION : SATELLITE_ATTRIBUTION_SHORT} · ` : ""}
        {creditsOpen ? ATTRIBUTION : ATTRIBUTION_SHORT}
        {mode === "photos" ? ` · ${t.photoCredit}` : ""}
      </p>
      <button
        type="button"
        onClick={() => setCreditsOpen((v) => !v)}
        aria-expanded={creditsOpen}
        aria-label={t.credit}
        title={t.credit}
        className="-my-0.5 grid size-5 shrink-0 place-items-center rounded-full text-white/45 hover:bg-white/10 hover:text-white"
      >
        {creditsOpen ? <CloseIcon size={11} /> : <InfoIcon size={12} />}
      </button>
    </div>
  );
  const rightSelect = (
    <YearSelect
      dir={dirFor(locale)}
      label={t.rightSide}
      tone="gulf"
      value={sharpNow || !afterFrame ? "now" : String(afterFrame.year)}
      options={[
        { value: "now", label: narrow ? t.now : t.nowOption },
        ...frames
          .slice()
          .reverse()
          .map((f) => ({ value: String(f.year), label: yearLabel(f) })),
      ]}
      onChange={(v) => {
        if (v === "now") setSharpNow(true);
        else {
          setSharpNow(false);
          setAfter(Number(v));
        }
      }}
    />
  );
  return (
    <div
      className={`relative h-dvh w-full overflow-hidden bg-ink text-white ${mode === "photos" && listOpen ? "lg:[--photo-list-room:20rem]" : ""}`}
    >
      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={shareTitleText}
        blurb={shareBlurb}
        caption={shareCaption}
        url={shareUrl}
        coords={coords}
        mapsUrl={geo ? `https://www.google.com/maps?q=${geo.lat},${geo.lng}` : null}
        osmUrl={geo ? `https://www.openstreetmap.org/?mlat=${geo.lat}&mlon=${geo.lng}#map=16/${geo.lat}/${geo.lng}` : null}
        notice={notice}
        still={shareStill}
        video={shareVideo}
      />
      <MyYearSheet key={myYearOpen ? "open" : "closed"} open={myYearOpen} initialYear={since} onClose={() => setMyYearOpen(false)} onShow={showEntry} />
      <h1 className="sr-only">{t.srTitle}</h1>
      <div className="atmosphere" aria-hidden />

      <div className="absolute inset-0 z-0">
        {booted && mode === "swipe" && area && beforeFrame && afterFrame && (
          <CompareMap
            beforeSrc={viewSrc(beforeFrame)}
            afterSrc={viewSrc(afterFrame)}
            sharpNow={sharpNow}
            bbox={[area.bbox[0], area.bbox[1], area.bbox[2], area.bbox[3]]}
            beforeYear={beforeFrame.year}
            beforeLabel={`${beforeFrame.year}`}
            afterLabel={`${afterFrame.year}`}
            lookAt={lookAt}
            pin={place ? { lng: place.lng, lat: place.lat, label: place.label || t.yourPlace } : null}
            photos={(pinsHidden ? [] : placePhotos).map((p) => ({
              id: p.id,
              lng: p.shotFrom.lng,
              lat: p.shotFrom.lat,
              src: photoThumb(p),
              years: photoYears(p),
              label: titleWithYears(photoCopy(locale, p.id)?.title ?? p.title, p, ", "),
              color: yearColor(p.year),
            }))}
            activePhoto={swipePhotoId}
            onPhoto={openSwipePhoto}
            neighbours={neighbours}
            onPickPlace={pickPlace}
            onCenterPlace={setCenterPlaceId}
          />
        )}
        {mode === "photos" && (
          <PhotoMap
            photos={archivePhotos}
            selectedId={photoId}
            onSelect={setPhotoId}
            focus={mapFocus}
            userPin={place}
            frameUser={false}
            cardOpen={!cardHidden}
            onOpenCard={() => setCardHidden(false)}
            markerStyle={markerStyle}
          />
        )}
      </div>

      {swipePhoto && (
        <PhotoCard
          photo={swipePhoto}
          onClose={() => setSwipePhotoId(null)}
          bottom={inset.bottom}
          top={inset.top + 8}
          nearby={nearbyPhotos(swipePhoto)}
          onPick={openSwipePhoto}
          compact
        />
      )}

      {mode === "photos" && selectedPhoto && !cardHidden && (
        <PhotoCard
          photo={selectedPhoto}
          onClose={() => setPhotoId(null)}
          onHide={() => setCardHidden(true)}
          bottom={inset.bottom}
          // On phones the card spans the width and must clear the old-map button under the header.
          top={narrow ? inset.top + 32 : inset.top + 8}
          space={spaceYear != null ? { year: spaceYear, onShow: showFromSpace } : null}
          nearby={nearbyPhotos(selectedPhoto)}
          onPick={pickPhoto}
        />
      )}

      {/* Wide screens: the whole filtered set as a list at the end side, away from the card. */}
      {mode === "photos" &&
        (listOpen ? (
          <aside
            data-photo-list
            aria-label={t.photosCount(archivePhotos.length)}
            className="pointer-events-auto absolute end-5 z-20 hidden w-[18.5rem] flex-col overflow-hidden rounded-2xl border border-white/12 bg-ink/88 shadow-2xl backdrop-blur-xl lg:flex"
            style={{ top: inset.top + 8, bottom: inset.bottom }}
          >
            <div className="flex items-center gap-2 border-b border-white/8 py-2 ps-3.5 pe-2">
              <p className="min-w-0 flex-1 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-white/55">
                {t.photosCount(archivePhotos.length)}
              </p>
              <button
                type="button"
                onClick={toggleList}
                aria-label={t.photoListHide}
                title={t.photoListHide}
                className="grid size-7 shrink-0 place-items-center rounded-full text-white/55 hover:bg-white/10 hover:text-white"
              >
                <ChevronIcon size={15} className="-rotate-90 rtl:rotate-90" />
              </button>
            </div>
            {archivePhotos.length === 0 ? (
              <p className="p-3.5 text-xs text-white/60">
                {t.photosNone}{" "}
                <button type="button" onClick={resetPeriod} className="text-gulf underline underline-offset-2 hover:text-sand">
                  {t.photosAllYears}
                </button>
              </p>
            ) : (
              <ul ref={listRef} className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-1.5 [scrollbar-width:thin]">
                {archivePhotos.map((p) => {
                  const c = photoCopy(locale, p.id);
                  const active = photoId === p.id;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        data-id={p.id}
                        onClick={() => {
                          setPhotoId(p.id);
                          setCardHidden(false);
                        }}
                        aria-pressed={active}
                        className={`flex w-full items-center gap-2.5 rounded-xl p-1.5 text-start transition ${
                          active ? "bg-sand/15 ring-1 ring-sand/60" : "hover:bg-white/[0.06]"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoThumb(p)}
                          alt=""
                          loading="lazy"
                          className="h-12 w-16 shrink-0 rounded-lg border-2 object-cover"
                          style={{ borderColor: yearColor(p.year) }}
                        />
                        <span className="min-w-0 flex-1">
                          <span dir="ltr" className="block font-mono text-[10px] tabular-nums" style={{ color: yearColor(p.year) }}>
                            {photoYears(p)}
                          </span>
                          <span className={`line-clamp-2 text-xs leading-snug ${active ? "text-sand" : "text-white/85"}`}>
                            {c?.title ?? p.title}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>
        ) : (
          <button
            type="button"
            onClick={toggleList}
            aria-label={t.photoListShow}
            title={t.photoListShow}
            className="pointer-events-auto absolute end-5 z-20 hidden items-center gap-1.5 rounded-full border border-white/15 bg-ink/80 px-3 py-1.5 text-xs text-white/85 shadow-lg backdrop-blur-md hover:bg-ink lg:inline-flex"
            style={{ top: inset.top + 8 }}
          >
            <ChevronIcon size={13} className="rotate-90 rtl:-rotate-90" />
            {t.photosCount(archivePhotos.length)}
          </button>
        ))}

      {/* Every place, by emirate, beside the map: shown and hidden like the photo list. */}
      {mode !== "photos" && placesOpen && !chromeHidden && (
        <aside
          id="place-list"
          aria-label={t.places}
          className="pointer-events-auto absolute inset-x-3 z-30 flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-ink/90 shadow-2xl backdrop-blur-xl animate-fade sm:inset-x-auto sm:start-5 sm:w-[20rem]"
          style={{ top: inset.top - 4, bottom: inset.bottom }}
        >
          <div className="flex items-center gap-2 border-b border-white/8 py-2 ps-3.5 pe-2">
            <Link href={href("/places")} className="min-w-0 flex-1 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-white/55 hover:text-sand">
              {t.places} · {CATALOG.areas.length}
            </Link>
            <button
              type="button"
              onClick={() => setPlacesOpen(false)}
              aria-label={t.close}
              title={t.close}
              className="grid size-7 shrink-0 place-items-center rounded-full text-white/55 hover:bg-white/10 hover:text-white"
            >
              <CloseIcon size={14} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-1.5 [scrollbar-width:thin]">
            {EMIRATES.filter((e) => areasForEmirate(e.id).length).map((e) => (
              <section key={e.id} className="mb-1.5 last:mb-0">
                <p className="px-2 pb-1 pt-2 text-[11px] font-medium text-sand/80">{emirateName(locale, e.id, e.title)}</p>
                <ul className="space-y-0.5">
                  {areasForEmirate(e.id).map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        aria-pressed={a.id === areaId}
                        onClick={() => pickArea(a.id)}
                        className={`w-full rounded-xl px-2.5 py-2 text-start text-xs transition sm:py-1.5 ${
                          a.id === areaId ? "bg-gulf/15 text-gulf ring-1 ring-gulf/60" : "text-white/80 hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        {areaName(locale, a.id, a.title)}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </aside>
      )}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-ink/90 via-ink/45 to-transparent pb-5 ps-[max(0.75rem,env(safe-area-inset-left))] pe-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:ps-5 sm:pe-5 sm:pt-4">
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-4">
          <div className="min-w-0 flex-1 lg:flex-none">
            <div className="flex items-center gap-2">
              <Link
                href={href("/")}
                className="font-brand min-w-0 truncate text-2xl leading-none tracking-tight text-sand max-[359px]:text-xl sm:text-[1.75rem]"
              >
                {SITE.name}
              </Link>
              <Uae55Badge onWatch={watchAll} />
            </div>
            {subtitle && <p className="mt-1 truncate text-[11px] text-white/60 short:hidden sm:text-xs">{subtitle}</p>}
          </div>
          {mode !== "photos" && placeButton("hidden lg:inline-flex lg:max-w-xs xl:max-w-sm")}
          <button
            type="button"
            onClick={() => setMyYearOpen(true)}
            className="hidden min-w-0 flex-1 items-center gap-2 rounded-full border border-white/15 bg-ink/60 px-4 py-2 text-start text-sm text-white/60 backdrop-blur-md transition hover:border-sand/50 hover:text-white lg:flex lg:max-w-md"
          >
            <SearchIcon size={15} className="shrink-0" />
            <span className="truncate">{myYear.cta}</span>
          </button>
          {/* Two sections and About; how it works is linked from About. */}
          <nav className="hidden shrink-0 items-center gap-1 sm:flex lg:ms-auto">
            <Link href={href("/places")} className="rounded-full px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white">
              {t.places}
            </Link>
            <Link href={href("/photos")} className="rounded-full px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white">
              {t.modes.photos}
            </Link>
            <Link href={href("/about")} className="rounded-full px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white">
              {t.about}
            </Link>
          </nav>
          <button
            type="button"
            onClick={() => setMyYearOpen(true)}
            aria-label={myYear.cta}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-ink/60 sm:size-9 text-white/85 backdrop-blur-md lg:hidden"
          >
            <SearchIcon size={16} />
          </button>
          <Link
            href={href("/about")}
            aria-label={t.about}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-ink/60 sm:size-9 text-white/85 backdrop-blur-md sm:hidden"
          >
            <InfoIcon size={17} />
          </Link>
          <LanguageSwitch />
        </div>

        {/* Narrow screens: the place button gets its own row under the logo. */}
        {mode !== "photos" && <div className="pointer-events-auto mt-2.5 flex short:mt-1.5 sm:mt-3 lg:hidden">{placeButton("flex")}</div>}

        {mode === "photos" && (
          <div
            ref={chipRow}
            className="pointer-events-auto relative mt-2.5 flex min-w-0 gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] short:mt-1.5 sm:mt-3 [&::-webkit-scrollbar]:hidden"
          >
            {[{ id: "all", title: t.allUae }, ...EMIRATES.map((e) => ({ id: e.id, title: emirateName(locale, e.id, e.title) }))].map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => setPhotoFilter(e.id)}
                aria-pressed={photoFilter === e.id}
                className={chip(photoFilter === e.id, "sand")}
                title={t.photosCount(e.id === "all" ? ARCHIVE.photos.length : photosForEmirate(e.id).length)}
              >
                {e.title}
              </button>
            ))}
          </div>
        )}

        {mine != null && beforeFrame && (
          <div className="pointer-events-auto mt-2 flex max-w-md items-start gap-2 rounded-2xl border border-sand/35 bg-ink/85 px-3.5 py-2.5 backdrop-blur-md animate-fade">
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-tight text-sand">{sinceOwn ? myYear.headline(mine) : myYear.theirHeadline(mine)}</p>
              <p className="mt-1 text-xs text-white/75">{sinceOwn ? myYear.body(yearsSince(mine)) : myYear.theirBody}</p>
              {beforeFrame.year !== mine && <p className="mt-1 text-[11px] text-white/45">{myYear.nearest(beforeFrame.year)}</p>}
              {place?.label && located && <p className="mt-1 truncate text-[11px] text-white/45">📍 {place.label}</p>}
              {/* The loop: your year → share → a friend sees theirs asked. */}
              <button
                type="button"
                onClick={sinceOwn ? openShare : () => setMyYearOpen(true)}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-sand px-3.5 py-1.5 text-xs font-medium text-ink shadow-[0_0_24px_rgba(228,196,138,0.3)] hover:brightness-105"
              >
                {sinceOwn && <ShareIcon size={13} />}
                {sinceOwn ? myYear.shareMine : myYear.invite}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setSince(null);
                setMarkYear(null);
              }}
              aria-label={myYear.clear} className="grid size-7 shrink-0 place-items-center rounded-full text-white/55 hover:bg-white/10 hover:text-white">
              <CloseIcon size={14} />
            </button>
          </div>
        )}

        {place && mode === "swipe" && !(mine != null && located) && (
          <div className="pointer-events-auto mt-2 flex max-w-md items-center gap-2 rounded-2xl border border-white/12 bg-ink/80 px-3 py-2 text-xs text-white/80 backdrop-blur-md">
            <div className="min-w-0 flex-1">
              <p>{located ? t.yourPlace : t.outsideTile}</p>
              {place.label && <p className="mt-0.5 truncate text-white/45">{place.label}</p>}
              {nearest && (
                <button type="button" onClick={openNearest} className="mt-1.5 text-[11px] text-sand underline underline-offset-2">
                  {t.openNearest}: {areaName(locale, nearest.id, nearest.title)}
                </button>
              )}
            </div>
            <button type="button" onClick={clearPlace} aria-label={t.close} className="grid size-7 shrink-0 place-items-center rounded-full text-white/55 hover:bg-white/10 hover:text-white">
              <CloseIcon size={14} />
            </button>
          </div>
        )}
      </header>

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20 pb-[max(0.5rem,env(safe-area-inset-bottom))] ps-[max(0.5rem,env(safe-area-inset-left))] pe-[max(0.5rem,env(safe-area-inset-right))] sm:px-5 sm:pb-4">
        {chromeHidden ? (
          <div className="flex flex-col items-center gap-1.5 animate-fade">
            <button
              type="button"
              onClick={() => setChromeHidden(false)}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-ink/75 px-3.5 py-2 text-xs font-medium text-white/85 shadow-[0_10px_30px_rgba(0,0,0,0.4)] backdrop-blur-md transition hover:bg-ink/90 hover:text-white sm:py-1.5"
            >
              <ChevronIcon size={13} className="rotate-180" />
              {t.showPanel}
            </button>
            {/* The imagery credit stays on the map even with the panel away. */}
            {creditRow("pointer-events-auto w-full max-w-2xl rounded-full bg-ink/60 px-3 py-1 backdrop-blur-md")}
          </div>
        ) : (
          <>
        {booted && mode === "swipe" && centerPlace && (
          <div className="mb-2 flex justify-center animate-fade">
            <button
              type="button"
              onClick={() => pickPlace(centerPlace.id)}
              className="pointer-events-auto max-w-[90vw] truncate rounded-full bg-sand px-4 py-1.5 text-xs font-medium text-ink shadow-[0_0_28px_rgba(228,196,138,0.3)] transition hover:brightness-105 sm:py-2 sm:text-sm"
            >
              {t.openPlace}: {centerPlace.name}
            </button>
          </div>
        )}
        {booted && mode === "swipe" && since == null && !swipePhoto && !centerPlace && (
          <div className="mb-2 flex justify-center short:hidden lg:hidden">
            <button
              type="button"
              onClick={() => setMyYearOpen(true)}
              className="pointer-events-auto rounded-full border border-sand/50 bg-ink/80 px-3.5 py-1.5 text-xs text-sand shadow-[0_0_28px_rgba(228,196,138,0.18)] backdrop-blur-md transition hover:bg-sand/15 sm:px-4 sm:py-2 sm:text-sm"
            >
              {myYear.cta}
            </button>
          </div>
        )}
        <div className="pointer-events-auto mx-auto max-w-2xl rounded-[26px] border border-white/12 bg-ink/85 p-2.5 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-xl short:flex short:max-w-4xl short:flex-wrap short:items-center short:gap-x-3 short:p-2 sm:p-3">
          {/* The same row on both screens: the screen switch, then share, the photo button and hide. */}
          <div className="flex items-center gap-1.5 short:order-first sm:gap-2">
            <div role="group" className="inline-flex shrink-0 rounded-full bg-white/[0.07] p-0.5">
              {(["swipe", "photos"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => {
                    if (mode === m) return;
                    if (m === "photos") {
                      setPlaying(false);
                      if (swipePhotoId) setPhotoId(swipePhotoId);
                    }
                    setMode(m);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition max-[359px]:px-2.5 sm:py-1 ${
                    mode === m ? "bg-white/90 text-ink" : "text-white/70 hover:text-white"
                  }`}
                >
                  {m === "swipe" ? t.toSatellite : t.photosTab(ARCHIVE.photos.length)}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={openShare}
              aria-label={t.share}
              className="ms-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-2 text-xs font-medium text-white hover:bg-white/15 sm:px-3.5 sm:py-1.5"
            >
              <ShareIcon size={14} />
              <span className="max-sm:hidden">{t.share}</span>
            </button>
            {/* Satellite: show or hide the photos on the map. Photo map: dots or thumbnails. */}
            {mode === "photos" ? (
              <button
                type="button"
                onClick={toggleMarkers}
                aria-pressed={markerStyle === "thumbs"}
                aria-label={t.photoThumbs}
                title={t.photoThumbs}
                className={`grid size-9 shrink-0 place-items-center rounded-full border transition active:scale-95 sm:size-8 ${
                  markerStyle === "thumbs" ? "border-sand/45 text-sand hover:bg-sand/10" : "border-white/15 text-white/60 hover:bg-white/10"
                }`}
              >
                <PhotoIcon size={16} />
              </button>
            ) : (
              placePhotos.length > 0 && (
                <button
                  type="button"
                  onClick={togglePins}
                  aria-pressed={!pinsHidden}
                  aria-label={pinsHidden ? t.showPhotos : t.hidePhotos}
                  title={pinsHidden ? t.showPhotos : t.hidePhotos}
                  className={`grid size-9 shrink-0 place-items-center rounded-full border transition active:scale-95 sm:size-8 ${
                    pinsHidden ? "border-white/15 text-white/45 hover:bg-white/10" : "border-sand/45 text-sand hover:bg-sand/10"
                  }`}
                >
                  {pinsHidden ? <PhotoOffIcon size={16} /> : <PhotoIcon size={16} />}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => {
                setCreditsOpen(false);
                setChromeHidden(true);
              }}
              aria-label={t.hidePanel}
              title={t.hidePanel}
              className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-2 text-xs text-white/60 transition hover:bg-white/10 hover:text-white active:scale-95 sm:px-2.5 sm:py-1.5"
            >
              <ChevronIcon size={15} />
              <span className="max-sm:hidden">{t.hidePanel}</span>
            </button>
          </div>

          {mode === "swipe" && area && beforeFrame && (
            // One timeline for the place: winters, its photos and "My year"; play steps the old side.
            // Also in landscape on phones: it holds the only play button.
            <div dir="ltr" className="mt-2.5 flex items-center gap-2.5 short:order-2 short:mt-1 short:w-full">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? t.pause : t.play}
                className="grid size-9 shrink-0 place-items-center rounded-full border border-white/20 text-white transition hover:bg-white/10 active:scale-95"
              >
                {playing ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
              </button>
              <div className="min-w-0 flex-1">
                <YearTrack
                  frames={frames}
                  index={Math.max(0, beforeIdx)}
                  label={t.leftSide}
                  min={placePhotos[0]?.year}
                  dots={placePhotos.map((p) => ({
                    key: p.id,
                    year: p.year,
                    label: titleWithYears(photoCopy(locale, p.id)?.title ?? p.title, p, ", "),
                    color: yearColor(p.year),
                    onPick: () => openSwipePhoto(p.id),
                  }))}
                  marker={markYear != null ? { year: markYear, label: t.yourYear } : null}
                  future={{ label: future.future, hint: future.futureHint }}
                  onPick={(i) => {
                    setPlaying(false);
                    setSince(null);
                    setBefore(frames[i].year);
                  }}
                />
              </div>
            </div>
          )}

          {mode === "swipe" && area && beforeFrame && (
            // Under 360 px the swap button is hidden, so two columns.
            <div dir="ltr" className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2 max-[359px]:grid-cols-2 short:mt-0 short:min-w-0 short:flex-1">
              <YearSelect
                dir={dirFor(locale)}
                label={t.leftSide}
                tone="sand"
                value={String(beforeFrame.year)}
                options={frames.map((f) => ({ value: String(f.year), label: yearLabel(f) }))}
                onChange={(v) => {
                  setSince(null);
                  setBefore(Number(v));
                }}
              />
              <button
                type="button"
                onClick={swapSides}
                aria-label={t.swapSides}
                title={t.swapSides}
                className="grid size-9 place-items-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white active:scale-95 max-[359px]:hidden"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" />
                </svg>
              </button>
              {rightSelect}
            </div>
          )}

          {mode === "photos" && (
            <div className="mt-2.5 short:mt-0 short:min-w-0 short:flex-1">
              {/* Years run left to right in every language, like the winter timeline. */}
              <div dir="ltr" className="mb-2 flex items-center gap-2.5 short:hidden">
                <span className="font-mono text-[11px] tabular-nums text-white/70">{yearFrom}</span>
                <div
                  className="dual-range relative h-5 flex-1"
                  style={{
                    ["--from" as string]: periodPct(yearFrom),
                    ["--to" as string]: periodPct(yearTo),
                    ["--scale" as string]: `linear-gradient(to right, ${yearColor(ARCHIVE_FIRST_YEAR)}, ${yearColor(ARCHIVE_LAST_YEAR)})`,
                  }}
                >
                  <input
                    type="range"
                    min={ARCHIVE_FIRST_YEAR}
                    max={ARCHIVE_LAST_YEAR}
                    value={thumbA}
                    aria-label={thumbA <= thumbB ? t.photoYearFrom : t.photoYearTo}
                    onChange={(e) => setThumbA(Number(e.target.value))}
                  />
                  <input
                    type="range"
                    min={ARCHIVE_FIRST_YEAR}
                    max={ARCHIVE_LAST_YEAR}
                    value={thumbB}
                    aria-label={thumbA <= thumbB ? t.photoYearTo : t.photoYearFrom}
                    onChange={(e) => setThumbB(Number(e.target.value))}
                  />
                </div>
                <span className="font-mono text-[11px] tabular-nums text-white/70">{yearTo}</span>
              </div>
              {archivePhotos.length === 0 && (
                <p className={`py-1 text-[11px] text-white/60 ${listOpen ? "lg:hidden" : ""}`}>
                  {t.photosNone}{" "}
                  <button type="button" onClick={resetPeriod} className="text-gulf underline underline-offset-2 hover:text-sand">
                    {t.photosAllYears}
                  </button>
                </p>
              )}
              <div className={`flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${listOpen ? "lg:hidden" : ""}`}>
                {archivePhotos.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPhotoId(p.id);
                      setCardHidden(false);
                    }}
                    aria-pressed={photoId === p.id}
                    className={`flex shrink-0 items-center gap-2 rounded-full border py-1 ps-1 pe-3 text-[11px] transition ${
                      photoId === p.id ? "border-sand bg-sand/15 text-sand" : "border-white/10 bg-white/[0.04] text-white/70 hover:text-white"
                    }`}
                    title={photoCopy(locale, p.id)?.title ?? p.title}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoThumb(p)} alt="" className="size-7 rounded-full object-cover" />
                    <span className="max-w-[10rem] truncate">
                      <span dir="ltr" className="font-mono tabular-nums" style={{ color: yearColor(p.year) }}>
                        {photoYears(p)}
                      </span>{" "}
                      · {photoCopy(locale, p.id)?.title ?? p.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {creditRow("mt-2 border-t border-white/8 pt-1.5 short:order-3 short:mt-1 short:w-full short:pt-1")}
        </div>
          </>
        )}
      </footer>
    </div>
  );
}
