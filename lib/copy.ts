import "server-only";
import { cache } from "react";
import { cmsLive } from "./cms";
import { fill } from "./content";
import { parse } from "./parse";
import { blockSectionIds, ordered, sectionMap } from "./sections";
import { items, withoutPhotos, words, type Rich } from "./rich";
import { isTag, links, part, type Block } from "./text";
export { part, vars, type Block, type Link, type Part } from "./text";

/**
 * Page text: the wording of a designed page's fixed spots (hero pills, card
 * labels, steps, buttons). Each spot is a CMS section attached to the page and
 * named "<Page> · <Spot> (page text)", e.g. "Home · Hero (page text)".
 *
 * In the section:
 *   Heading            -> title (often the small label above a heading)
 *   Text / Rich text   -> a Heading 2 inside it is heading; the first paragraph is
 *                         text; bullet points are list; links are links (buttons);
 *                         bold text is tag; the first picture is photo;
 *                         Heading 3 sub-headings start cards (items, see part())
 * Text may use {placeholders}: the Site details ones, and the page's own,
 * such as {courses}, filled in with vars().
 *
 * These sections are left out of the page's running text, so adding one never
 * shifts the page's other sections.
 */
export const PAGE_TEXT = /\(page text\)\s*$/i;


const empty: Block = { title: "", heading: "", body: [], text: "", list: [], links: [], tag: "", photos: [], items: [], has: false };

/** "Home · Hero pills (page text)" -> "hero pills" */
const keyOf = (name: string) =>
  name
    .replace(PAGE_TEXT, "")
    .split("·")
    .pop()!
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");



const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** A spot's widgets as HTML: Heading -> h2, text as written (no guessed headings). */
function spotHtml(section: Record<string, unknown>) {
  const widgets = ((section.content as { widgets?: unknown[] } | undefined)?.widgets || []) as {
    type?: string;
    data?: { content?: string };
  }[];
  return widgets
    .map((w) => {
      const c = String(w.data?.content ?? "").trim();
      if (!c) return "";
      if (String(w.type).toUpperCase() === "HEADING") return "<h2>" + esc(c) + "</h2>";
      return /^<[a-z][\s\S]*>$/i.test(c) ? c : c.split(/\n\s*\n/).map((p) => "<p>" + esc(p) + "</p>").join("");
    })
    .join("\n");
}

async function block(section: Record<string, unknown>): Promise<Block> {
  const nodes = parse(await fill(spotHtml(section), true));
  const heads = nodes.filter((n) => isTag(n, "h2"));
  // A Heading widget comes first; a second Heading 2 (typed in the text) is the main heading.
  const [label, main] = heads.length > 1 ? heads : [heads[0], undefined];
  const body = nodes.filter((n) => n !== label && n !== main);
  const before = body.findIndex((n) => isTag(n, "h3"));
  const top = before < 0 ? body : body.slice(0, before);
  return {
    ...part(label ? words([label]) : "", top),
    heading: main ? words([main]) : "",
    body: withoutPhotos(top),
    items: items(body),
    has: true,
  };
}



/** A page's text spots by name. Missing spots come back empty, so they hide. */
export const getText = cache(async (slug: string) => {
  const spots = await getSpots(slug);
  return (key: string): Block => spots[key.toLowerCase()] ?? empty;
});
export type Text = Awaited<ReturnType<typeof getText>>;

/** All of a page's text spots, keyed by spot name in lower case. */
export const getSpots = cache(async (slug: string): Promise<Record<string, Block>> => {
  const content = await cmsLive("page", slug);
  const page = content?.page as { blocks?: Record<string, unknown>[] } | undefined;
  const found = sectionMap(content);
  const spots = new Map<string, Block>();
  for (const b of ordered(Array.isArray(page?.blocks) ? page!.blocks : [])) {
    if (b.type !== "section") continue;
    for (const id of blockSectionIds(b)) {
      const s = found.get(id);
      const name = typeof s?.name === "string" ? s.name : "";
      if (!s || s.isActive === false || !PAGE_TEXT.test(name)) continue;
      spots.set(keyOf(name), await block(s));
    }
  }
  return Object.fromEntries(spots);
});

/** Call links ("tel:") in a CMS text, and the text without the lines holding them. */
export function phonesIn(nodes: Rich[]) {
  const phones = links(nodes).filter((l) => l.href.startsWith("tel:"));
  const onlyPhones = (n: Rich): boolean => {
    if (typeof n === "string") return !n.trim() || /^[\s,·|/–-]*$/.test(n);
    if (n.tag === "a") return !!n.href?.startsWith("tel:");
    return n.kids.length > 0 && n.kids.every(onlyPhones);
  };
  return { phones, rest: nodes.filter((n) => typeof n === "string" || n.tag !== "p" || !onlyPhones(n)) };
}
