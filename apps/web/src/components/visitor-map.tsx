import { COUNTRY_POINT, LAND, LAND_ROWS, VISITORS, type VisitorCopy } from "@/lib/visitor-map";

/** One grid cell in SVG units. */
const CELL = 10;
const UAE = "AE";

type Lit = { x: number; y: number; size: number; uae: boolean };

const isLand = (row: number, col: number) => LAND_ROWS[row]?.[col] === "1";

/**
 * Each country's dot on a grid cell of its own. A point that falls in the sea at this coarse grid
 * (coasts: the UAE, Bangladesh, Denmark) or on a neighbour's cell (Slovenia next to Austria) moves to
 * the nearest free land cell one step away. Islands with no land cell of their own (Taiwan, Cyprus)
 * keep their own spot in the sea; a country already taken keeps the larger size.
 */
function litCells(): Lit[] {
  const taken = new Map<string, Lit>();
  const entries = VISITORS.split(" ").map((entry) => ({ code: entry.slice(0, 2), size: Number(entry.slice(2)) }));
  // Larger countries first, so they keep their true cell and the small ones move around them.
  entries.sort((a, b) => b.size - a.size);
  for (const { code, size } of entries) {
    const point = COUNTRY_POINT[code];
    if (!point) continue;
    const fx = (point[1] - LAND.west) / LAND.step;
    const fy = (LAND.north - point[0]) / LAND.step;
    let row = Math.floor(fy);
    let col = Math.floor(fx);
    if (row < 0 || row >= LAND_ROWS.length || col < 0 || col >= LAND_ROWS[0].length) continue;
    if (!isLand(row, col) || taken.has(`${row}:${col}`)) {
      let best: [number, number] | undefined;
      let bestDistance = Infinity;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const r = row + dr;
          const c = col + dc;
          if (!isLand(r, c) || taken.has(`${r}:${c}`)) continue;
          const distance = (r + 0.5 - fy) ** 2 + (c + 0.5 - fx) ** 2;
          if (distance < bestDistance) [best, bestDistance] = [[r, c], distance];
        }
      }
      if (best) [row, col] = best;
    }
    const key = `${row}:${col}`;
    const old = taken.get(key);
    taken.set(key, { x: (col + 0.5) * CELL, y: (row + 0.5) * CELL, size: Math.max(size, old?.size ?? 0), uae: code === UAE || !!old?.uae });
  }
  return [...taken.values()];
}

const LIT = litCells();

/** A curve from a country to the UAE, bowed northwards by a quarter of its length. */
function arc(from: Lit, to: Lit): string {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  let nx = -dy;
  let ny = dx;
  if (ny > 0) [nx, ny] = [-nx, -ny];
  const k = 0.25;
  return `M${from.x} ${from.y}Q${(mx + nx * k).toFixed(1)} ${(my + ny * k).toFixed(1)} ${to.x} ${to.y}`;
}
const LIT_KEYS = new Set(LIT.map((cell) => `${(cell.y / CELL - 0.5).toFixed(0)}:${(cell.x / CELL - 0.5).toFixed(0)}`));

/**
 * The world as a grid of grey dots (land only, no borders) with a bright dot in every country the
 * site was opened from, larger where more people came, and a ring on the UAE. No numbers anywhere.
 * Always left to right, like every map on the site.
 */
export default function VisitorMap({ copy }: { copy: VisitorCopy }) {
  const width = LAND_ROWS[0].length * CELL;
  const height = LAND_ROWS.length * CELL;
  const land: string[] = [];
  LAND_ROWS.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === "1" && !LIT_KEYS.has(`${r}:${c}`)) land.push(`M${(c + 0.5) * CELL} ${(r + 0.5) * CELL}h0`);
    }
  });
  const lit = LIT;
  const uae = lit.find((cell) => cell.uae);
  return (
    <figure dir="ltr" className="mt-10 sm:mt-14">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${copy.title}: ${copy.sub}`} className="block h-auto w-full text-white">
        {/* Land: one round-capped zero-length stroke per cell, a single path. */}
        <path d={land.join("")} stroke="currentColor" strokeOpacity={0.2} strokeWidth={CELL * 0.5} strokeLinecap="round" fill="none" />
        {uae && (
          <path
            data-arcs
            d={lit.filter((cell) => !cell.uae).map((cell) => arc(cell, uae)).join("")}
            stroke="currentColor"
            strokeOpacity={0.18}
            strokeWidth={0.8}
            fill="none"
          />
        )}
        {lit.map((cell, i) => (
          <g key={i}>
            {cell.size > 1 && (
              <circle
                cx={cell.x}
                cy={cell.y}
                r={cell.size === 3 ? CELL * 1.5 : CELL * 0.95}
                fill="currentColor"
                fillOpacity={0.2}
                className="motion-safe:animate-pulse"
                style={{ animationDelay: `${(i * 0.37) % 2}s`, animationDuration: "3s" }}
              />
            )}
            <circle cx={cell.x} cy={cell.y} r={CELL * [0, 0.34, 0.46, 0.58][cell.size]} fill="currentColor" />
          </g>
        ))}
        {uae && <circle cx={uae.x} cy={uae.y} r={CELL * 2} fill="none" stroke="currentColor" strokeWidth={1.5} />}
      </svg>
      <figcaption dir="auto" className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/60">
        <span className="inline-flex items-center gap-2">
          <svg aria-hidden viewBox="0 0 10 10" className="size-2.5 text-white">
            <circle cx={5} cy={5} r={4} fill="currentColor" />
          </svg>
          {copy.country}
        </span>
        <span className="inline-flex items-center gap-2">
          <svg aria-hidden viewBox="0 0 12 12" className="size-3 text-white">
            <circle cx={6} cy={6} r={5} fill="none" stroke="currentColor" strokeWidth={1.5} />
          </svg>
          {copy.uae}
        </span>
      </figcaption>
    </figure>
  );
}
