"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "./language";
import { REPO_URL } from "@/lib/site";
import QuietLink from "./quiet-link";

/** First year of the project: the line reads "© 2026" and later "© 2026–2027". */
const FIRST_YEAR = 2026;
/** Year of the build, so prerendered HTML already carries a year. */
const BUILD_YEAR = Number(process.env.NEXT_PUBLIC_BUILD_YEAR) || FIRST_YEAR;

const noop = () => () => {};

/**
 * The year comes from the build for the server HTML and from the visitor's clock after hydration,
 * so the line stays current even if the site is not rebuilt in January.
 */
function useYears() {
  const year = Math.max(useSyncExternalStore(noop, () => new Date().getFullYear(), () => BUILD_YEAR), FIRST_YEAR);
  return year > FIRST_YEAR ? `${FIRST_YEAR}–${year}` : `${FIRST_YEAR}`;
}

/**
 * "© 2026 SANDTOCITY. All rights reserved, except the satellite imagery: CC BY 4.0. GitHub"
 * The exception matters: the imagery is licensed CC BY 4.0 (see /how-it-works#license).
 */
export default function Copyright({ className = "" }: { className?: string }) {
  const { t, href } = useI18n();
  const years = useYears();
  return (
    <p className={className}>
      <span dir="ltr">
        © {years} SANDTOCITY.
      </span>{" "}
      {t.rightsReserved}{" "}
      <QuietLink href={`${href("/how-it-works")}#license`} className="underline underline-offset-2 hover:text-foreground">
        CC BY 4.0
      </QuietLink>
      .{" "}
      <a href={REPO_URL} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">
        GitHub
      </a>
    </p>
  );
}

/** Short form for the map's expanded credits line: "© 2026 SANDTOCITY · CC BY 4.0 · GitHub". */
export function CopyrightShort() {
  const { href } = useI18n();
  const years = useYears();
  return (
    <>
      <span dir="ltr" className="whitespace-nowrap">© {years} SANDTOCITY</span>
      {" · "}
      <QuietLink href={`${href("/how-it-works")}#license`} className="underline-offset-2 hover:underline">
        CC BY 4.0
      </QuietLink>
      {" · "}
      <a href={REPO_URL} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
        GitHub
      </a>
    </>
  );
}
