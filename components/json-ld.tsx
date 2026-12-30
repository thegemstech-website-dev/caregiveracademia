import { origin } from "@/lib/meta";

/** Structured data for search engines. "<" is escaped so content can never close the script. */
export function JsonLd({ data }: { data: object | object[] }) {
  const graph = Array.isArray(data) ? data : [data];
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c"),
      }}
    />
  );
}

/** A breadcrumb trail from Home; paths are site paths like "/services". */
export const breadcrumbs = (trail: { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", path: "/" }, ...trail].map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: c.name,
    item: origin + (c.path === "/" ? "/" : c.path.replace(/\/?$/, "/")),
  })),
});

/** The institute, as named in the site-wide schema in the layout. */
export const provider = { "@id": origin + "/#institute" };
