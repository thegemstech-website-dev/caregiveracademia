/**
 * CMS sections made only of headings and text are part of a page's wording.
 * Designed pages read them as text, in the page's block order; sections with
 * images, posts, files or other widgets are drawn as blocks instead.
 */
type Raw = Record<string, unknown>;

const textWidgets = new Set(["HEADING", "TEXT", "RICHTEXT", "MARKDOWN"]);

const list = (v: unknown): Raw[] =>
  Array.isArray(v) ? v.filter((x): x is Raw => !!x && typeof x === "object") : [];
const str = (v: unknown) => (typeof v === "string" ? v : "");
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const widgets = (section: Raw | undefined) =>
  list((section?.content as Raw | undefined)?.widgets);

/** True when every widget of an active section is a heading or text. */
export function isTextSection(section: Raw | undefined) {
  if (!section || section.isActive === false) return false;
  const all = widgets(section);
  return (
    all.length > 0 &&
    all.every((w) => textWidgets.has(str(w.type).toUpperCase()))
  );
}

/** Text with any HTML tags removed, for comparing and short titles. */
const plain = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/**
 * A section's heading when it has no Heading widget, so one missing heading
 * can never shift the page's sections: its first one-line text widget, or
 * else its CMS name without the "Page · " prefix.
 */
function fallbackTitle(section: Raw, all: Raw[]) {
  if (all.some((w) => str(w.type).toUpperCase() === "HEADING")) return null;
  const first = all.find((w) => plain(str((w.data as Raw | undefined)?.content)));
  const text = first ? plain(str((first.data as Raw | undefined)?.content)) : "";
  const oneLine = text && text.length <= 90 && !/<(h[1-6]|ul|ol|img|table)\b/i.test(
    str((first?.data as Raw | undefined)?.content),
  );
  if (first && oneLine) return { title: text, skip: first };
  const name = str(section.name).split("·").pop()?.trim() || "";
  return name ? { title: name, skip: null } : null;
}

/** A text section as HTML: a heading becomes an h2, text becomes paragraphs. */
export function sectionHtml(section: Raw) {
  const all = widgets(section);
  const fallback = fallbackTitle(section, all);
  const head = fallback ? "<h2>" + esc(fallback.title) + "</h2>\n" : "";
  return head + all
    .filter((w) => w !== fallback?.skip)
    .map((w) => {
      const content = str((w.data as Raw | undefined)?.content).trim();
      if (!content) return "";
      switch (str(w.type).toUpperCase()) {
        case "HEADING":
          return "<h2>" + esc(content) + "</h2>";
        case "RICHTEXT":
          return content;
        default:
          // The CMS editor may save formatted text as HTML here too.
          if (/^<[a-z][\s\S]*>$/i.test(content)) return content;
          return content
            .split(/\n\s*\n/)
            .map((p) => "<p>" + esc(p.trim()) + "</p>")
            .join("\n");
      }
    })
    .filter(Boolean)
    .join("\n");
}

/** Section ids a block refers to, whether one or many. */
export function blockSectionIds(block: Raw) {
  const many = Array.isArray(block.sectionIds) ? block.sectionIds : [];
  return [block.sectionId, ...many]
    .map((v) => Number(v))
    .filter((n) => Number.isFinite(n) && n > 0);
}

/** Blocks in the editor's order; blocks without one keep their place. */
export function ordered(blocks: Raw[]) {
  return blocks
    .map((b, i) => ({ b, i, o: b.order == null ? i : Number(b.order) }))
    .sort((x, y) => x.o - y.o || x.i - y.i)
    .map((x) => x.b);
}

/** The page's sections, by id, from a live-view response. */
export function sectionMap(content: Raw | undefined) {
  const resolved = (content?.resolved || {}) as Raw;
  return new Map(list(resolved.sections).map((s) => [Number(s.id), s]));
}
