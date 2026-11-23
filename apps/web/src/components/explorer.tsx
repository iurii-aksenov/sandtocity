"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ARCHIVE,
  nearbyPhotos,
  photoById,
  photoMidYear,
  photoThumb,
  photoYears,
  titleWithYears,
  yearColor,
  type ArchivePhoto,
} from "@/lib/archive";
import { CATALOG, areaAt, areaById, areasForEmirate, frameFor, mediaUrl, nearestArea, nearestFrame, viewSrc, withEmirate, type AreaSample } from "@/lib/catalog";
import { BAR, barLink, HEADER_ICON, ICON_BUTTON, useChromeInset } from "@/lib/chrome";
import { EMIRATES, emirateById } from "@/lib/emirates";
import { dirFor, type Locale } from "@/lib/locale";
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
import { CopyrightShort } from "./copyright";
import { ChevronIcon, CloseIcon, InfoIcon, PauseIcon, PhotoIcon, PhotoOffIcon, PlayIcon, SearchIcon, ShareIcon } from "./icons";
import { useI18n } from "./language";
import MyYearSheet from "./my-year-sheet";
import { Wordmark } from "./page-shell";
import PhotoCard from "./photo-card";
import type { MarkerStyle } from "./photo-map";
import type { PlaceHit } from "./place-search";
import ShareSheet from "./share-sheet";
import SiteMenu from "./site-menu";
import { Uae55Badge } from "./uae55";
import YearTrack from "./year-track";

const PhotoMap = dynamic(() => import("./photo-map"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-[#0a0a0a]" />,
});

const CompareMap = dynamic(() => import("./compare-map"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-[#0a0a0a]" />,
});

const PLAY_MS = 650;

// Narrow window (small phone, resizable scene on a foldable) or a phone in landscape,
// where the panel is a single row: the year pickers drop the resolution.
// Phones up to 439 px (every iPhone): the year pickers show the year alone, "1990 · 30 m" does not fit.
const NARROW = "(max-width: 439px), (max-height: 520px)";

/** The satellite tab of the map panel. Texts other than en and ru were written without a native speaker. */
const AREA_LABEL: Record<Locale, string> = {
  en: "Area",
  ru: "Район",
  ar: "المنطقة",
  es: "Zona",
  fr: "Zone",
  hi: "क्षेत्र",
  ur: "علاقہ",
  zh: "区域",
};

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

/** The photo whose subject is closest to the middle of a place's frame. */
function photoNearest(photos: ArchivePhoto[], bbox: number[]): ArchivePhoto | undefined {
  const lng = (bbox[0] + bbox[2]) / 2;
  const lat = (bbox[1] + bbox[3]) / 2;
  const kx = Math.cos((lat * Math.PI) / 180);
  let best: ArchivePhoto | undefined;
  let bestD = Infinity;
  for (const p of photos) {
    const d = Math.hypot((p.subject.lng - lng) * kx, p.subject.lat - lat);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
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
  /** The list of places in the left column: the map stays clear until it is asked for. */
  const [placesOpen, setPlacesOpen] = useState(false);
  /** The emirate chips over the place list, as over the photo list. */
  const [placeFilter, setPlaceFilter] = useState<string | "all">("all");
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

  /** Every photo, all emirates, oldest first: an emirate is where the map looks, never a filter. */
  const archivePhotos = useMemo(() => ARCHIVE.photos.slice().sort((a, b) => a.year - b.year), []);
  /** The contact sheet's sections: every emirate that has a photo in the period, in the map's order. */
  const photoGroups = useMemo(
    () =>
      EMIRATES.map((e) => ({
        id: e.id,
        title: emirateName(locale, e.id, e.title),
        photos: archivePhotos.filter((p) => (p.emirate ?? "dubai") === e.id),
      })).filter((g) => g.photos.length > 0),
    [archivePhotos, locale],
  );
  const [photoId, setPhotoId] = useState<string | null>(ARCHIVE.photos[0]?.id ?? null);
  /** The photo card tucked away: the picked spot keeps its view wedge and thumbnail on the map. */
  const [cardHidden, setCardHidden] = useState(false);
  /**
   * The photo list: opened from the header button into the left column, like the places. The list
   * and the photo card share that column: a pick shows the card, the card's back button the list.
   */
  const [listOpen, setListOpen] = useState(false);
  useEffect(() => {
    if (!placesOpen && !listOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPlacesOpen(false);
      setListOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [placesOpen, listOpen]);
  const showCard = (id: string) => {
    setPhotoId(id);
    setCardHidden(false);
    setListOpen(false);
  };
  const listRef = useRef<HTMLDivElement>(null);
  const placeListRef = useRef<HTMLDivElement>(null);
  // The picked photo stays in sight in the list, also when it was picked on the map.
  useEffect(() => {
    if (mode !== "photos" || !listOpen || !photoId) return;
    listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(photoId)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [mode, listOpen, photoId]);
  // The open place too, also when the map was panned onto it.
  useEffect(() => {
    if (mode === "photos" || !placesOpen) return;
    placeListRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(areaId)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [mode, placesOpen, areaId, placeFilter]);
  const [place, setPlace] = useState<PlaceHit | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [urlReady, setUrlReady] = useState(false);
  const [queuedShare, setQueuedShare] = useState<ShareParams | null>(null);
  const [yearArea, setYearArea] = useState(firstArea?.id ?? "marina_palm");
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
    const nextEmirate = CATALOG.areas.find((a) => a.id === areaId)?.emirate;
    // The open place stays in the list: a pan into another emirate moves the chip with it.
    if (placeFilter !== "all" && nextEmirate && nextEmirate !== placeFilter) setPlaceFilter(nextEmirate);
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
          setMode("photos");
        }
      } else if (shared.mode === "photos") {
        // No photo in the link: the one nearest to its pin or place, else the whole map, no card.
        const near =
          shared.lat != null && shared.lng != null ? [shared.lng, shared.lat, shared.lng, shared.lat] : tile?.bbox;
        setPhotoId(near ? (photoNearest(ARCHIVE.photos, near)?.id ?? null) : null);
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
  const pickPhoto = (id: string) => {
    const next = photoById(id);
    if (!next) return;
    showCard(id);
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
  /** Make another place the open one, keeping both years. */
  const pickPlace = (id: string) => {
    if (id === areaId) return;
    setPlaying(false);
    clearPlace();
    enterPlace(id);
  };
  /** The map was panned onto another place: it becomes the open one in the header, the view and pin stay. */
  const enterPlace = (id: string) => {
    if (id === areaId) return;
    if (beforeYear != null) setQueuedShare({ year: beforeYear, after: sharpNow ? undefined : afterFrame?.year });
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
          // The photo map with no photo is the whole UAE: a place here would open its photo instead.
          areaId: mode === "photos" && !photoId ? "" : areaId,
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
  /** The site's sections: in the header bar from `sm` up, in the menu on phones. How it works is linked from About. */
  const sections = [
    { href: "/places", label: t.places },
    { href: "/photos", label: t.modes.photos },
    { href: "/about", label: t.about },
  ];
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
  }, [areaId, mode, photoFilter, placeFilter, placesOpen, listOpen, booted]);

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
  // In the year menu there is room for the detail: the year and how sharp that winter is.
  const yearLabel = (f: { year: number; metres: number }) => `${f.year} · ${f.metres} ${unit}`;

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
  /** The open list beside the map: places on the satellite, the contact sheet on the photo map. */
  const sideOpen = mode === "photos" ? listOpen : placesOpen;
  const toggleSide = () => (mode === "photos" ? setListOpen((open) => !open) : setPlacesOpen((open) => !open));
  const switchMode = (m: ViewMode) => {
    if (mode === m) return;
    if (m === "photos") {
      setPlaying(false);
      // The photo open on the satellite, else the one nearest to this place.
      const id = swipePhotoId ?? (area ? photoNearest(archivePhotos, area.bbox)?.id : undefined);
      if (id) {
        setPhotoId(id);
        setCardHidden(false);
      }
    }
    setMode(m);
  };
  /** Emirates that have places, in the order of the photo chips. */
  const placeEmirates = EMIRATES.filter((e) => areasForEmirate(e.id).length);
  /** The newest winter, small: the place's card picture on /places. */
  const placeThumb = (a: AreaSample) => {
    const last = a.frames.at(-1);
    return a.thumb ? mediaUrl(a.thumb) : last ? viewSrc(last) : "";
  };
  /** The left column: places, photos or a photo card, always the same box under the header. */
  const sideColumn =
    "pointer-events-auto absolute inset-x-0 z-30 flex flex-col overflow-hidden bg-ink shadow-[0_0_40px_rgba(0,0,0,0.25)] animate-fade sm:inset-x-auto sm:start-0 sm:w-[24rem] sm:border-e sm:border-white/12";

  /** An emirate in a list's top row: small capitals, the picked one underlined, like the panel tabs. */
  const chip = (active: boolean) => `shrink-0 py-1.5 ${barLink(active)}`;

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
        {creditsOpen ? (
          <>
            {" · "}
            <CopyrightShort />
          </>
        ) : null}
      </p>
      <button
        type="button"
        onClick={() => setCreditsOpen((v) => !v)}
        aria-expanded={creditsOpen}
        aria-label={t.credit}
        title={t.credit}
        className="-my-0.5 grid size-5 shrink-0 place-items-center rounded-none text-white/45 hover:bg-white/10 hover:text-white"
      >
        {creditsOpen ? <CloseIcon size={11} /> : <InfoIcon size={12} />}
      </button>
    </div>
  );
  /** The year labels beside the swipe line are the year pickers: the left winter and the right side. */
  const beforePick = beforeFrame
    ? {
        label: t.leftSide,
        value: String(beforeFrame.year),
        options: frames.map((f) => ({ value: String(f.year), label: yearLabel(f) })),
        onChange: (v: string) => {
          setPlaying(false);
          setSince(null);
          setBefore(Number(v));
        },
      }
    : undefined;
  const afterPick = {
    label: t.rightSide,
    value: sharpNow || !afterFrame ? "now" : String(afterFrame.year),
    options: [
      { value: "now", label: t.nowOption },
      ...frames
        .slice()
        .reverse()
        .map((f) => ({ value: String(f.year), label: yearLabel(f) })),
    ],
    onChange: (v: string) => {
      if (v === "now") setSharpNow(true);
      else {
        setSharpNow(false);
        setAfter(Number(v));
      }
    },
  };
  return (
    <div
      className="map-stage relative h-dvh w-full overflow-hidden bg-[#0a0a0a] text-white"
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
            beforePick={beforePick}
            afterPick={afterPick}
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
            onEnterPlace={enterPlace}
          />
        )}
        {mode === "photos" && (
          <PhotoMap
            photos={archivePhotos}
            selectedId={photoId}
            onSelect={showCard}
            focus={mapFocus}
            userPin={place}
            frameUser={false}
            cardOpen={!cardHidden}
            onOpenCard={() => {
              setCardHidden(false);
              setListOpen(false);
            }}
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

      {mode === "photos" && selectedPhoto && !cardHidden && !listOpen && !chromeHidden && (
        <PhotoCard
          photo={selectedPhoto}
          onClose={() => setPhotoId(null)}
          onList={{
            label: t.modes.photos,
            onClick: () => {
              setCardHidden(true);
              setListOpen(true);
            },
          }}
          bottom={inset.bottom}
          // On phones the card spans the width and must clear the old-map button under the header.
          top={narrow ? inset.top + 32 : inset.top + 8}
          space={spaceYear != null ? { year: spaceYear, onShow: showFromSpace } : null}
          nearby={nearbyPhotos(selectedPhoto)}
          onPick={pickPhoto}
        />
      )}

      {/*
        The left column in Photos: every photo of the period as a contact sheet, by emirate. The emirate
        buttons only scroll the sheet and move the map; no photo is ever hidden.
      */}
      {mode === "photos" && listOpen && !chromeHidden && (
        <aside
          id="side-list"
          data-photo-list
          aria-label={t.modes.photos}
          className={sideColumn}
          style={{ top: inset.top - 12, bottom: inset.bottom - 12 }}
        >
          <div className="flex items-center gap-2 border-b border-white/12 py-2 ps-3.5 pe-2">
            <p className="min-w-0 flex-1 truncate caps text-white/55">{t.modes.photos}</p>
            <button
              type="button"
              onClick={() => setListOpen(false)}
              aria-label={t.photoListHide}
              title={t.photoListHide}
              className="grid size-7 shrink-0 place-items-center rounded-none text-white/55 hover:bg-white/10 hover:text-white"
            >
              <CloseIcon size={14} />
            </button>
          </div>
          <div
            ref={chipRow}
            className="flex shrink-0 gap-4 overflow-x-auto border-b border-white/12 px-3.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[{ id: "all", title: t.allUae }, ...photoGroups.map((g) => ({ id: g.id, title: g.title }))].map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  setPhotoFilter(e.id);
                  const sheet = listRef.current;
                  if (!sheet) return;
                  if (e.id === "all") sheet.scrollTo({ top: 0, behavior: "smooth" });
                  else sheet.querySelector<HTMLElement>(`[data-emirate="${e.id}"]`)?.scrollIntoView({ block: "start", behavior: "smooth" });
                }}
                aria-pressed={photoFilter === e.id}
                className={chip(photoFilter === e.id)}
              >
                {e.title}
              </button>
            ))}
          </div>
            <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 [scrollbar-width:thin]">
              {photoGroups.map((g, gi) => (
                <section key={g.id} data-emirate={g.id} className="scroll-mt-1 pt-4">
                  <h3 className="flex items-baseline gap-2 border-b border-white/20 pb-2">
                    <span className="font-num text-[11px] text-white/45">{String(gi + 1).padStart(2, "0")}</span>
                    <span className="font-display text-2xl leading-none text-white">{g.title}</span>
                  </h3>
                  <ul className="mt-3 grid grid-cols-2 gap-x-2.5 gap-y-4">
                    {g.photos.map((p) => {
                      const c = photoCopy(locale, p.id);
                      const active = photoId === p.id;
                      return (
                        <li key={p.id}>
                          <button type="button" data-id={p.id} onClick={() => showCard(p.id)} aria-pressed={active} className="group block w-full text-start">
                            <span className={`relative block overflow-hidden bg-black ${active ? "outline-2 outline-offset-2 outline-white" : ""}`}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={photoThumb(p)}
                                alt=""
                                loading="lazy"
                                className="aspect-[4/3] w-full object-cover grayscale transition duration-500 group-hover:scale-[1.04] group-hover:grayscale-0"
                              />
                              <span dir="ltr" className="font-num absolute bottom-0 start-0 bg-black/70 px-1 py-px text-[10px] text-[#ffffff]">
                                {photoYears(p)}
                              </span>
                            </span>
                            <span className={`mt-1.5 line-clamp-2 font-display text-[15px] leading-tight ${active ? "text-white underline decoration-1 underline-offset-2" : "text-white/85"}`}>
                              {c?.title ?? p.title}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
        </aside>
      )}

      {/* Every place, by emirate, beside the map: shown and hidden like the photo list. */}
      {mode !== "photos" && placesOpen && !chromeHidden && (
        <aside
          id="side-list"
          aria-label={t.places}
          className={sideColumn}
          style={{ top: inset.top - 12, bottom: inset.bottom - 12 }}
        >
          <div className="flex items-center gap-2 border-b border-white/12 py-2 ps-3.5 pe-2">
            <Link href={href("/places")} className="min-w-0 flex-1 truncate caps text-white/55 hover:text-sand">
              {t.places}
            </Link>
            <button
              type="button"
              onClick={() => setPlacesOpen(false)}
              aria-label={t.close}
              title={t.close}
              className="grid size-7 shrink-0 place-items-center rounded-none text-white/55 hover:bg-white/10 hover:text-white"
            >
              <CloseIcon size={14} />
            </button>
          </div>
          <div
            ref={chipRow}
            className="flex shrink-0 gap-4 overflow-x-auto border-b border-white/12 px-3.5 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[{ id: "all", title: t.allUae }, ...placeEmirates.map((e) => ({ id: e.id, title: emirateName(locale, e.id, e.title) }))].map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => setPlaceFilter(e.id)}
                aria-pressed={placeFilter === e.id}
                className={chip(placeFilter === e.id)}
                title={`${e.title} · ${e.id === "all" ? CATALOG.areas.length : areasForEmirate(e.id).length}`}
              >
                {e.title}
              </button>
            ))}
          </div>
          <div ref={placeListRef} className="min-h-0 flex-1 overflow-y-auto p-1.5 [scrollbar-width:thin]">
            {placeEmirates
              .filter((e) => placeFilter === "all" || e.id === placeFilter)
              .map((e) => (
                <section key={e.id} className="mb-1.5 last:mb-0">
                  {placeFilter === "all" && (
                    <p className="px-2 pb-1 pt-2 caps text-white/45">{emirateName(locale, e.id, e.title)}</p>
                  )}
                  <ul className="space-y-0.5">
                    {areasForEmirate(e.id).map((a) => {
                      const active = a.id === areaId;
                      return (
                        <li key={a.id}>
                          <button
                            type="button"
                            data-id={a.id}
                            aria-pressed={active}
                            onClick={() => pickArea(a.id)}
                            className={`flex w-full items-center gap-3 p-1.5 text-start transition ${
                              active ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={placeThumb(a)}
                              alt=""
                              loading="lazy"
                              className="size-12 shrink-0 bg-ink object-cover"
                            />
                            <span className="min-w-0 flex-1">
                              <span dir="ltr" className="block font-num text-[10px] tabular-nums text-white/50">
                                {a.frames[0]?.year}–{a.frames.at(-1)?.year} · {t.winters(a.frames.length)}
                              </span>
                              <span className={`line-clamp-2 text-xs leading-snug ${active ? "text-white underline decoration-1 underline-offset-2" : "text-white/80"}`}>
                                {areaName(locale, a.id, a.title)}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
          </div>
        </aside>
      )}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20">
        {/* One solid bar edge to edge: the wordmark with UAE 55 under it, the sections, then search and the menu. */}
        <div
          className={`pointer-events-auto relative flex items-center gap-3 border-b border-white/12 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] ps-[max(1rem,env(safe-area-inset-left))] pe-[max(0.5rem,env(safe-area-inset-right))] short:py-1.5 sm:pb-2.5 sm:pt-[max(0.625rem,env(safe-area-inset-top))] sm:ps-5 sm:pe-3 ${BAR}`}
        >
          <div className="flex min-w-0 flex-col items-start gap-[0.25em] text-base leading-none min-[375px]:text-lg sm:text-xl">
            <Link href={href("/")} aria-label={SITE.title} className="min-w-0 truncate text-white">
              <Wordmark />
            </Link>
            {/* Starts under the name, past the mark and its gap (1.15em + 0.5em in the wordmark's size). */}
            <span className="ps-[1.65em] short:hidden">
              <Uae55Badge onWatch={watchAll} />
            </span>
          </div>
          <nav className="ms-auto hidden items-center gap-6 pe-3 sm:flex">
            {sections.map((l) => (
              <Link key={l.href} href={href(l.href)} className={barLink(false)}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ms-auto flex items-center sm:ms-0">
            <button type="button" onClick={() => setMyYearOpen(true)} aria-label={myYear.cta} title={myYear.cta} className={ICON_BUTTON}>
              <SearchIcon size={HEADER_ICON} />
            </button>
            <SiteMenu links={sections} />
          </div>
        </div>

        <div className="px-3 sm:px-5">
        {mine != null && beforeFrame && (
          <div className="pointer-events-auto mt-2 flex max-w-md items-start gap-2 border border-sand/35 bg-ink px-3.5 py-2.5 animate-fade">
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-tight text-sand">{sinceOwn ? myYear.headline(mine) : myYear.theirHeadline(mine)}</p>
              <p className="mt-1 text-xs text-white/75">{sinceOwn ? myYear.body(yearsSince(mine)) : myYear.theirBody}</p>
              {beforeFrame.year !== mine && <p className="mt-1 text-[11px] text-white/45">{myYear.nearest(beforeFrame.year)}</p>}
              {place?.label && located && <p className="mt-1 truncate text-[11px] text-white/45">📍 {place.label}</p>}
              {/* The loop: your year → share → a friend sees theirs asked. */}
              <button
                type="button"
                onClick={sinceOwn ? openShare : () => setMyYearOpen(true)}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-none bg-sand px-3.5 py-1.5 caps text-ink shadow-[0_0_24px_rgba(255,255,255,0.3)] hover:brightness-105"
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
              aria-label={myYear.clear} className="grid size-7 shrink-0 place-items-center rounded-none text-white/55 hover:bg-white/10 hover:text-white">
              <CloseIcon size={14} />
            </button>
          </div>
        )}

        {place && mode === "swipe" && !(mine != null && located) && (
          <div className="pointer-events-auto mt-2 flex max-w-md items-center gap-2 border border-white/12 bg-ink px-3 py-2 text-xs text-white/80">
            <div className="min-w-0 flex-1">
              <p>{located ? t.yourPlace : t.outsideTile}</p>
              {place.label && <p className="mt-0.5 truncate text-white/45">{place.label}</p>}
              {nearest && (
                <button type="button" onClick={openNearest} className="mt-1.5 text-[11px] text-sand underline underline-offset-2">
                  {t.openNearest}: {areaName(locale, nearest.id, nearest.title)}
                </button>
              )}
            </div>
            <button type="button" onClick={clearPlace} aria-label={t.close} className="grid size-7 shrink-0 place-items-center rounded-none text-white/55 hover:bg-white/10 hover:text-white">
              <CloseIcon size={14} />
            </button>
          </div>
        )}
        </div>
      </header>

      <footer
        data-panel-hidden={chromeHidden ? "" : undefined}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20"
      >
        {chromeHidden ? (
          <div className="flex flex-col items-center gap-1.5 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] animate-fade">
            <button
              type="button"
              onClick={() => setChromeHidden(false)}
              className="pointer-events-auto inline-flex items-center gap-1.5 border border-white/12 bg-ink px-3.5 py-2 caps text-white/70 transition hover:text-white sm:py-1.5"
            >
              <ChevronIcon size={13} className="rotate-180" />
              {t.showPanel}
            </button>
            {/* The imagery credit stays on the map even with the panel away. */}
            {creditRow("pointer-events-auto w-full max-w-2xl bg-ink px-3 py-1")}
          </div>
        ) : (
          // One solid bar edge to edge. Phones: the tabs and buttons, then play and the timeline under them.
          // Wide screens and phones on their side: all of it in one row.
          <div
            className={`pointer-events-auto border-t border-white/12 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] ps-[max(0.75rem,env(safe-area-inset-left))] pe-[max(0.5rem,env(safe-area-inset-right))] sm:ps-5 sm:pe-3 ${BAR}`}
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {/* Area and Photos: a tap switches the map; a tap on the open one shows or hides its list. */}
              <div role="group" className="order-1 flex shrink-0 items-center gap-4">
                {(["swipe", "photos"] as const).map((m) => {
                  const on = mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={on}
                      onClick={() => (on ? toggleSide() : switchMode(m))}
                      className={`flex h-9 items-center gap-1 ${barLink(on)}`}
                    >
                      {m === "swipe" ? AREA_LABEL[locale] : t.modes.photos}
                    </button>
                  );
                })}
              </div>
              {/* What the open tab shows, and its list: the place on the satellite, every photo on the photo map. */}
              <button
                type="button"
                onClick={toggleSide}
                aria-expanded={sideOpen}
                aria-controls="side-list"
                className={`order-2 flex min-w-0 flex-1 items-center gap-1 text-start text-xs text-white/50 transition hover:text-white ${
                  mode === "swipe" && area && beforeFrame ? "lg:max-w-[16rem] lg:flex-none short:max-w-[12rem] short:flex-none" : ""
                }`}
              >
                <span className="truncate">{mode === "swipe" ? placeTitle : t.photosCount(archivePhotos.length)}</span>
                <ChevronIcon size={12} className={`shrink-0 transition ${sideOpen ? "" : "rotate-180"}`} />
              </button>

              {mode === "swipe" && area && beforeFrame && (
                // One timeline for the place: winters, its photos and "My year"; play steps the old side.
                // Play is the one filled button of the bar, a step away from the scale, so a tap at the
                // start of the timeline never hits it (and the reverse).
                <div dir="ltr" className="order-4 flex basis-full items-center gap-4 lg:order-3 lg:basis-0 lg:flex-1 short:order-3 short:basis-0 short:flex-1">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? t.pause : t.play}
                    title={playing ? t.pause : t.play}
                    className="grid size-9 shrink-0 place-items-center rounded-none bg-sand text-ink transition hover:opacity-85 active:scale-95"
                  >
                    {playing ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <YearTrack
                      frames={frames}
                      index={Math.max(0, beforeIdx)}
                      label={t.leftSide}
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

              {/* Share, the photos on the map, hide: bare icons, one size. */}
              <div className="order-3 flex shrink-0 items-center lg:order-5 short:order-5">
                <button type="button" onClick={openShare} aria-label={t.share} title={t.share} className={ICON_BUTTON}>
                  <ShareIcon size={HEADER_ICON} />
                </button>
                {/* Satellite: show or hide the photos on the map. Photo map: dots or thumbnails. */}
                {mode === "photos" ? (
                  <button
                    type="button"
                    onClick={toggleMarkers}
                    aria-pressed={markerStyle === "thumbs"}
                    aria-label={t.photoThumbs}
                    title={t.photoThumbs}
                    className={ICON_BUTTON}
                  >
                    {markerStyle === "thumbs" ? <PhotoIcon size={HEADER_ICON} /> : <PhotoOffIcon size={HEADER_ICON} />}
                  </button>
                ) : placePhotos.length > 0 ? (
                  <button
                    type="button"
                    onClick={togglePins}
                    aria-pressed={!pinsHidden}
                    aria-label={pinsHidden ? t.showPhotos : t.hidePhotos}
                    title={pinsHidden ? t.showPhotos : t.hidePhotos}
                    className={ICON_BUTTON}
                  >
                    {pinsHidden ? <PhotoOffIcon size={HEADER_ICON} /> : <PhotoIcon size={HEADER_ICON} />}
                  </button>
                ) : (
                  // A place without photos keeps the button in its spot (the bar does not jump), dimmed;
                  // aria-disabled rather than disabled so the tooltip still shows.
                  <button
                    type="button"
                    aria-disabled
                    aria-label={t.noPlacePhotos}
                    title={t.noPlacePhotos}
                    className="grid size-9 shrink-0 cursor-default place-items-center text-white/25"
                  >
                    <PhotoOffIcon size={HEADER_ICON} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCreditsOpen(false);
                    setChromeHidden(true);
                  }}
                  aria-label={t.hidePanel}
                  title={t.hidePanel}
                  className={ICON_BUTTON}
                >
                  <ChevronIcon size={HEADER_ICON} />
                </button>
              </div>
            </div>

            {creditRow("mt-1 short:mt-0")}
          </div>
        )}
      </footer>
    </div>
  );
}
