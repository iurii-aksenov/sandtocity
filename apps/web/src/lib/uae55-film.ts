import { mediaUrl } from "./catalog";

/**
 * The UAE 55 film (components/uae55-film.tsx): the whole country and its coast, one picture per
 * winter, drawn by pipeline/scripts/uae_film.py. Goes with lib/uae55.ts after New Year,
 * except `filmSrc`, `WIDE_BOX` and the small wide pictures: the map lays them under its old side
 * while it loads (components/compare-map.tsx, `putBase`).
 */

/** The Union, 2 December 1971: where the counter starts. */
export const FOUNDED = 1971;
/** The first winter with a picture from space. */
export const FIRST = 1986;
export const LAST = 2026;

/** Bump on every rebuild of the frames: browsers keep the files for a day. */
const FILM_V = "2026-11-25";

/** lng/lat: west, south, east, north. */
type Box = readonly [number, number, number, number];
/** A box in Web Mercator, 0..1 over the world, y down. */
export type Rect = { x: number; y: number; w: number; h: number };

const mx = (lng: number) => (lng + 180) / 360;
const my = (lat: number) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
const rect = (b: Box): Rect => ({ x: mx(b[0]), y: my(b[3]), w: mx(b[2]) - mx(b[0]), h: my(b[1]) - my(b[3]) });
export const project = (lng: number, lat: number) => ({ x: mx(lng), y: my(lat) });

/** What each picture covers: PADDED and COAST of uae_film.py. */
export const WIDE_BOX: [number, number, number, number] = [51.1, 22.3, 57.05, 26.5];
export const WIDE = rect(WIDE_BOX);
export const COAST = rect([54.05, 24.15, 55.85, 25.65]);

export type Shot = "wide" | "coast";
export function filmSrc(shot: Shot, year: number, small: boolean): string {
  return `${mediaUrl(`/samples/uae55/${shot}${small ? "-s" : ""}/${year}.webp`)}?v=${FILM_V}`;
}

/** The whole country, and where the camera comes down: Abu Dhabi to Ajman. */
const START = rect([51.45, 22.75, 56.78, 26.2]);
const END = rect([54.2, 24.36, 55.62, 25.46]);

/** Centre and width of the view; the height follows from the screen. */
export type Camera = { x: number; y: number; w: number };

/** The view of `box` on a screen: all of it, nudged down on a tall screen (the words are above it). */
function frame(box: Rect, aspect: number, fill: number): Camera {
  const w = Math.max(box.w, box.h * aspect) * fill;
  const drop = aspect < 1 ? (w / aspect) * 0.1 : 0;
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 - drop, w };
}

/** The camera on its way down: 0 the country, 1 the coast. Straight in, at an even pace of zoom. */
export function cameraAt(t: number, aspect: number): Camera {
  const a = frame(START, aspect, aspect < 1 ? 0.96 : 0.93);
  const b = frame(END, aspect, aspect < 1 ? 1.08 : 1.04);
  const w = a.w * (b.w / a.w) ** t;
  const k = (a.w - w) / (a.w - b.w);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w };
}

/** The same view on the MapLibre map underneath (512 px tiles). */
export function mapView(cam: Camera, screenWidth: number) {
  return {
    lng: cam.x * 360 - 180,
    lat: (Math.atan(Math.sinh(Math.PI * (1 - 2 * cam.y))) * 180) / Math.PI,
    zoom: Math.log2(screenWidth / (cam.w * 512)),
  };
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** How far down the camera is in a given year: the country first, then in, then still. */
export function descent(year: number): number {
  const t = clamp((year - 1990) / (2022 - 1990));
  // Smootherstep: no jerk at either end.
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Years per second: the counter runs up to the first picture, then a winter every 0.6 s or so. */
export function pace(year: number): number {
  if (year < FIRST) return 1.1 + 5 * Math.sin((Math.PI * (year - FOUNDED)) / (FIRST - FOUNDED));
  return 1.6 * Math.min(1, 0.4 + (year - FIRST) / 4, 0.35 + (LAST - year) / 3);
}

/** The seats of the seven emirates, for orientation. `close`: only once the camera is near. */
export const SEATS: readonly { id: string; title: string; lng: number; lat: number; close?: boolean; east?: boolean }[] = [
  { id: "abu_dhabi", title: "Abu Dhabi", lng: 54.345, lat: 24.485 },
  { id: "dubai", title: "Dubai", lng: 55.285, lat: 25.272 },
  { id: "sharjah", title: "Sharjah", lng: 55.375, lat: 25.362, close: true },
  { id: "ajman", title: "Ajman", lng: 55.425, lat: 25.418, close: true },
  { id: "umm_al_quwain", title: "Umm Al Quwain", lng: 55.545, lat: 25.6, close: true },
  { id: "ras_al_khaimah", title: "Ras Al Khaimah", lng: 55.935, lat: 25.8 },
  { id: "fujairah", title: "Fujairah", lng: 56.35, lat: 25.125, east: true },
];
