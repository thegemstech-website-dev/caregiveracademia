import { notFound, permanentRedirect } from "next/navigation";
import { CalendarDays, Clock3 } from "lucide-react";
import { Cards, TermLinks } from "@/components/blocks";
import { Rich } from "@/components/rich";
import { Photo } from "@/components/photo";
import { Breadcrumb, Label } from "@/components/ui";
import { ShareBar } from "@/components/share";
import { words } from "@/lib/rich";
import { designedCategories, getCmsPost, getInventory } from "@/lib/blocks";
import { absolute, meta, origin } from "@/lib/meta";
import { JsonLd, breadcrumbs, provider } from "@/components/json-ld";
import { getService } from "@/lib/services";

/** Posts whose category has no designed page of its own. */
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { posts } = await getInventory();
  return posts
    .filter((p) => !designedCategories.has(p.category?.slug || ""))
    .map(({ slug }) => ({ slug }));
}
async function load(slug: string) {
  // Care services are CMS posts too, with their own page and booking button.
  if (await getService(slug)) permanentRedirect("/services/" + slug + "/");
  const post = await getCmsPost(slug);
  if (!post) notFound();
  // Courses and guides keep one address: their own designed page.
  if (!post.href.startsWith("/posts/")) permanentRedirect(post.href);
  return post;
}
/** The CMS SEO description, else the excerpt, else the opening of the text. */
const describe = (post: Awaited<ReturnType<typeof load>>) =>
  [post.seoDesc, post.excerpt, words(post.nodes)].find((t) => t && t.trim().length >= 50) ||
  post.seoDesc ||
  post.excerpt ||
  post.title;
export async function generateMetadata({ params }: Props) {
  const post = await load((await params).slug);
  return meta(post.href, post.seoTitle || post.title, describe(post), post.image || undefined, {
    type: "article",
    modified: post.updatedAt,
  });
}
export default async function Page({ params }: Props) {
  const post = await load((await params).slug);
  const date = new Date(post.date);
  const minutes = Math.max(1, Math.round(words(post.nodes).split(" ").length / 200));
  const url = origin + post.href.replace(/\/?$/, "/");
  const team = post.category?.slug === "team";
  const structured = [
    team
      ? {
          "@type": "Person",
          "@id": url + "#person",
          name: post.title,
          description: describe(post),
          url,
          ...(post.image && { image: absolute(post.image) }),
          worksFor: provider,
        }
      : {
          "@type": "Article",
          headline: post.title,
          description: describe(post),
          url,
          mainEntityOfPage: url,
          ...(post.image && { image: absolute(post.image) }),
          ...(!isNaN(+date) && { datePublished: post.date }),
          ...(post.updatedAt && { dateModified: post.updatedAt }),
          author: provider,
          publisher: provider,
        },
    breadcrumbs([
      ...(post.category ? [{ name: post.category.name, path: "/category/" + post.category.slug }] : []),
      { name: post.title, path: post.href },
    ]),
  ];
  return (
    <>
      <JsonLd data={structured} />
      <section className="cms-hero is-post">
        <div className="wrap cms-post-head">
          {post.category && (
            <Breadcrumb
              parent={post.category.name}
              href={"/category/" + post.category.slug}
              title={post.title}
            />
          )}
          <h1>{post.title}</h1>
          {post.excerpt && <p className="cms-hero-lede">{post.excerpt}</p>}
          <ul className="about-facts">
            {!isNaN(+date) && (
              <li>
                <CalendarDays size={16} aria-hidden />
                <time dateTime={post.date}>
                  {date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                </time>
              </li>
            )}
            <li>
              <Clock3 size={16} aria-hidden />
              {minutes} min read
            </li>
          </ul>
          <TermLinks categories={[]} tags={post.tagTerms} />
        </div>
      </section>
      <article className="wrap section cms-post">
        {post.image && (
          <figure className="cms-figure is-cover">
            <Photo src={post.image} alt={post.title} priority sizes="(min-width: 900px) 860px, 100vw" />
          </figure>
        )}
        <div className="cms-post-layout">
          <div className="article">
            <Rich nodes={post.nodes} />
          </div>
        </div>
        <div className="cms-share-card">
          <div>
            <strong>Found this helpful?</strong>
            <p>Share it with someone who is planning a career in care.</p>
          </div>
          <ShareBar title={post.title} label="" />
        </div>
      </article>
      {post.related.length > 0 && (
        <section className="cms-related">
          <div className="wrap section">
            <Label>Keep reading</Label>
            <h2>More in {post.category?.name}</h2>
            <Cards posts={post.related} />
          </div>
        </section>
      )}
    </>
  );
}
