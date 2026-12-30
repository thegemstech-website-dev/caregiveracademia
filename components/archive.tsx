import Link from "next/link";
import { notFound } from "next/navigation";
import { Cards, Empty } from "./blocks";
import { ChevronLeft, ChevronRight, FolderOpen, Hash, Newspaper } from "lucide-react";
import { Label, SweepTitle } from "./ui";
import { ShareBar } from "./share";
import { getArchive, getInventory } from "@/lib/blocks";
import { meta, origin } from "@/lib/meta";
import { getSite } from "@/lib/content";
import { JsonLd, breadcrumbs } from "./json-ld";

/** Category and tag pages: every published post filed under one term. */
type Kind = "category" | "tag";
const words = { category: "Category", tag: "Tag" };

export async function archiveParams(kind: Kind) {
  const inventory = await getInventory();
  return (kind === "tag" ? inventory.tags : inventory.categories).map(({ slug }) => ({ slug }));
}
/** The page number from ?page=, or 1. */
export function pageOf(value?: string | string[]) {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) && n > 1 ? n : 1;
}
async function load(kind: Kind, slug: string, page = 1) {
  const archive = await getArchive(kind, slug, page);
  if (!archive || (page > 1 && (page > archive.pages || !archive.posts.length))) notFound();
  return archive;
}
const pageHref = (kind: Kind, slug: string, page: number) =>
  "/" + kind + "/" + slug + "/" + (page > 1 ? "?page=" + page : "");
/** "Courses: A, B, C and 3 more, from <name> in Butwal, Nepal." Built from what is filed here. */
async function describe(kind: Kind, slug: string, page: number) {
  const [{ term, posts, total }, { branch }] = await Promise.all([load(kind, slug, page), getSite()]);
  const names = posts.slice(0, 3).map((p) => p.title);
  const rest = total - names.length;
  const list = names.join(", ") + (rest > 0 ? ` and ${rest} more` : "");
  return {
    term,
    text: names.length
      ? `${term.name}: ${list}, from ${branch.name} in Butwal, Nepal.`
      : `${term.name} at ${branch.name} in Butwal, Nepal.`,
  };
}
export async function archiveMeta(kind: Kind, slug: string, page = 1) {
  const [{ term, text }, { total }] = await Promise.all([describe(kind, slug, page), load(kind, slug, page)]);
  // An empty listing is a thin page: keep it out of search results until something is filed there.
  return meta(pageHref(kind, term.slug, page), term.name + (page > 1 ? " – page " + page : ""), text, undefined, {
    noindex: total === 0,
  });
}
export async function Archive({ kind, slug, page = 1 }: { kind: Kind; slug: string; page?: number }) {
  const { term, posts, total, pages } = await load(kind, slug, page);
  const Icon = kind === "tag" ? Hash : FolderOpen;
  const href = pageHref(kind, term.slug, page);
  const structured = [
    {
      "@type": "CollectionPage",
      name: term.name,
      url: origin + href.replace(/\/?$/, "/"),
      isPartOf: { "@id": origin + "/#website" },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: posts.map((p, i) => ({
          "@type": "ListItem",
          position: (page - 1) * posts.length + i + 1,
          url: origin + p.href.replace(/\/?$/, "/"),
          name: p.title,
        })),
      },
    },
    breadcrumbs([{ name: term.name, path: "/" + kind + "/" + term.slug }]),
  ];
  return (
    <>
      <JsonLd data={structured} />
      <section className="cms-hero is-archive">
        <div className="wrap cms-hero-grid">
          <div>
            <Label>{words[kind]}</Label>
            <h1>
              <SweepTitle>{term.name}</SweepTitle>
            </h1>
            <ul className="about-facts">
              <li>
                <Newspaper size={16} aria-hidden />
                {total} {total === 1 ? "article" : "articles"}
              </li>
              <li>
                <Icon size={16} aria-hidden />
                {kind === "tag" ? "#" + term.slug : "Category"}
              </li>
            </ul>
            <ShareBar title={term.name} />
          </div>
          <div className="cms-hero-badge" aria-hidden>
            <span>
              <Icon size={46} strokeWidth={1.6} />
            </span>
          </div>
        </div>
      </section>
      <div className="wrap section cms-page cms-archive">
        {posts.length ? (
          <Cards
            posts={posts}
            style={{ columns: 4, layout: "grid", image: true, excerpt: true, date: false, category: true }}
          />
        ) : (
          <Empty>Nothing has been published under {term.name} yet.</Empty>
        )}
        {pages > 1 && <Pager kind={kind} slug={term.slug} page={page} pages={pages} />}
      </div>
    </>
  );
}

/** Page numbers with Previous and Next; long runs collapse into an ellipsis. */
function Pager({ kind, slug, page, pages }: { kind: Kind; slug: string; page: number; pages: number }) {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  return (
    <nav className="cms-pager" aria-label="Pages">
      {page > 1 ? (
        <Link className="cms-pager-step" href={pageHref(kind, slug, page - 1)} rel="prev">
          <ChevronLeft size={18} aria-hidden /> Previous
        </Link>
      ) : (
        <span className="cms-pager-step is-off" aria-hidden>
          <ChevronLeft size={18} /> Previous
        </span>
      )}
      <ol>
        {shown.map((n, i) => (
          <li key={n}>
            {i > 0 && n - shown[i - 1] > 1 && <span className="cms-pager-gap">…</span>}
            {n === page ? (
              <span className="cms-pager-num is-on" aria-current="page">
                {n}
              </span>
            ) : (
              <Link className="cms-pager-num" href={pageHref(kind, slug, n)} aria-label={"Page " + n}>
                {n}
              </Link>
            )}
          </li>
        ))}
      </ol>
      {page < pages ? (
        <Link className="cms-pager-step" href={pageHref(kind, slug, page + 1)} rel="next">
          Next <ChevronRight size={18} aria-hidden />
        </Link>
      ) : (
        <span className="cms-pager-step is-off" aria-hidden>
          Next <ChevronRight size={18} />
        </span>
      )}
    </nav>
  );
}
