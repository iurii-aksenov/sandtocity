/**
 * A page title set as the brand book does: the head in the grotesk, the tail on its own line in the
 * italic serif. The tail is what follows a colon ("UAE from space: 31 places, …") or, failing that,
 * the year range after the last comma ("Dubai Marina from space, 1986 to 2026"). Other titles render as they are.
 */
const SPLITS = [/^(.+?)\s*[:：]\s*(.+)$/u, /^(.+)[,،]\s*([^,،]*\p{Nd}{4}[^,،]*)$/u];

export function SplitTitle({ text }: { text: string }) {
  const m = SPLITS.map((re) => text.match(re)).find(Boolean);
  if (!m) return <>{text}</>;
  return (
    <>
      {m[1]}
      <span className="font-sub mt-1 block text-[0.85em] leading-[1.05] text-sand">{m[2]}</span>
    </>
  );
}
