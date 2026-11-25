import type { ArchivePhoto } from "./archive";

const M_PER_DEG = 111_320;

export type ViewFeature = {
  type: "Feature";
  properties: Record<string, never>;
  geometry: { type: "Polygon"; coordinates: [number, number][][] } | { type: "LineString"; coordinates: [number, number][] };
};

/**
 * Which way the camera looked: the stored bearing, else the direction to the subject.
 * Orbital shots and photos with no direction get none.
 */
export function lookDirection(photo: ArchivePhoto): { bearing: number; dist: number; kx: number } | null {
  if (photo.kind === "orbital") return null;
  const { lat, lng } = photo.shotFrom;
  const kx = M_PER_DEG * Math.cos((lat * Math.PI) / 180);
  const dx = (photo.subject.lng - lng) * kx;
  const dy = (photo.subject.lat - lat) * M_PER_DEG;
  const dist = Math.hypot(dx, dy);
  const bearing = photo.bearing ?? (dist > 30 ? (Math.atan2(dx, dy) * 180) / Math.PI : null);
  return bearing == null ? null : { bearing, dist, kx };
}

/** Where the camera looked, as a 50° wedge from the shot point (PastVu-style). */
export function viewCone(photo: ArchivePhoto): ViewFeature | null {
  const look = lookDirection(photo);
  if (!look) return null;
  const { lat, lng } = photo.shotFrom;
  const { bearing, dist, kx } = look;
  const radius = Math.min(3000, Math.max(250, dist || 400));
  const ring: [number, number][] = [[lng, lat]];
  for (let a = bearing - 25; a <= bearing + 25; a += 5) {
    const r = (a * Math.PI) / 180;
    ring.push([lng + (Math.sin(r) * radius) / kx, lat + (Math.cos(r) * radius) / M_PER_DEG]);
  }
  ring.push([lng, lat]);
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } };
}

/** The dashed line from the camera to what it shows: the legend "from ---- at" on the photo card. */
export function viewLine(photo: ArchivePhoto): ViewFeature {
  return {
    type: "Feature",
    properties: {},
    geometry: {
      type: "LineString",
      coordinates: [
        [photo.shotFrom.lng, photo.shotFrom.lat],
        [photo.subject.lng, photo.subject.lat],
      ],
    },
  };
}

export type ViewBounds = { box: [[number, number], [number, number]]; maxZoom: number };

/**
 * What the map frames for an open photo: its wedge and its dashed line. A wedge is worth coming close
 * for (zoom 15: a 30 m winter pixel is still readable); a photo with no direction keeps more around it.
 */
export function viewBounds(photo: ArchivePhoto): ViewBounds {
  const cone = viewCone(photo)?.geometry;
  const points = [
    [photo.shotFrom.lng, photo.shotFrom.lat],
    [photo.subject.lng, photo.subject.lat],
    ...(cone?.type === "Polygon" ? cone.coordinates[0] : []),
  ];
  const lng = points.map((p) => p[0]);
  const lat = points.map((p) => p[1]);
  return {
    box: [
      [Math.min(...lng), Math.min(...lat)],
      [Math.max(...lng), Math.max(...lat)],
    ],
    maxZoom: cone ? 15 : 13,
  };
}
