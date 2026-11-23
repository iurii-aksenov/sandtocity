/**
 * A page title set as the magazine sets it: the head in the serif, the tail on its own line in its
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
      <span className="font-sub mt-2 block text-[0.8em] normal-case leading-[1.05]">{m[2]}</span>
    </>
  );
}
