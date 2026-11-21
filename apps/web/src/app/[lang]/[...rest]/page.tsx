import { notFound } from "next/navigation";

// Unknown addresses are not prerendered: render the "not found" page on request.
export const instant = false;

/** Any other address under a language: the site's own "not found" page (../not-found.tsx), not the bare default. */
export default function UnknownPage() {
  notFound();
}
