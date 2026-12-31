import { list, photo, words, type Item, type Photo, type Rich } from "./rich";

/** Page text shapes and helpers shared by server and browser code (see lib/copy.ts). */
export type Link = { label: string; href: string };
export type Part = {
  title: string;
  text: string;
  list: string[];
  links: Link[];
  tag: string;
  photo?: Photo;
  photos: Photo[];
};
export type Block = Part & {
  heading: string;
  body: Rich[];
  text: string;
  list: string[];
  links: Link[];
  items: Item[];
  photo?: Photo;
  has: boolean;
};

export function links(nodes: Rich[]): Link[] {
  const out: Link[] = [];
  const walk = (ns: Rich[]) =>
    ns.forEach((n) => {
      if (typeof n === "string") return;
      if (n.tag === "a" && n.href) out.push({ label: words(n.kids), href: n.href });
      else walk(n.kids);
    });
  walk(nodes);
  return out;
}

/** Every picture, in order. */
export function photos(nodes: Rich[]): Photo[] {
  const out: Photo[] = [];
  const walk = (ns: Rich[]) =>
    ns.forEach((n) => {
      if (typeof n === "string") return;
      if (n.tag === "img" && n.src) out.push({ src: n.src, alt: n.alt || "" });
      else walk(n.kids);
    });
  walk(nodes);
  return out;
}

export const isTag = (n: Rich, tag: string) => typeof n !== "string" && n.tag === tag;
/** The first <strong> text. */
function bold(nodes: Rich[]): string {
  for (const n of nodes) {
    if (typeof n === "string") continue;
    if (n.tag === "strong") return words(n.kids);
    const inner = bold(n.kids);
    if (inner) return inner;
  }
  return "";
}
/** A paragraph that is only a link or only bold text is a button or a tag, not text. */
const plainParagraph = (n: Rich) =>
  isTag(n, "p") && typeof n !== "string" && !n.kids.every((k) => typeof k !== "string" && (k.tag === "a" || k.tag === "strong" || k.tag === "img"));

/** Title, first paragraph, bullets, buttons, bold tag and picture of some text. */
export function part(title: string, nodes: Rich[]): Part {
  const first = nodes.find(plainParagraph);
  return {
    title,
    text: first ? words([first]) : "",
    list: list(nodes).map((k) => words(k)).filter(Boolean),
    links: links(nodes),
    tag: bold(nodes.filter((n) => !isTag(n, "ul") && !isTag(n, "ol"))),
    photo: photo(nodes),
    photos: photos(nodes),
  };
}

/** Fills a page's own {placeholders}, e.g. vars("{courses} courses", { courses: 6 }). */
export const vars = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, k) => (k in values ? String(values[k]) : all));
