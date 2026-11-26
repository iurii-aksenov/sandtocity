import QuietLink from "@/components/quiet-link";
import { HISTORY, type PlaceHistory } from "@/lib/history";
import type { Locale } from "@/lib/locale";

/** How a place was built: dated entries, each with its frame on the map and the numbered sources of its dates. */
export default function PlaceHistorySection({
  history,
  locale,
  name,
  frameHref,
}: {
  history: PlaceHistory;
  locale: Locale;
  name: string;
  frameHref: (year: number) => string;
}) {
  const copy = HISTORY[locale];
  return (
    <section id="history" className="mt-10 scroll-mt-24">
      <h2 className="font-display text-3xl text-white">{copy.title(name)}</h2>
      <p className="mt-3 max-w-2xl text-white/80">{history.lede}</p>
      <ol className="mt-6 max-w-3xl border-t border-white/12">
        {history.entries.map((entry) => (
          <li key={entry.when} className="grid gap-x-8 gap-y-1 border-b border-white/12 py-4 sm:grid-cols-[8.5rem_1fr]">
            <p className="font-display text-xl text-white">
              <span dir="ltr">{entry.when}</span>
            </p>
            <div>
              <p className="text-sm leading-relaxed text-white/80">
                {entry.text}
                {entry.sources.length > 0 && (
                  <sup className="ms-1 whitespace-nowrap">
                    {entry.sources.map((n) => (
                      <a key={n} href={`#source-${n}`} className="px-0.5 font-num text-[11px] text-white/65 hover:text-white">
                        [{n}]
                      </a>
                    ))}
                  </sup>
                )}
              </p>
              {entry.frame != null && (
                <QuietLink href={frameHref(entry.frame)} rel="nofollow" className="mt-2 inline-block text-sm text-white/65 underline decoration-white/30 underline-offset-4 hover:text-white">
                  {copy.frame(entry.frame)}
                </QuietLink>
              )}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 max-w-2xl text-sm text-white/65">{copy.method}</p>
      {history.sources.length > 0 && (
        <>
          <h3 className="mt-6 font-display text-xl text-white">{copy.sources}</h3>
          <ol className="mt-2 max-w-3xl space-y-1 text-sm text-white/65" lang="en" dir="ltr">
            {history.sources.map((s, i) => (
              <li key={s.url} id={`source-${i + 1}`} className="flex scroll-mt-24 gap-2 target:text-white">
                <span className="w-6 shrink-0 font-num">{i + 1}.</span>
                <a href={s.url} rel="noopener" className="underline decoration-white/30 underline-offset-4 hover:text-white">
                  {s.label}
                </a>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
