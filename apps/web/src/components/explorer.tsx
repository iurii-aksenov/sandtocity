"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ARCHIVE,
  nearbyPhotos,
  photoById,
  photoMidYear,
  photoThumb,
  titleWithYears,
  yearColor,
} from "@/lib/archive";
import { CATALOG, areaAt, areaById, areasForEmirate, detailUrls, frameFor, mediaUrl, nearestArea, nearestFrame, viewSrc, withEmirate, type AreaSample } from "@/lib/catalog";
import { BAR, barLink, HEADER_ICON, ICON_BUTTON, useChromeInset } from "@/lib/chrome";
import { EMIRATES } from "@/lib/emirates";
import { dirFor, type Locale } from "@/lib/locale";
import { myYearCopy, ogMine, yearsSince } from "@/lib/my-year";
import { photoCopy } from "@/lib/photo-copy";
import { lookDirection, viewBounds, viewCone, viewLine } from "@/lib/photo-view";
import { ogPair } from "@/lib/seo";
import { FILM_EVENT, uae55Copy } from "@/lib/uae55";
import { areaName, emirateName } from "@/lib/messages";
import { buildShareUrl, readShareParams, type ShareParams } from "@/lib/share-link";
import {
  ATTRIBUTION,
  ATTRIBUTION_SHORT,
  DETAIL_ATTRIBUTION,
  DETAIL_ATTRIBUTION_SHORT,
  MAPBOX_LINKS,
  SATELLITE_ATTRIBUTION,
  SATELLITE_ATTRIBUTION_SHORT,
  SATELLITE_PROVIDER,
  SITE,
  type ViewMode,
} from "@/lib/site";
import { CopyrightShort } from "./copyright";
import { ChevronIcon, CloseIcon, InfoIcon, PauseIcon, PlayIcon, SearchIcon, ShareIcon } from "./icons";
import { useI18n } from "./language";
import MyYearSheet from "./my-year-sheet";
import { Wordmark } from "./page-shell";
import type { LookAt } from "./compare-map";
import PhotoCard from "./photo-card";
import type { PlaceHit } from "./place-search";
import QuietLink from "./quiet-link";
import ShareSheet from "./share-sheet";
import SiteMenu from "./site-menu";
import { Uae55Badge } from "./uae55";
import YearTrack from "./year-track";

// Asked for as soon as this file runs, not once the page has come to life: the map is the page.
const mapCode = typeof window === "undefined" ? null : import("./compare-map");
const CompareMap = dynamic(() => mapCode ?? import("./compare-map"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-[#0a0a0a]" />,
});

/** Loaded on the first press: most visits never open it. */
const Uae55Film = dynamic(() => import("./uae55-film"), { ssr: false });

const PLAY_MS = 650;
/** Play waits for a winter to come in, but no longer than this: a stuck tile must not stop it. */
const PLAY_WAIT_MS = 5000;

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

/** The panel's third tab: the list of what the open tab shows (places or photos). Same caveat on the languages. */
const LIST_LABEL: Record<Locale, string> = {
  en: "List",
  ru: "Список",
  ar: "القائمة",
  es: "Lista",
  fr: "Liste",
  hi: "सूची",
  ur: "فہرست",
  zh: "列表",
};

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
  // An old `mode=animate` link without a year plays every winter.
  const start = shared?.mode === "animate" ? current.frames[0]?.year : undefined;
  const before = since != null ? nearestFrame(current, since).year : (sharedYear ?? start ?? current.defaultBefore);
  return {
    before,
    opening: since == null && before === current.defaultBefore,
    after: yearOk(shared?.after) ? shared!.after! : current.defaultAfter,
    sharpNow: !(shared && yearOk(shared.after)),
  };
}

export default function Explorer() {
  const { locale, t, href } = useI18n();
  const inset = useChromeInset();
  const firstArea = CATALOG.areas[0];
  const [areaId, setAreaId] = useState(firstArea?.id ?? "marina_palm");
  const [mode, setMode] = useState<ViewMode>("swipe");
  const [sharpNow, setSharpNow] = useState(true);
  const [lookAt, setLookAt] = useState<LookAt | null>(null);
  const [photoFilter, setPhotoFilter] = useState<string | "all">("all");
  const [since, setSince] = useState<number | null>(null);
  // false: the year came with someone else's link, so the card speaks about them, not the viewer.
  const [sinceOwn, setSinceOwn] = useState(false);
  const [myYearOpen, setMyYearOpen] = useState(false);
  /** The UAE 55 film over the map: the whole country, year by year. */
  const [filmOpen, setFilmOpen] = useState(false);
  /** Black under the film from the press on, while it loads and comes up; gone once it starts to dissolve. */
  const [filmCover, setFilmCover] = useState(false);
  /** A link straight into the film: the map waits until its first picture is up, so they do not fight for the line. */
  const [mapHeld, setMapHeld] = useState(false);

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
  /** The left year is the one the place opens on, not one the visitor picked: play starts at the first winter. */
  const [opening, setOpening] = useState(true);
  const [creditsOpen, setCreditsOpen] = useState(false);
  /** The emirate chips over the place list, as over the photo list. */
  const [placeFilter, setPlaceFilter] = useState<string | "all">("all");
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
  /** The photo whose card is open in Photos; none until one is picked on the map, the strip or the list. */
  const [photoId, setPhotoId] = useState<string | null>(null);
  /**
   * The list of the open tab in the left column: places in Area, the contact sheet in Photos. One
   * switch for both, so the two tabs behave alike; the photo card takes the same column.
   */
  const [listOpen, setListOpen] = useState(false);
  useEffect(() => {
    if (!listOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setListOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listOpen]);
  const listRef = useRef<HTMLDivElement>(null);
  const placeListRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  // The picked photo stays in sight in the list, also when it was picked on the map.
  useEffect(() => {
    if (mode !== "photos" || !listOpen || !photoId) return;
    listRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(photoId)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [mode, listOpen, photoId]);
  // And in the strip on the panel, centred by scrolling the strip alone (scrollIntoView nudges the page).
  useEffect(() => {
    const strip = stripRef.current;
    const item = photoId ? strip?.querySelector<HTMLElement>(`[data-id="${CSS.escape(photoId)}"]`) : null;
    if (!strip || !item) return;
    strip.scrollTo({ left: item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2, behavior: "smooth" });
  }, [mode, photoId]);
  // The open place too, also when the map was panned onto it.
  useEffect(() => {
    if (mode === "photos" || !listOpen) return;
    placeListRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(areaId)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [mode, listOpen, areaId, placeFilter]);
  const [place, setPlace] = useState<PlaceHit | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [urlReady, setUrlReady] = useState(false);
  const [queuedShare, setQueuedShare] = useState<ShareParams | null>(null);
  const [yearArea, setYearArea] = useState(firstArea?.id ?? "marina_palm");
  // The path of the page being rendered. During a client-side navigation the address bar
  // still shows the previous page while this renders, so never build URLs from it here.
  const pathname = usePathname();
  const [booted, setBooted] = useState(false);

  if (yearArea !== areaId) {
    const nextEmirate = CATALOG.areas.find((a) => a.id === areaId)?.emirate;
    // The open place stays in the list: a pan into another emirate moves the chip with it.
    if (placeFilter !== "all" && nextEmirate && nextEmirate !== placeFilter) setPlaceFilter(nextEmirate);
    const shared = queuedShare;
    const next = yearsForArea(areaId, shared, since);
    setYearArea(areaId);
    if (shared) setQueuedShare(null);
    if (next) {
      setBefore(next.before);
      setOpening(next.opening);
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
    if (!search) {
      // A plain link to the map ("Map", "Open the map", the wordmark) opens the first place on its own
      // years. Next may show the map from its cache with the place and year of an earlier visit.
      setSince(null);
      setMarkYear(null);
      setSinceOwn(false);
      setQueuedShare(null);
      setQueuedPlay(false);
      setPlaying(false);
      setMode("swipe");
      setPhotoId(null);
      setPlace(null);
      setLookAt(null);
      if (firstArea && firstArea.id !== areaId) setAreaId(firstArea.id);
      else if (firstArea) {
        const next = yearsForArea(firstArea.id, null);
        if (next) {
          setBefore(next.before);
          setOpening(next.opening);
          setAfter(next.after);
          setSharpNow(next.sharpNow);
        }
      }
      return;
    }
    {
      // A link with a query: its place, years, mode, photo, pin.
      const shared = readShareParams(search);
      const photo = shared.photo ? photoById(shared.photo) : undefined;
      const tile = (() => {
        if (shared.area) {
          try {
            return areaById(shared.area);
          } catch {
            return undefined;
          }
        }
        if (shared.lat != null && shared.lng != null) return areaAt(shared.lng, shared.lat);
        // An older photo link carries no place: open the one the photo shows.
        return photo ? areaAt(photo.subject.lng, photo.subject.lat) : undefined;
      })();
      setSince(shared.since ?? null);
      setMarkYear(shared.since ?? null);
      setSinceOwn(false);
      // "/?my=1" (the About page button) opens the question straight away.
      if (new URLSearchParams(search).get("my") === "1") setMyYearOpen(true);
      // "/?uae55=1" (the badge on the text pages, and a link to send): straight into the film.
      if (new URLSearchParams(search).get("uae55") === "1") {
        setFilmOpen(true);
        setFilmCover(true);
        setMapHeld(true);
      }
      if (tile) {
        if (tile.id !== areaId) {
          setQueuedShare(shared);
          setAreaId(tile.id);
        } else {
          const next = yearsForArea(tile.id, shared, shared.since ?? null);
          if (next) {
            setBefore(next.before);
            setOpening(next.opening);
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
      // A photo link opens its card on the same map; Photos without a photo shows the pins, no card.
      setPhotoId(photo?.id ?? null);
      if (photo) {
        setPhotoFilter(photo.emirate ?? "all");
        setMode("photos");
      }
      if (shared.lat != null && shared.lng != null) {
        setPlace({ lat: shared.lat, lng: shared.lng, label: shared.label || "" });
        setLookAt({ lng: shared.lng, lat: shared.lat });
        if (!shared.mode) setMode("swipe");
      } else {
        // A link into the map without a pin: drop the pin of an earlier address search.
        setPlace(null);
        setLookAt(photo ? viewBounds(photo) : null);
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

  /** The winter whose pictures are all on the map (compare-map `onSettled`). */
  const [settledYear, setSettledYear] = useState<number | null>(null);
  /** When the winter on screen came up while playing. */
  const stepAt = useRef<{ year: number; at: number } | null>(null);

  // Play on the Swipe screen: the old side steps through every winter and stops at the last. The next
  // step waits for the pictures of the winter on screen: on mobile data a fixed pace outran them, and
  // the years went by over a map that never loaded.
  const shownYear = frames.find((f) => f.year >= before)?.year ?? before;
  useEffect(() => {
    if (mode !== "swipe" || !playing || frames.length === 0) {
      stepAt.current = null;
      return;
    }
    if (stepAt.current?.year !== shownYear) stepAt.current = { year: shownYear, at: performance.now() };
    const wait = settledYear === shownYear ? PLAY_MS : PLAY_WAIT_MS;
    const timer = setTimeout(() => {
      const next = frames[frames.findIndex((f) => f.year >= shownYear) + 1];
      if (next) setBefore(next.year);
      else setPlaying(false);
    }, Math.max(0, stepAt.current.at + wait - performance.now()));
    return () => clearTimeout(timer);
  }, [mode, playing, frames, shownYear, settledYear]);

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
    setOpening(false);
  };

  /** The place in the photo on the Swipe map: its nearest winter on the left, today on the right. */
  const spaceArea = selectedPhoto ? areaAt(selectedPhoto.subject.lng, selectedPhoto.subject.lat) : undefined;
  const spaceYear = spaceArea && selectedPhoto ? nearestFrame(spaceArea, photoMidYear(selectedPhoto)).year : null;
  /** Open a photo's card and glide the map over to what it shows; the years stay as they are. */
  const pickPhoto = (id: string) => {
    const next = photoById(id);
    if (!next) return;
    setPhotoId(id);
    setListOpen(false);
    setPlaying(false);
    setLookAt(viewBounds(next));
  };
  /** The old side jumps to the photo's time, on the same map; the card stays open. */
  const showFromSpace = () => {
    if (!selectedPhoto || !spaceArea || spaceYear == null) return;
    setPlaying(false);
    setSince(null);
    setSinceOwn(false);
    setSharpNow(true);
    // Orbital shots show the whole frame; a street photo its wedge, beside its card.
    setLookAt(selectedPhoto.kind === "orbital" ? null : viewBounds(selectedPhoto));
    if (spaceArea.id !== areaId) {
      setQueuedShare({ year: spaceYear });
      setAreaId(spaceArea.id);
    } else {
      setBefore(spaceYear);
    }
  };

  /** Every photo as a dot on the camera spot in Photos, with a tick for the way it looked. */
  const photoPins = useMemo(
    () =>
      archivePhotos.map((p) => {
        const look = lookDirection(p);
        return {
          id: p.id,
          lng: p.shotFrom.lng,
          lat: p.shotFrom.lat,
          src: photoThumb(p),
          label: titleWithYears(photoCopy(locale, p.id)?.title ?? p.title, p, ", ", true),
          color: yearColor(p.year),
          bearing: look?.bearing ?? null,
          // The thumbnail goes on the side away from the view wedge, so it does not hide where it starts.
          peekBelow: look != null && Math.cos((look.bearing * Math.PI) / 180) > 0,
        };
      }),
    [archivePhotos, locale],
  );
  /** The open photo's wedge and camera → subject line. */
  const photoView = useMemo(() => {
    const p = mode === "photos" && photoId ? photoById(photoId) : undefined;
    return p ? { cone: viewCone(p), line: viewLine(p) } : null;
  }, [mode, photoId]);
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
  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    // From the last winter or the year the place opened on, start at the first.
    if ((opening || beforeIdx >= frames.length - 1) && frames[0]) setBefore(frames[0].year);
    setOpening(false);
    setSince(null);
    setPlaying(true);
  };

  const shareYear = beforeFrame?.year;
  const shareUrl =
    typeof window === "undefined"
      ? SITE.url
      : buildShareUrl(`${window.location.origin}${pathname}`, {
          // Both tabs are the same map: the place and its years always go with the link.
          areaId,
          mode,
          year: shareYear,
          after: !sharpNow ? afterFrame?.year : undefined,
          photoId: mode === "photos" ? photoId : null,
          place,
          since: mode === "swipe" ? since : null,
        });

  useEffect(() => {
    if (!urlReady || bootSeq !== latestBoot.current || typeof window === "undefined") return;
    // A plain address stays plain until the visitor changes something: rewritten at once, a reload or a
    // bookmark of the home page came back as a shared view, and those skip the welcome page.
    if (window.location.search === "" && firstArea) {
      const year = nearestFrame(firstArea, firstArea.defaultBefore).year;
      const plain = buildShareUrl(`${window.location.origin}${pathname}`, { areaId: firstArea.id, mode: "swipe", year });
      if (plain === shareUrl) return;
    }
    syncedSearch.current = new URL(shareUrl).search;
    if (window.location.href !== shareUrl) window.history.replaceState(null, "", shareUrl);
  }, [urlReady, shareUrl, bootSeq, firstArea, pathname]);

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
      : beforeFrame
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
  }, [areaId, mode, photoFilter, placeFilter, listOpen, booted]);

  // The server sets the tab title for the address it was asked for. Choosing another place,
  // year or photo on the map changes the view, so the title follows it (same wording).
  const docTitle =
    mine != null
      ? shareTitleText
      : mode === "photos" && selectedPhoto
      ? titleWithYears(photoTitle, selectedPhoto, " · ", dirFor(locale) === "rtl")
      : area && beforeFrame && frames.length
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
  const showsEsri = sharpNow;
  const showsDetail =
    mode !== "photos" && [beforeFrame?.year, sharpNow ? undefined : afterFrame?.year].some((y) => y != null && detailUrls(y).length > 0);
  const notice = [
    mode === "photos" && selectedPhoto ? `${selectedPhoto.credit}. ${selectedPhoto.license}` : "",
    ATTRIBUTION,
    showsEsri ? SATELLITE_ATTRIBUTION : "",
    showsDetail ? DETAIL_ATTRIBUTION : "",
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

  const watchFilm = () => {
    setPlaying(false);
    setFilmOpen(true);
    setFilmCover(true);
  };
  // The invitation on the welcome page (welcome.tsx), which lies over the map.
  useEffect(() => {
    const open = () => {
      setFilmOpen(true);
      setFilmCover(true);
    };
    window.addEventListener(FILM_EVENT, open);
    return () => window.removeEventListener(FILM_EVENT, open);
  }, []);
  const releaseMap = useCallback(() => setMapHeld(false), []);
  /** The film dissolves into the same view of the map: the first winter on the left, today on the right. */
  const landFromFilm = (view: { lng: number; lat: number; zoom: number }) => {
    setMode("swipe");
    setPhotoId(null);
    setListOpen(false);
    setSince(null);
    setSinceOwn(false);
    setPlace(null);
    setSharpNow(true);
    if (frames[0]) setBefore(frames[0].year);
    setLookAt(view);
  };
  const pickArea = (id: string) => {
    if (id !== areaId) {
      clearPlace();
      setAreaId(id);
    }
    // Wide screens keep the list beside the map, as the photo list stays; on phones it covers the map.
    if (!window.matchMedia("(min-width: 1024px)").matches) setListOpen(false);
  };
  /**
   * Area and Photos are one map with the swipe line: the view stays exactly where it is, only what
   * sits on it changes (the timeline or the photo strip, no pins or photo pins). No card opens by itself.
   */
  const switchMode = (m: ViewMode) => {
    if (mode === m) return;
    setPlaying(false);
    setPhotoId(null);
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
    <div className={`flex items-start gap-1.5 text-[9.5px] leading-snug text-white/60 short:text-[9px] sm:text-[10px] ${className}`}>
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
        {showsDetail ? ` · ${creditsOpen ? DETAIL_ATTRIBUTION : DETAIL_ATTRIBUTION_SHORT}` : ""}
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
        className="-my-1 grid size-6 shrink-0 place-items-center rounded-none text-white/60 hover:bg-white/10 hover:text-white"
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
          setOpening(false);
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
      {filmCover && <div aria-hidden className="film-cover" />}
      {filmOpen && (
        <Uae55Film
          onShown={releaseMap}
          onLeave={() => setFilmCover(false)}
          onLand={landFromFilm}
          onClose={() => {
            setFilmOpen(false);
            setFilmCover(false);
            setMapHeld(false);
          }}
        />
      )}
      <h1 className="sr-only">{t.srTitle}</h1>
      <div className="atmosphere" aria-hidden />

      <div className="absolute inset-0 z-0">
        {booted && !mapHeld && area && beforeFrame && afterFrame && (
          <CompareMap
            beforeSrc={viewSrc(beforeFrame)}
            afterSrc={viewSrc(afterFrame)}
            sharpNow={sharpNow}
            bbox={[area.bbox[0], area.bbox[1], area.bbox[2], area.bbox[3]]}
            beforeYear={beforeFrame.year}
            afterYear={afterFrame.year}
            beforeLabel={`${beforeFrame.year}`}
            afterLabel={`${afterFrame.year}`}
            beforePick={beforePick}
            afterPick={afterPick}
            lookAt={lookAt}
            pin={place ? { lng: place.lng, lat: place.lat, label: place.label || t.yourPlace } : null}
            photos={mode === "photos" ? photoPins : []}
            activePhoto={mode === "photos" ? photoId : null}
            photoView={photoView}
            onPhoto={pickPhoto}
            neighbours={neighbours}
            onPickPlace={pickPlace}
            onEnterPlace={enterPlace}
            nextYear={mode === "swipe" && playing ? (nextBefore?.year ?? null) : null}
            onSettled={setSettledYear}
          />
        )}
      </div>

      {/* A photo's card: closed with its cross, like the lists; the list button on the panel brings the list. */}
      {mode === "photos" && selectedPhoto && !listOpen && (
        <PhotoCard
          photo={selectedPhoto}
          onClose={() => setPhotoId(null)}
          bottom={inset.bottom}
          // Under the year menus in the top corners.
          top={inset.top + 32}
          space={spaceYear != null ? { year: spaceYear, onShow: showFromSpace } : null}
          nearby={nearbyPhotos(selectedPhoto)}
          onPick={pickPhoto}
        />
      )}

      {/*
        The left column in Photos: every photo of the period as a contact sheet, by emirate. The emirate
        buttons only scroll the sheet and move the map; no photo is ever hidden.
      */}
      {mode === "photos" && listOpen && (
        <aside
          id="side-list"
          data-photo-list
          aria-label={t.modes.photos}
          className={sideColumn}
          style={{ top: inset.top - 12, bottom: inset.bottom - 12 }}
        >
          <div className="flex items-center gap-2 border-b border-white/12 py-2 ps-3.5 pe-2">
            <p className="min-w-0 flex-1 truncate caps text-white/60">{t.modes.photos}</p>
            <button
              type="button"
              onClick={() => setListOpen(false)}
              aria-label={t.photoListHide}
              title={t.photoListHide}
              className="grid size-7 shrink-0 place-items-center rounded-none text-white/60 hover:bg-white/10 hover:text-white"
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
                    <span className="font-num text-[11px] text-white/60">{String(gi + 1).padStart(2, "0")}</span>
                    <span className="font-display text-2xl leading-none text-white">{g.title}</span>
                  </h3>
                  <ul className="mt-3 grid grid-cols-2 gap-x-2.5 gap-y-4">
                    {g.photos.map((p) => {
                      const c = photoCopy(locale, p.id);
                      const active = photoId === p.id;
                      return (
                        <li key={p.id}>
                          <button type="button" data-id={p.id} onClick={() => pickPhoto(p.id)} aria-pressed={active} className="group block w-full text-start">
                            <span className={`relative block overflow-hidden bg-black ${active ? "outline-2 outline-offset-2 outline-white" : ""}`}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={photoThumb(p)}
                                alt=""
                                loading="lazy"
                                className="aspect-[4/3] w-full object-cover grayscale transition duration-500 group-hover:scale-[1.04] group-hover:grayscale-0"
                              />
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
      {mode !== "photos" && listOpen && (
        <aside
          id="side-list"
          aria-label={t.places}
          className={sideColumn}
          style={{ top: inset.top - 12, bottom: inset.bottom - 12 }}
        >
          <div className="flex items-center gap-2 border-b border-white/12 py-2 ps-3.5 pe-2">
            <QuietLink href={href("/places")} className="min-w-0 flex-1 truncate caps text-white/60 hover:text-sand">
              {t.places}
            </QuietLink>
            <button
              type="button"
              onClick={() => setListOpen(false)}
              aria-label={t.close}
              title={t.close}
              className="grid size-7 shrink-0 place-items-center rounded-none text-white/60 hover:bg-white/10 hover:text-white"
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
                    <p className="px-2 pb-1 pt-2 caps text-white/60">{emirateName(locale, e.id, e.title)}</p>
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
                              <span dir="ltr" className="block font-num text-[10px] tabular-nums text-white/60">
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

      {/* No z-index on the header itself: the bar sits above the side column (z-30), the cards under the bar below it. */}
      <header className="pointer-events-none absolute inset-x-0 top-0">
        {/* One solid bar edge to edge, one row: the wordmark and UAE 55 after it, the sections, then search and the menu. */}
        <div
          className={`pointer-events-auto relative z-40 flex flex-wrap items-center gap-x-3 border-b border-white/12 pb-(--bar-pb) [--bar-pb:0.25rem] pt-[max(0.25rem,env(safe-area-inset-top))] ps-[max(1rem,env(safe-area-inset-left))] pe-[max(0.5rem,env(safe-area-inset-right))] sm:[--bar-pb:0.375rem] sm:pt-[max(0.375rem,env(safe-area-inset-top))] sm:ps-5 sm:pe-3 ${BAR}`}
        >
          <div className="flex min-w-0 items-center gap-2 text-base leading-none min-[375px]:text-lg sm:text-xl">
            {/* One name, no mark: SAND TO CITY / UAE 55. */}
            <QuietLink href={href("/")} aria-label={SITE.title} className="min-w-0 truncate text-white">
              <Wordmark />
            </QuietLink>
            <Uae55Badge onWatch={watchFilm} slash className="h-9" />
          </div>
          <nav className="ms-auto hidden items-center gap-6 pe-3 sm:flex">
            {sections.map((l) => (
              <QuietLink key={l.href} href={href(l.href)} className={barLink(false)}>
                {l.label}
              </QuietLink>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => setMyYearOpen(true)}
            aria-label={myYear.cta}
            title={myYear.cta}
            className={`-me-3 ms-auto sm:ms-0 ${ICON_BUTTON}`}
          >
            <SearchIcon size={HEADER_ICON} />
          </button>
          <SiteMenu links={[{ href: "/", label: t.map, current: true }, ...sections]} />
        </div>

        <div className="relative z-20 px-3 sm:px-5">
        {mine != null && beforeFrame && (
          <div className="pointer-events-auto mt-2 flex max-w-md items-start gap-2 border border-sand/35 bg-ink px-3.5 py-2.5 animate-fade">
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-tight text-sand">{sinceOwn ? myYear.headline(mine) : myYear.theirHeadline(mine)}</p>
              <p className="mt-1 text-xs text-white/75">{sinceOwn ? myYear.body(yearsSince(mine)) : myYear.theirBody}</p>
              {beforeFrame.year !== mine && <p className="mt-1 text-[11px] text-white/60">{myYear.nearest(beforeFrame.year)}</p>}
              {place?.label && located && <p className="mt-1 truncate text-[11px] text-white/60">📍 {place.label}</p>}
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
              aria-label={myYear.clear} className="grid size-7 shrink-0 place-items-center rounded-none text-white/60 hover:bg-white/10 hover:text-white">
              <CloseIcon size={14} />
            </button>
          </div>
        )}

        {place && mode === "swipe" && !(mine != null && located) && (
          <div className="pointer-events-auto mt-2 flex max-w-md items-center gap-2 border border-white/12 bg-ink px-3 py-2 text-xs text-white/80">
            <div className="min-w-0 flex-1">
              <p>{located ? t.yourPlace : t.outsideTile}</p>
              {place.label && <p className="mt-0.5 truncate text-white/60">{place.label}</p>}
              {nearest && (
                <button type="button" onClick={openNearest} className="mt-1.5 text-[11px] text-sand underline underline-offset-2">
                  {t.openNearest}: {areaName(locale, nearest.id, nearest.title)}
                </button>
              )}
            </div>
            <button type="button" onClick={clearPlace} aria-label={t.close} className="grid size-7 shrink-0 place-items-center rounded-none text-white/60 hover:bg-white/10 hover:text-white">
              <CloseIcon size={14} />
            </button>
          </div>
        )}
        </div>
      </header>

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
        {/* One solid bar edge to edge. Phones: the timeline (Area) or the photo strip (Photos), then the
            tabs and share, then the credit line. Wide screens and phones on their side: tabs, timeline
            and share in one row, the credit line under it. */}
        <div
          className={`pointer-events-auto border-t border-white/12 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] ps-[max(0.75rem,env(safe-area-inset-left))] pe-[max(0.5rem,env(safe-area-inset-right))] sm:ps-5 sm:pe-3 ${BAR}`}
        >
          <div className="flex flex-wrap items-center gap-x-4">
            {/* Area / Photos / List: the two tabs switch what sits on the same map, List opens the open tab's list. */}
            <div role="group" className="order-1 flex shrink-0 items-center gap-2.5">
              {(["swipe", "photos"] as const).map((m) => {
                const on = mode === m;
                return (
                  <span key={m} className="flex items-center gap-2.5">
                    <button type="button" aria-pressed={on} onClick={() => switchMode(m)} className={`flex h-9 items-center ${barLink(on)}`}>
                      {m === "swipe" ? AREA_LABEL[locale] : t.modes.photos}
                    </button>
                    <span aria-hidden className="text-[11px] text-white/25">
                      /
                    </span>
                  </span>
                );
              })}
              <button
                type="button"
                onClick={() => setListOpen((open) => !open)}
                aria-expanded={listOpen}
                aria-controls="side-list"
                title={mode === "photos" ? t.photosCount(archivePhotos.length) : t.places}
                className={`flex h-9 items-center gap-1 ${barLink(listOpen)}`}
              >
                {LIST_LABEL[locale]}
                <ChevronIcon size={12} className={`shrink-0 transition ${listOpen ? "" : "rotate-180"}`} />
              </button>
            </div>

            {mode === "swipe" && area && beforeFrame && (
              // One timeline for the place: winters and "My year"; play steps the old side. On phones
              // it is the top row, the tabs under it within the thumb's reach. Play is the one filled
              // button of the bar, a step away from the scale, so a tap at the start of the timeline
              // never hits it (and the reverse).
              <div dir="ltr" className="order-first flex basis-full items-center gap-3 lg:order-2 lg:basis-0 lg:flex-1 lg:gap-4 short:order-2 short:basis-0 short:flex-1">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? t.pause : t.play}
                  title={playing ? t.pause : t.play}
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-sand text-ink transition hover:opacity-85 active:scale-95"
                >
                  {playing ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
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
                      setOpening(false);
                      setBefore(frames[i].year);
                    }}
                  />
                </div>
              </div>
            )}

            {/* Photos: the timeline's place holds a strip of every photo, oldest first; a tap opens its card. */}
            {mode === "photos" && (
              <div
                ref={stripRef}
                dir="ltr"
                className="order-first flex basis-full gap-1 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:order-2 lg:basis-0 lg:flex-1 short:order-2 short:basis-0 short:flex-1"
              >
                {archivePhotos.map((p) => {
                  const active = p.id === photoId;
                  const name = titleWithYears(photoCopy(locale, p.id)?.title ?? p.title, p, ", ", true);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-id={p.id}
                      onClick={() => pickPhoto(p.id)}
                      aria-pressed={active}
                      aria-label={name}
                      title={name}
                      className="group relative size-9 shrink-0 overflow-hidden bg-black"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoThumb(p)}
                        alt=""
                        loading="lazy"
                        className={`size-full object-cover transition ${active ? "" : "grayscale group-hover:grayscale-0"}`}
                      />
                      {active && <span aria-hidden className="absolute inset-0 border-2 border-white" />}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="order-3 ms-auto flex shrink-0 items-center">
              {/* A word, like the tabs beside it. */}
              <button type="button" onClick={openShare} className={`flex h-9 items-center px-1 ${barLink(false)}`}>
                {t.share}
              </button>
            </div>
          </div>
          {/* The imagery credit, grey, at the very bottom of the panel. */}
          {creditRow("pb-0.5")}
        </div>
      </footer>
    </div>
  );
}
