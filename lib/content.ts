import "server-only";
import { cache } from "react";
import * as original from "@/content";
import {
  cmsFooter,
  cmsLive,
  cmsList,
  cmsMenus,
  cmsPost,
  cmsSettings,
  connected,
  type CmsFooter,
  type CmsFooterSection,
  type CmsMenuItem,
} from "./cms";
import { brief, readCourse, type CourseSource } from "./courses";
import { showDrafts } from "./flags";
import { getServices } from "./services";
import { parse } from "./parse";
import {
  blockSectionIds,
  isTextSection,
  ordered,
  sectionHtml,
  sectionMap,
} from "./sections";
import { items, photo, sections, slugify, words, type Rich } from "./rich";
import {
  withHelpers,
  type FooterBlock,
  type FooterLink,
  type NavItem,
  type SiteData,
} from "./site";

type Source = {
  title: string;
  html: string;
  seoTitle?: string;
  seoDesc?: string;
};
type PostSource = Source & { slug: string; excerpt: string; image: string };

const readPage = cache(async (slug: string): Promise<Source | undefined> => {
  if (!connected) return original.pages.find((p) => p.slug === slug);
  const content = await cmsLive("page", slug);
  const page = content?.page as
    | (Record<string, unknown> & { title: string; content?: string })
    | undefined;
  if (!content || !page) return undefined;
  // The wording is the page's text blocks and text-only sections, in the
  // editor's order. Other blocks are drawn on their own below the page.
  const found = sectionMap(content);
  const blocks = Array.isArray(page.blocks) ? page.blocks : [];
  const parts = ordered(blocks).flatMap((b) => {
    if (b.type === "rich_editor") return [typeof b.html === "string" ? b.html : ""];
    if (b.type !== "section") return [];
    return blockSectionIds(b)
      .map((id) => found.get(id))
      .filter(isTextSection)
      // "(page text)" sections fill a designed page's fixed spots (lib/copy.ts).
      .filter((s) => !/\(page text\)\s*$/i.test(String(s?.name ?? "")))
      .map((s) => sectionHtml(s!));
  });
  const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
  return {
    title: page.title,
    html: parts.some((p) => p.trim()) ? parts.join("\n") : page.content || "",
    seoTitle: str(page.seoTitle),
    seoDesc: str(page.seoDesc),
  };
});
const readPosts = cache(
  async (category: "courses" | "team" | "guides"): Promise<PostSource[]> => {
    if (!connected)
      return original[category].filter((p) => !p.draft || showDrafts);
    const list = await cmsList(category);
    const posts = await Promise.all(
      list.map(async ({ slug, excerpt, featuredImage }) => {
        const post = await cmsPost(slug);
        return (
          post && {
            slug,
            title: post.title,
            html: post.content,
            excerpt: post.excerpt || excerpt || "",
            image: post.featuredImage || featuredImage || "",
            seoTitle: post.seoTitle || undefined,
            seoDesc: post.seoDesc || undefined,
          }
        );
      }),
    );
    return posts.filter((p) => !!p);
  },
);

/** Phone numbers and addresses come from Theme & Layout. The rest is a page. */
const readDetails = cache(async () => {
  const [page, settings] = await Promise.all([
    readPage("site-details"),
    connected ? cmsSettings() : original.settings,
  ]);
  if (!page)
    throw new Error(
      'Publish the "Site details" page in the CMS (site-details).',
    );
  const entries = items(parse(page.html));
  const found = Object.fromEntries(entries.map((i) => [slugify(i.title), words(i.body)]));
  // An optional picture under "Operator logo", uploaded in the CMS.
  const logo = photo(entries.find((i) => slugify(i.title) === "operator-logo")?.body || []);
  const need = (label: string, value?: string | null) => {
    if (!value?.trim()) throw new Error('The CMS has no "' + label + '" yet.');
    return value.trim();
  };
  const own = (label: string) => need(label, found[slugify(label)]);
  return {
    year: own("Course fee year"),
    branch: {
      name: settings.siteName || original.settings.siteName,
      logo:
        ("logoUrl" in settings && settings.logoUrl && /^https:\/\//.test(settings.logoUrl)
          ? settings.logoUrl
          : "") || "/images/logo.webp",
      admissions: need("Phone number", settings.phoneNumber),
      email: need("Email", settings.email),
      address: need("Address", settings.address),
      support: own("Student support phone"),
      hours: own("Opening hours"),
      closed: own("Closed"),
      operator: own("Operated by"),
      operatorLogo: logo && /^https:\/\//.test(logo.src) ? logo.src : "",
      map: own("Map link"),
      portal: own("Admission portal link"),
      verify: own("Certificate check link"),
    },
  };
});
/** Replaces {phone}, {year} and the other shared details in page text. */
export async function fill(text: string, html = false) {
  const { year, branch } = await readDetails();
  const values: Record<string, string> = {
    ...branch,
    year,
    phone: branch.admissions,
  };
  return text.replace(/\{(\w+)\}|%7B(\w+)%7D/gi, (all, a, b) => {
    const value = values[(a || b).toLowerCase()];
    if (value === undefined) return all;
    return html
      ? value
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/"/g, "&quot;")
      : value;
  });
}

const readCourses = cache(async () => {
  const posts = await readPosts("courses");
  if (!posts.length) throw new Error("The CMS has no published courses.");
  return Promise.all(
    posts.map(async ({ html, ...post }) => {
      const source: CourseSource = {
        ...post,
        body: parse(await fill(html, true)),
      };
      return readCourse(source);
    }),
  );
});
type Link = { name: string; path: string };
/** "/" links work with or without the site's own address in front. */
const local = (url: string) =>
  url
    .trim()
    .replace(/^https?:\/\/butwal\.caregiveracademia\.com(?=\/|$)/i, "") || "/";
const link = (item: { label: string; url: string }): Link => ({
  name: item.label,
  path: local(item.url),
});
function tree(rows: CmsMenuItem[]) {
  const under = (id: number | null) =>
    rows.filter((r) => r.parentId === id).sort((a, b) => a.order - b.order);
  return under(null).map((r) => ({ ...r, children: under(r.id) }));
}
async function readMenus(): Promise<{
  header: (CmsMenuItem & { children: CmsMenuItem[] })[] | typeof original.menus[number]["items"];
  legal: { label: string; url: string }[];
  footer: CmsFooter | null;
}> {
  if (!connected) {
    const menu = (place: string) =>
      original.menus.find((m) => m.location === place)!.items;
    return { header: menu("HEADER"), legal: menu("LEGAL"), footer: null };
  }
  const [menus, footer] = await Promise.all([cmsMenus(), cmsFooter()]);
  return {
    header: tree(menus.header || []),
    legal: tree(menus.legal || []),
    footer,
  };
}

/**
 * The footer as laid out in CMS → Footer Management. Row 0 holds the buttons
 * of the band at the top, row 1 the columns, row 2 and below the bottom bar.
 * Text may use the Site details placeholders, such as {address} or {admissions}.
 */
async function readFooter(
  raw: CmsFooter | null,
  details: Awaited<ReturnType<typeof readDetails>>,
  courses: Awaited<ReturnType<typeof readCourses>>,
  live: (l: Link) => boolean,
): Promise<SiteData["footer"]> {
  const values: Record<string, string> = {
    ...details.branch,
    year: details.year,
    phone: details.branch.admissions,
  };
  const fill = (t: unknown) =>
    typeof t === "string"
      ? t.replace(/\{(\w+)\}/g, (all, k: string) => values[k.toLowerCase()] ?? all).trim()
      : "";
  const sections: CmsFooterSection[] = raw?.content?.sections?.length
    ? raw.content.sections
    : fallbackFooter(original.footer.links);
  const toLink = (label: unknown, href: unknown): FooterLink | null => {
    const text = fill(label);
    let path = fill(href);
    if (!text) return null;
    if (/^tel:/i.test(path)) path = "tel:" + path.slice(4).replace(/[^\d+]/g, "");
    path = path && path !== "#" ? local(path) : "";
    const parts = text.match(/^([^:]{2,30}):\s+(.+)$/);
    return parts ? { caption: parts[1], name: parts[2], path } : { name: text, path };
  };
  const links = (items: CmsFooterSection["items"]) =>
    (items || [])
      .map((i) => toLink(i.label ?? i.platform, i.href ?? i.url ?? i.link))
      .filter((l): l is FooterLink => !!l && (!l.path || live(l)));
  let categories: Map<number, string> | undefined;
  const categorySlug = async (id: number) => {
    if (!categories) {
      const home = connected ? await cmsLive("page", "home").catch(() => undefined) : undefined;
      const list = Array.isArray(home?.categories) ? (home.categories as { id: number; slug: string }[]) : [];
      categories = new Map(list.map((c) => [c.id, c.slug]));
      if (!connected) categories.set(290, "courses");
    }
    return categories.get(id);
  };
  const block = async (sec: CmsFooterSection): Promise<FooterBlock | null> => {
    switch (sec.type) {
      case "logo":
        return sec.imageUrl ? { kind: "logo", src: sec.imageUrl, alt: fill(sec.alt) || details.branch.name } : null;
      case "title":
        return fill(sec.text) ? { kind: "title", text: fill(sec.text) } : null;
      case "text":
        return fill(sec.text) ? { kind: "text", text: fill(sec.text) } : null;
      case "rich_editor":
        return fill(sec.html) ? { kind: "rich", nodes: parse(fill(sec.html)) } : null;
      case "social":
        return { kind: "social", links: links(sec.items) };
      case "links":
      case "navigation":
        return { kind: "links", heading: fill(sec.heading || sec.title || sec.label), links: links(sec.items) };
      case "post":
        return sec.slug ? { kind: "links", heading: "", links: [{ name: fill(sec.label) || sec.slug, path: "/posts/" + sec.slug }] } : null;
      case "category": {
        const found: FooterLink[] = [];
        for (const id of sec.categoryIds || []) {
          const slug = await categorySlug(id);
          if (slug === "courses")
            found.push(...courses.map((c) => ({ name: c.short, path: "/courses/" + c.slug })));
          else if (slug)
            found.push(
              ...(await cmsList(slug).catch(() => [])).map((p) => ({
                name: p.title,
                path: (slug === "guides" ? "/guides/" : slug === "team" ? "/about#" : "/posts/") + p.slug,
              })),
            );
        }
        return { kind: "links", heading: fill(sec.label), links: found.slice(0, sec.limit || found.length) };
      }
      default:
        return null;
    }
  };
  const row = (s: CmsFooterSection) => (typeof s.row === "number" ? s.row : 1);
  const resolved = await Promise.all(sections.map(async (s) => ({ s, b: await block(s) })));
  const kept = resolved.filter((x): x is { s: CmsFooterSection; b: FooterBlock } => !!x.b && (x.b.kind !== "links" && x.b.kind !== "social" ? true : x.b.links.length > 0));
  const columns = [...new Set(kept.filter((x) => row(x.s) === 1).map((x) => x.s.column || 1))]
    .sort((a, b) => a - b)
    .map((col) => kept.filter((x) => row(x.s) === 1 && (x.s.column || 1) === col).map((x) => x.b));
  const actions = kept
    .filter((x) => row(x.s) === 0)
    .flatMap((x) => (x.b.kind === "links" ? x.b.links : []));
  const title = fill(raw ? raw.content?.title : "Begin a caring career close to home");
  return {
    invite: title
      ? {
          eyebrow: fill(raw ? raw.description : "Butwal campus"),
          title,
          text: fill(raw ? raw.content?.subtitle : "Visit the campus or talk to a counsellor for free. We will help you pick the course that fits you."),
          actions,
        }
      : undefined,
    columns,
    bottom: kept.filter((x) => row(x.s) >= 2).map((x) => x.b),
    credit: fill(raw?.content?.footerBottom?.copyright || raw?.copyrightText || ""),
  };
}
/** The same layout as the CMS footer, for when the CMS has none. */
function fallbackFooter(resources: { label: string; url: string }[]): CmsFooterSection[] {
  return [
    { row: 0, column: 1, type: "links", items: [
      { label: "Free counselling", href: "/contact#counselling" },
      { label: "{admissions}", href: "tel:{admissions}" },
    ] },
    { row: 1, column: 1, type: "logo", imageUrl: "/images/logo.webp", alt: "" },
    { row: 1, column: 1, type: "links", items: [
      { label: "Campus: {address}", href: "{map}" },
      { label: "Opening hours: {hours} · {closed}", href: "" },
    ] },
    { row: 1, column: 1, type: "links", items: [{ label: "Get directions", href: "{map}" }] },
    { row: 1, column: 2, type: "category", label: "Training programmes", categoryIds: [290] },
    { row: 1, column: 3, type: "links", heading: "Student resources", items: resources.map((r) => ({ label: r.label, href: r.url })) },
    { row: 1, column: 4, type: "links", heading: "Get in touch", items: [
      { label: "Admissions: {admissions}", href: "tel:{admissions}" },
      { label: "Student support: {support}", href: "tel:{support}" },
      { label: "Email: {email}", href: "mailto:{email}" },
    ] },
    { row: 2, column: 1, type: "links", heading: "IT partner", items: [{ label: "TheGemsTech", href: "https://thegemstech.com" }] },
  ];
}

const readSite = cache(async (): Promise<SiteData> => {
  const [details, courses, team, guides, menus, areas] = await Promise.all([
    readDetails(),
    readCourses(),
    readPosts("team"),
    readPosts("guides"),
    readMenus(),
    getServices().catch(() => []),
  ]);
  // The guides page has nothing to show until a guide is published.
  const live = (l: Link) =>
    guides.length > 0 || l.path.replace(/\/$/, "") !== "/guides";
  const nav = menus.header.map((item): NavItem => {
    const own = link(item);
    const links = (item.children || []).map(link).filter(live);
    if (own.path.replace(/\/$/, "") === "/courses")
      links.push(
        ...courses.map((c) => ({ name: c.title, path: "/courses/" + c.slug })),
      );
    if (own.path.replace(/\/$/, "") === "/services")
      links.push(...areas.map((a) => ({ name: a.name, path: "/services/#" + a.slug })));
    const path = live(own) ? own.path : links[0]?.path || "/";
    return { name: own.name, path, ...(links.length && { links }) };
  });
  // Services sit beside Courses in the menu once the CMS has any. An admin
  // can place "Services" in the header menu to choose its position instead.
  const listed = nav.some((n) => n.path.replace(/\/$/, "") === "/services");
  if (areas.length && !listed) {
    const at = nav.findIndex((n) => n.path.replace(/\/$/, "") === "/courses");
    nav.splice(at < 0 ? 1 : at, 0, {
      name: "Services",
      path: "/services/",
      links: [
        { name: "All care services", path: "/services/" },
        ...areas.map((a) => ({ name: a.name, path: "/services/#" + a.slug })),
      ],
    });
  }
  return {
    ...details,
    courses: courses.map(brief),
    team: team.map((p) => ({
      slug: p.slug,
      name: p.title,
      role: p.excerpt,
      image: p.image,
      bio: parse(p.html),
    })),
    nav,
    legal: menus.legal.map(link),
    footer: await readFooter(menus.footer, details, courses, live),
  };
});
/** For the browser: the shared team card only shows the lead trainer. */
export const getSiteData = cache(async (): Promise<SiteData> => {
  const site = await readSite();
  return { ...site, team: site.team.slice(0, 1) };
});
export const getCourse = cache(async (slug: string) =>
  (await readCourses()).find((c) => c.slug === slug),
);
export const getSite = cache(async () => withHelpers(await readSite()));
/**
 * The team in the order an admin set in the CMS. The About page's Team block
 * returns its posts in that order when the block's sort is "manual".
 */
export const getTeamInCmsOrder = cache(async () => {
  const { team } = await readSite();
  if (!connected) return team;
  const content = await cmsLive("page", "about");
  const blocks = ((content?.page as { blocks?: unknown[] } | undefined)?.blocks || []) as {
    type?: string;
    posts?: { slug?: string }[];
  }[];
  const slugs = new Set(team.map((t) => t.slug));
  const block = blocks.find(
    (b) => b.type === "category" && b.posts?.some((p) => p.slug && slugs.has(p.slug)),
  );
  const order = (block?.posts || []).map((p) => p.slug);
  const rank = (slug: string) => {
    const i = order.indexOf(slug);
    return i < 0 ? order.length : i;
  };
  return [...team].sort((a, b) => rank(a.slug) - rank(b.slug));
});

/** A page, split at its headings. Undefined when it is not published. */
export const getPage = cache(async (slug: string) => {
  const page = await readPage(slug);
  if (!page) return undefined;
  const body = parse(await fill(page.html, true));
  const head = body.find((n) => typeof n !== "string" && n.tag === "h1");
  const doc = sections(body.filter((n) => n !== head));
  return {
    title: (head && words([head])) || page.title,
    name: page.title,
    lead: doc.lead as Rich[],
    sections: doc.sections,
    seoTitle: await fill(page.seoTitle || page.title),
    seoDesc: await fill(page.seoDesc || words(doc.lead).slice(0, 160)),
  };
});
export type PageContent = NonNullable<Awaited<ReturnType<typeof getPage>>>;

export const getGuides = cache(async () =>
  Promise.all(
    (await readPosts("guides")).map(async (g) => {
      const doc = sections(parse(await fill(g.html, true)));
      return { ...g, ...doc };
    }),
  ),
);
