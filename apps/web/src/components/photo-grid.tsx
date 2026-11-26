import Link from "next/link";
import "@/components/photo-grid.css";
import { ZIGZAG_GRID, zigzag } from "@/components/cover";
import { photoMedium, photoThumb, type ArchivePhoto } from "@/lib/archive";

/**
 * The photos of one emirate as on /photos, oldest first, also on its own page (/emirates/…): the same grid, the
 * same fold, so the two read alike.
 */

/** The zigzag repeats after 18 cards (2, 3 columns × 3 heights): classes, not an inline style on each of 680 cards. */
const ZIGZAGS = 18;
const ZIGZAG_CSS = Array.from({ length: ZIGZAGS }, (_, i) => `.zz${i}{${Object.entries(zigzag(i)).map(([k, v]) => `${k}:${v}`).join(";")}}`).join("");

/** An emirate with more photos than FOLD_OVER shows FOLD_TO of them until asked: by position, not a class on each card. */
const FOLD_OVER = 30;
const FOLD_TO = 24;
const FOLD_CSS = `ul:has(+.pg-show>:not(:checked))>li:nth-child(n+${FOLD_TO + 1}){display:none}`;

/** Once on a page with any PhotoGrid. */
export function PhotoGridStyle() {
  return <style>{ZIGZAG_CSS + FOLD_CSS}</style>;
}

export default function PhotoGrid({
  photos,
  href,
  alt,
  caption,
  showAll,
}: {
  /** Oldest first. */
  photos: ArchivePhoto[];
  href: (p: ArchivePhoto) => string;
  alt: (p: ArchivePhoto) => string;
  caption: (p: ArchivePhoto) => string;
  /** The words of the button under a folded grid. */
  showAll: string;
}) {
  return (
    <>
      {/* Out of step as in a journal, but still rows: read across, the years only go up. */}
      <ul className={ZIGZAG_GRID}>
        {photos.map((p, i) => (
          <li key={p.id} className={`pg-card zz${i % ZIGZAGS}`}>
            {/* No prefetch: scrolling past hundreds of cards would render hundreds of map pages on the Worker. */}
            <Link href={href(p)} prefetch={false}>
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoThumb(p)}
                  // Portrait crops of a 4:3 thumbnail blur on a wide card: the 600 px copy covers those.
                  srcSet={`${photoThumb(p)} 240w, ${photoMedium(p)} 640w`}
                  sizes="(min-width:1024px) 18vw,(min-width:640px) 30vw,48vw"
                  alt={alt(p)}
                  loading="lazy"
                />
              </div>
              <p>{caption(p)}</p>
            </Link>
          </li>
        ))}
      </ul>
      {/* A long emirate shows its first FOLD_TO and a button for the rest, so the next one is a few screens on,
          not fifty. A checkbox, not a script: the rest is in the page all along, for search engines, and the
          lazy pictures of hidden cards do not load until it is ticked. The box is inside the button, not
          before the grid: ticking it focuses it, and the page would jump up to wherever it stood. */}
      {photos.length > FOLD_OVER && (
        <label className="pg-show caps">
          <input type="checkbox" className="sr-only" />
          {showAll}
        </label>
      )}
    </>
  );
}
