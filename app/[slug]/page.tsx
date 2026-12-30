import { readdirSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { Blocks, Empty, TermLinks } from "@/components/blocks";
import { Label, SweepTitle } from "@/components/ui";
import { Photo } from "@/components/photo";
import { ShareBar } from "@/components/share";
import { dataPages, getCmsPage, getInventory } from "@/lib/blocks";
import { absolute, meta, origin } from "@/lib/meta";
import { JsonLd, breadcrumbs } from "@/components/json-ld";

/**
 * Any page published in the CMS that has no designed page of its own. Folders
 * beside this one (fees, about…) always win, so their designs stay in place.
 */
type Props = { params: Promise<{ slug: string }> };

/** Addresses that already have a designed page: every folder next to this one. */
const designed = () =>
  new Set(
    readdirSync(join(process.cwd(), "app"), { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith("["))
      .map((d) => d.name),
  );
export async function generateStaticParams() {
  const { pages } = await getInventory();
  const taken = designed();
  return pages
    .filter((p) => !dataPages.has(p.slug) && !taken.has(p.slug))
    .map(({ slug }) => ({ slug }));
}
async function load(slug: string) {
  if (dataPages.has(slug)) notFound();
  const page = await getCmsPage(slug);
  if (!page) notFound();
  return page;
}
export async function generateMetadata({ params }: Props) {
  const page = await load((await params).slug);
  return meta("/" + page.slug, page.seoTitle || page.title, page.seoDesc || page.title, page.image || undefined, {
    modified: page.updated || undefined,
  });
}
export default async function Page({ params }: Props) {
  const page = await load((await params).slug);
  const url = origin + "/" + page.slug + "/";
  const structured = [
    {
      "@type": "WebPage",
      "@id": url + "#page",
      url,
      name: page.seoTitle || page.title,
      ...(page.seoDesc && { description: page.seoDesc }),
      ...(page.image && { primaryImageOfPage: absolute(page.image) }),
      ...(page.updated && { dateModified: page.updated }),
      isPartOf: { "@id": origin + "/#website" },
      about: { "@id": origin + "/#institute" },
      inLanguage: "en",
    },
    breadcrumbs([{ name: page.title, path: "/" + page.slug }]),
  ];
  return (
    <>
      <JsonLd data={structured} />
      <section className="cms-hero">
        <div className="wrap cms-hero-grid">
          <div>
            <Label>{page.categories[0]?.name || "Butwal, Nepal"}</Label>
            <h1>
              <SweepTitle>{page.title}</SweepTitle>
            </h1>
            {page.seoDesc && <p className="cms-hero-lede">{page.seoDesc}</p>}
            <TermLinks categories={page.categories} tags={page.tags} />
          </div>
          {page.image && (
            <div className="cms-hero-photo">
              <Photo src={page.image} alt={page.title} priority sizes="(min-width: 900px) 480px, 100vw" />
            </div>
          )}
        </div>
      </section>
      <div className="wrap section cms-page">
        {page.blocks.length ? (
          <Blocks blocks={page.blocks} />
        ) : (
          <Empty>This page has no content yet. Please check back soon.</Empty>
        )}
        <div className="cms-share-card">
          <div>
            <strong>Know someone who should see this?</strong>
            <p>Share this page with a friend or family member.</p>
          </div>
          <ShareBar title={page.title} label="" />
        </div>
      </div>
    </>
  );
}
