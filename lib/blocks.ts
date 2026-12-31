import "server-only";
import { cache } from "react";
import { cmsForm, cmsLive, connected } from "./cms";
import { fill } from "./content";
import { parse } from "./parse";
import { blockSectionIds, isTextSection } from "./sections";
import { readForm, type CmsForm } from "./forms";
import type { Rich } from "./rich";
import serviceData from "../scripts/data/services.json";

/**
 * Page-wise content from the CMS. A page is a list of blocks in the order the
 * editor set. Blocks can hold text, media, posts picked by hand, posts from
 * categories or tags, and reusable sections. Nothing here names a page, a
 * section or a category: whatever the CMS returns is drawn.
 */

export type Term = { id: number; name: string; slug: string };
export type Card = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  image: string;
  date: string;
  category: Term | null;
  tags: string[];
  href: string;
};
export type ListStyle = {
  columns: number;
  layout: "grid" | "list";
  image: boolean;
  excerpt: boolean;
  date: boolean;
  category: boolean;
};
export type Media = { url: string; alt: string };
export type Field =
  | { kind: "heading"; text: string }
  | { kind: "text"; text: string }
  | { kind: "rich"; nodes: Rich[] }
  | { kind: "images"; label: string; items: Media[] }
  | { kind: "pairs"; label: string; items: { key: string; value: string }[] }
  | { kind: "file"; label: string; url: string }
  | { kind: "posts"; label: string; posts: Card[]; style: ListStyle }
  | { kind: "terms"; label: string; base: "tag" | "category"; items: Term[] };
export type Block =
  | { kind: "rich"; id: string; nodes: Rich[] }
  | { kind: "title"; id: string; text: string }
  | { kind: "text"; id: string; text: string }
  | { kind: "image"; id: string; image: Media; caption: string }
  | { kind: "gallery"; id: string; items: Media[]; columns: number }
  | { kind: "video"; id: string; url: string; poster: string; ratio: string }
  | { kind: "button"; id: string; text: string; url: string; primary: boolean }
  | {
      kind: "posts";
      id: string;
      label: string;
      posts: Card[];
      style: ListStyle;
      more?: { name: string; href: string };
    }
  | { kind: "section"; id: string; name: string; fields: Field[] }
  | { kind: "form"; id: string; form: CmsForm }
  | { kind: "terms"; id: string; label: string; base: "tag" | "category"; items: Term[] }
  | { kind: "columns"; id: string; columns: { width: number; blocks: Block[] }[] };

type Raw = Record<string, unknown>;
const list = (v: unknown): Raw[] =>
  Array.isArray(v) ? v.filter((x): x is Raw => !!x && typeof x === "object") : [];
const text = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);
const ids = (...values: unknown[]) =>
  values.flatMap((v) => (Array.isArray(v) ? v : v == null ? [] : [v])).map(num).filter(Boolean);

/** Links to a CMS address stay inside the site. Anything else is refused. */
const safeUrl = (url: string) =>
  /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(url.trim()) ? url.trim() : "";

/** The areas of care loaded by scripts/seed-services.mjs: their posts are services. */
const serviceAreas = new Set<string>(serviceData.categories.map((c) => c.slug));
/**
 * Where a post lives. Courses and guides have their own designed pages; every
 * other post, team members included, gets the shared post page.
 */
export function postHref(slug: string, category?: Term | null) {
  // Service posts open their service page directly (an unknown new area still works through /posts/, which redirects).
  if (category && serviceAreas.has(category.slug)) return "/services/" + slug;
  switch (category?.slug) {
    case "courses":
      return "/courses/" + slug;
    case "guides":
      return "/guides/" + slug;
    default:
      return "/posts/" + slug;
  }
}
/** Categories whose posts already have a designed page of their own. */
export const designedCategories = new Set(["courses", "guides"]);

function term(v: unknown): Term | null {
  if (!v || typeof v !== "object") return null;
  const t = v as Raw;
  const slug = text(t.slug);
  return slug ? { id: num(t.id), name: text(t.name) || slug, slug } : null;
}
function card(v: Raw): Card | null {
  const slug = text(v.slug);
  if (!slug) return null;
  const category = term(v.category);
  return {
    id: num(v.id),
    title: text(v.title).trim() || slug,
    slug,
    // The CMS fills an empty excerpt from the post's first words; for services that is
    // the "Service details" list, which reads badly on a card, so it is left out.
    excerpt: /^\s*Service details\b/i.test(text(v.excerpt)) ? "" : text(v.excerpt),
    image: safeUrl(text(v.featuredImage)),
    date: text(v.date),
    category,
    tags: list(v.tagObjects).length
      ? list(v.tagObjects).map((t) => text(t.name))
      : (Array.isArray(v.tags) ? v.tags : []).map(String),
    href: postHref(slug, category),
  };
}
function style(v: Raw): ListStyle {
  const columns = Math.min(4, Math.max(1, num(v.columns) || 3));
  return {
    columns,
    layout: v.layout === "list" ? "list" : "grid",
    image: v.showImage !== false,
    excerpt: v.showExcerpt !== false,
    date: v.showDate === true,
    category: v.showCategory !== false,
  };
}
function media(v: unknown, alt = ""): Media | null {
  if (typeof v === "string") return safeUrl(v) ? { url: safeUrl(v), alt } : null;
  if (!v || typeof v !== "object") return null;
  const m = v as Raw;
  const url = safeUrl(text(m.url) || text(m.secureUrl) || text(m.src));
  return url ? { url, alt: text(m.alt) || text(m.caption) || alt } : null;
}

/** Looks up the posts, sections and terms a page refers to. */
type Lookup = {
  posts: Map<number, Card>;
  sections: Map<number, Raw>;
  forms: Map<number, CmsForm>;
  categories: Map<number, Term>;
  tags: Map<number, Term>;
};
function lookup(content: Raw): Lookup {
  const resolved = (content.resolved || {}) as Raw;
  const posts = new Map<number, Card>();
  for (const p of [...list(content.posts), ...list(resolved.posts)]) {
    const c = card(p);
    if (c) posts.set(c.id, c);
  }
  const terms = (...sources: unknown[]) =>
    new Map(
      sources
        .flatMap(list)
        .map(term)
        .filter((t): t is Term => !!t)
        .map((t) => [t.id, t] as const),
    );
  return {
    posts,
    sections: new Map(list(resolved.sections).map((s) => [num(s.id), s])),
    forms: new Map(
      list(resolved.forms)
        .map(readForm)
        .filter((f): f is CmsForm => !!f)
        .map((f) => [f.id, f]),
    ),
    categories: terms(content.categories, resolved.categories),
    tags: terms(content.tags, resolved.tags),
  };
}

/**
 * Builds blocks in order. A post shown once on a page is left out of every
 * later list, so a post assigned to two sections appears only the first time.
 */
class Builder {
  seen = new Set<number>();
  constructor(
    private refs: Lookup,
    /** Categories the page's own design already lists; their posts are skipped. */
    private shown = new Set<string>(),
  ) {}

  fresh(cards: (Card | null | undefined)[], limit = 0) {
    const out: Card[] = [];
    for (const c of cards) {
      if (!c || this.seen.has(c.id) || this.shown.has(c.category?.slug || "")) continue;
      this.seen.add(c.id);
      out.push(c);
      if (limit && out.length >= limit) break;
    }
    return out;
  }
  cardsFor(block: Raw) {
    const inline = list(block.posts).map(card);
    if (inline.length) return inline;
    return ids(block.postId, block.postIds).map((id) => this.refs.posts.get(id));
  }

  async rich(html: string) {
    return parse(await fill(html, true));
  }

  async field(w: Raw): Promise<Field | null> {
    const type = text(w.type).toUpperCase();
    const d = (w.data || {}) as Raw;
    const label = text(d.name);
    const content = text(d.content);
    switch (type) {
      case "HEADING":
        return content.trim() ? { kind: "heading", text: await fill(content) } : null;
      case "TEXT":
      case "MARKDOWN":
        return content.trim() ? { kind: "text", text: await fill(content) } : null;
      case "RICHTEXT": {
        const nodes = await this.rich(content);
        return nodes.length ? { kind: "rich", nodes } : null;
      }
      case "IMAGE":
      case "IMAGES": {
        const items = (Array.isArray(d.images) ? d.images : [])
          .map((m) => media(m, label))
          .filter((m): m is Media => !!m);
        return items.length ? { kind: "images", label, items } : null;
      }
      case "KEYVALUE": {
        const items = list(d.keyValues)
          .map((p) => ({ key: text(p.key).trim(), value: text(p.value).trim() }))
          .filter((p) => p.key || p.value);
        return items.length ? { kind: "pairs", label, items } : null;
      }
      case "FILE": {
        const url = safeUrl(text(d.fileUrl));
        return url ? { kind: "file", label: label || "Download", url } : null;
      }
      case "POSTS": {
        const posts = this.fresh(
          ids(d.postIds).map((id) => this.refs.posts.get(id)),
          num(d.postLimit),
        );
        return posts.length
          ? { kind: "posts", label, posts, style: style({ ...d, columns: 3 }) }
          : null;
      }
      case "TAGS":
      case "CATEGORIES": {
        const tag = type === "TAGS";
        const source = tag ? this.refs.tags : this.refs.categories;
        const items = ids(tag ? d.tagIds : d.categoryIds)
          .map((id) => source.get(id))
          .filter((t): t is Term => !!t);
        return items.length
          ? { kind: "terms", label, base: tag ? "tag" : "category", items }
          : null;
      }
    }
    return null;
  }

  async block(b: Raw, i: number): Promise<Block[]> {
    const id = text(b.id) || "block-" + i;
    const data = { ...((b.data as Raw) || {}), ...b };
    switch (text(b.type)) {
      case "rich_editor":
      case "html": {
        const nodes = await this.rich(text(data.html) || text(data.content));
        return nodes.length ? [{ kind: "rich", id, nodes }] : [];
      }
      case "title":
        return text(data.text).trim() ? [{ kind: "title", id, text: await fill(text(data.text)) }] : [];
      case "text":
        return text(data.text).trim() ? [{ kind: "text", id, text: await fill(text(data.text)) }] : [];
      case "image": {
        const image = media(data, text(data.alt));
        return image ? [{ kind: "image", id, image, caption: text(data.caption) }] : [];
      }
      case "gallery": {
        const items = list(data.items).map((m) => media(m)).filter((m): m is Media => !!m);
        return items.length
          ? [{ kind: "gallery", id, items, columns: Math.min(4, Math.max(1, num(data.columns) || 3)) }]
          : [];
      }
      case "video": {
        const url = safeUrl(text(data.url));
        return url
          ? [{ kind: "video", id, url, poster: safeUrl(text(data.poster)), ratio: text(data.ratio) || "16:9" }]
          : [];
      }
      case "button": {
        const url = safeUrl(text(data.url));
        return url && text(data.text).trim()
          ? [{ kind: "button", id, text: text(data.text), url, primary: data.style !== "secondary" }]
          : [];
      }
      case "post":
      case "category":
      case "tag":
      case "slider": {
        const posts = this.fresh(this.cardsFor(data), num(data.limit));
        if (!posts.length) return [];
        // A list from exactly one category or tag links to all of its posts.
        const only = ids(data.categoryIds).length === 1 && text(b.type) === "category"
          ? this.refs.categories.get(ids(data.categoryIds)[0])
          : ids(data.tagIds).length === 1 && text(b.type) === "tag"
            ? this.refs.tags.get(ids(data.tagIds)[0])
            : undefined;
        return [
          {
            kind: "posts",
            id,
            label: text(data.label),
            posts,
            style: style(data),
            ...(only && {
              more: {
                name: only.name,
                href: (text(b.type) === "tag" ? "/tag/" : "/category/") + only.slug,
              },
            }),
          },
        ];
      }
      case "form": {
        const form = this.refs.forms.get(num(data.formId));
        return form ? [{ kind: "form", id, form }] : [];
      }
      case "section": {
        const out: Block[] = [];
        for (const sid of ids(data.sectionId, data.sectionIds)) {
          const section = this.refs.sections.get(sid);
          if (!section || section.isActive === false) continue;
          const widgets = list((section.content as Raw | undefined)?.widgets);
          const fields = (await Promise.all(widgets.map((w) => this.field(w)))).filter(
            (f): f is Field => !!f,
          );
          if (fields.length)
            out.push({ kind: "section", id: id + "-" + sid, name: text(section.name), fields });
        }
        return out;
      }
    }
    return [];
  }

  async blocks(raw: Raw[]): Promise<Block[]> {
    // The editor's order wins; blocks without one keep their place in the list.
    const ordered = raw
      .map((b, i) => ({ b, i, o: b.order == null ? i : num(b.order) }))
      .sort((x, y) => x.o - y.o || x.i - y.i);
    const out: Block[] = [];
    // Sequential on purpose: earlier blocks claim their posts first.
    for (const { b, i } of ordered) out.push(...(await this.block(b, i)));
    return out;
  }

  async rows(rows: Raw[]): Promise<Block[]> {
    const out: Block[] = [];
    for (const [r, row] of rows.entries()) {
      const columns = [];
      for (const col of list(row.columns))
        columns.push({ width: num(col.width), blocks: await this.blocks(list(col.blocks)) });
      const filled = columns.filter((c) => c.blocks.length);
      if (filled.length === 1) out.push(...filled[0].blocks);
      else if (filled.length) out.push({ kind: "columns", id: text(row.id) || "row-" + r, columns: filled });
    }
    return out;
  }
}

/** CMS pages that only feed shared details to the site and are never shown. */
export const dataPages = new Set(["home", "site-details", "first-phrases", "care-moments"]);

export type CmsPage = {
  id: number;
  slug: string;
  title: string;
  seoTitle: string;
  seoDesc: string;
  image: string;
  categories: Term[];
  tags: Term[];
  updated: string;
  blocks: Block[];
};

async function readPage(
  slug: string,
  skipRich: boolean,
  shown: string[] = [],
  skipTypes: string[] = [],
): Promise<CmsPage | undefined> {
  if (!connected) return undefined;
  const content = await cmsLive("page", slug);
  const page = content?.page as Raw | undefined;
  if (!content || !page) return undefined;
  const refs = lookup(content);
  const build = new Builder(refs, new Set(shown));
  const rows = list(page.rows);
  let raw = list(page.blocks);
  // Below a designed page, its text and text-only sections are already shown.
  if (skipRich)
    raw = raw
      .filter((b) => b.type !== "rich_editor" && !skipTypes.includes(text(b.type)))
      .map((b) =>
        b.type === "section"
          ? {
              ...b,
              sectionId: undefined,
              sectionIds: blockSectionIds(b).filter(
                (sid) => !isTextSection(refs.sections.get(sid)),
              ),
            }
          : b,
      );
  let blocks = rows.length && !skipRich ? await build.rows(rows) : await build.blocks(raw);

  // The first heading of the text is the page title, so it is not shown twice.
  let title = text(page.title);
  const first = blocks[0];
  if (!skipRich && first?.kind === "rich") {
    const head = first.nodes[0];
    if (head && typeof head !== "string" && head.tag === "h1") {
      title = head.kids.map((k) => (typeof k === "string" ? k : "")).join("").trim() || title;
      const rest = first.nodes.slice(1);
      blocks = rest.length ? [{ ...first, nodes: rest }, ...blocks.slice(1)] : blocks.slice(1);
    }
  }
  const categories = list(page.categories).map(term).filter((t): t is Term => !!t);
  // A page with categories but no blocks shows the posts filed under them.
  if (!skipRich && !blocks.some((b) => b.kind !== "rich") && categories.length) {
    for (const c of categories) {
      const archive = await cmsLive("category", c.slug);
      const posts = build.fresh(list(archive?.posts).map(card));
      if (posts.length)
        blocks.push({
          kind: "posts",
          id: "category-" + c.slug,
          label: c.name,
          posts,
          style: style({ columns: 3 }),
          more: { name: c.name, href: "/category/" + c.slug },
        });
    }
  }
  const seo = (content.seo || {}) as Raw;
  return {
    id: num(page.id),
    slug,
    title: await fill(title),
    seoTitle: await fill(text(page.seoTitle) || text(seo.title) || title),
    seoDesc: await fill(text(page.seoDesc) || text(seo.description)),
    image: safeUrl(text(page.featuredImage) || text(page.bannerImage)),
    categories,
    tags: list(page.tags).map(term).filter((t): t is Term => !!t),
    updated: text(page.updatedAt),
    blocks,
  };
}
/** A CMS page drawn entirely from its blocks. */
export const getCmsPage = cache((slug: string) => readPage(slug, false));
/** Blocks other than text on a designed page, drawn below its design. */
export const getExtras = cache(
  async (slug: string, shown: string[] = [], skipTypes: string[] = []) =>
    (await readPage(slug, true, shown, skipTypes))?.blocks || [],
);

/** The first form placed on a page in the CMS, for pages that draw it themselves. */
export const getPageForm = cache(async (slug: string): Promise<CmsForm | undefined> => {
  if (!connected) return undefined;
  const content = await cmsLive("page", slug);
  const page = content?.page as Raw | undefined;
  if (!content || !page) return undefined;
  const forms = lookup(content).forms;
  for (const b of list(page.blocks))
    if (b.type === "form" && forms.has(num(b.formId))) return forms.get(num(b.formId));
  return undefined;
});

export type Archive = {
  kind: "category" | "tag";
  term: Term;
  posts: Card[];
  total: number;
  page: number;
  pages: number;
};
/** Posts on each page of a category or tag listing: three rows of four. */
export const archivePageSize = 12;
export const getArchive = cache(
  async (
    kind: "category" | "tag",
    slug: string,
    page = 1,
  ): Promise<Archive | undefined> => {
    if (!connected) return undefined;
    const content = await cmsLive(kind, slug, archivePageSize, page);
    if (!content) return undefined;
    const found = list(kind === "tag" ? content.tags : content.categories)
      .map(term)
      .find((t) => t?.slug === slug);
    if (!found) return undefined;
    const posts = list(content.posts).map(card).filter((c): c is Card => !!c);
    const paging = content.postsPagination as Raw | undefined;
    const total = num(paging?.total) || posts.length;
    const pages = Math.max(1, num(paging?.totalPages) || Math.ceil(total / archivePageSize));
    return { kind, term: found, posts, total, page, pages };
  },
);

export type CmsPost = Card & {
  nodes: Rich[];
  tagTerms: Term[];
  seoTitle: string;
  seoDesc: string;
  /** When the post was last changed in the CMS (ISO date), for search engines. */
  updatedAt: string;
  related: Card[];
};
export const getCmsPost = cache(async (slug: string): Promise<CmsPost | undefined> => {
  if (!connected) return undefined;
  const content = await cmsLive("post", slug, 12);
  const raw = content?.post as Raw | undefined;
  if (!content || !raw) return undefined;
  const base = card(raw);
  if (!base) return undefined;
  const related = list(content.posts)
    .map(card)
    .filter((c): c is Card => !!c && c.id !== base.id && c.category?.id === base.category?.id)
    .slice(0, 3);
  return {
    ...base,
    title: await fill(base.title),
    nodes: parse(await fill(text(raw.content), true)),
    tagTerms: list(raw.tagObjects).map(term).filter((t): t is Term => !!t),
    seoTitle: await fill(text(raw.seoTitle) || base.title),
    seoDesc: await fill(text(raw.seoDesc) || base.excerpt),
    updatedAt: text(raw.updatedAt),
    related,
  };
});

/** Every page, category, tag and post the CMS has published, for links and the sitemap. */
export const getInventory = cache(async () => {
  const empty = { pages: [] as Term[], categories: [] as Term[], tags: [] as Term[], posts: [] as Card[] };
  if (!connected) return empty;
  // Any page's view carries the site's lists; the home page always exists.
  const source = await cmsLive("page", "home", 100);
  if (!source) return empty;
  const terms = (v: unknown) => list(v).map(term).filter((t): t is Term => !!t);
  return {
    pages: terms(source.pages),
    categories: terms(source.categories),
    tags: terms(source.tags),
    posts: list(source.posts).map(card).filter((c): c is Card => !!c),
  };
});

/** A Form Builder form by its slug, such as the course application. */
export const getForm = cache(async (slug: string): Promise<CmsForm | undefined> => {
  if (!connected) return undefined;
  return readForm(await cmsForm(slug)) || undefined;
});
