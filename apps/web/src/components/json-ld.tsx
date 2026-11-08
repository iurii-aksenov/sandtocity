/** schema.org structured data for search engines and AI answer engines. Server-rendered, no JS. */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  // `<` is escaped so a value can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
