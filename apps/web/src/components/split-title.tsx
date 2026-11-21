/**
 * A page title of the form "A: B", set as the brand book does: A in the grotesk, B on its own line
 * in the italic serif. Titles without a colon render as they are.
 */
export function SplitTitle({ text }: { text: string }) {
  const m = text.match(/^(.+?)\s*[:：]\s*(.+)$/u);
  if (!m) return <>{text}</>;
  return (
    <>
      {m[1]}
      <span className="font-sub mt-1 block text-[0.85em] leading-[1.05] text-sand">{m[2]}</span>
    </>
  );
}
