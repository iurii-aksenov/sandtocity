import type { Metadata } from "next";
import Link from "next/link";
import { ATTRIBUTION, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "How it works",
  description: "Data sources, resolution and accuracy of the Dubai growth map.",
};

export default function HowItWorks() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 leading-relaxed">
      <Link href="/" className="text-sm text-accent underline">
        ← Back to the map
      </Link>
      <h1 className="mt-6 text-3xl font-semibold">How it works</h1>

      <h2 className="mt-8 text-xl font-semibold">Data</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>
          <b>1985–2015:</b> Landsat 5, 7 and 8 (NASA / USGS), 30 m per pixel, one cloud-free winter
          composite per year.
        </li>
        <li>
          <b>2016–2026:</b> Copernicus Sentinel-2, 10 m per pixel, monthly composites; Sentinel-1
          radar helps to tell sand from concrete.
        </li>
        <li>Everything is free, open data; the code is open source.</li>
      </ul>

      <h2 className="mt-8 text-xl font-semibold">What you can and cannot see</h2>
      <p className="mt-2">
        At 10 m a pixel is roughly a villa plot; at 30 m it is a small block. You will see new
        districts, roads, islands and large buildings appear, not individual houses. Summer months
        are often hazy with dust and are skipped.
      </p>

      <h2 className="mt-8 text-xl font-semibold">“Built around year X”</h2>
      <p className="mt-2">
        A classifier labels each pixel built-up or not for every year. The construction year is the
        first year after which the pixel stays built for at least two consecutive years. Accuracy
        figures will be published here with the first data release.
      </p>

      <p className="mt-10 text-sm text-stone-500">
        {ATTRIBUTION}. Not affiliated with any government body.{" "}
        <a href={SITE.repo} className="underline">
          Source code
        </a>
        .
      </p>
    </main>
  );
}
