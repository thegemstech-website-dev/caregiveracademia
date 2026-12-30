import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage, getSite, type PageContent } from "./content";
import { preview } from "./flags";
import { fitDescription, fitTitle, getSeo } from "./seo";

export const origin = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://butwal.caregiveracademia.com"
).replace(/\/$/, "");
export const absolute = (src: string) =>
  src.startsWith("/") ? origin + src : src;

export async function meta(
  path: string,
  title: string,
  description: string,
  photo?: string,
  extra: { type?: "website" | "article"; modified?: string; noindex?: boolean } = {},
): Promise<Metadata> {
  const [{ name }, seo] = await Promise.all([getSite().then((s) => s.branch), getSeo()]);
  const url = origin + path + (path === "/" ? "" : "/");
  const label = fitTitle(title, name);
  const summary = fitDescription(description || seo.metaDescription);
  const images = [absolute(photo || seo.ogImage || "/cover.jpg")];
  const index = !preview && seo.indexSite && !extra.noindex;
  return {
    title: label,
    description: summary,
    ...(seo.keywords.length && { keywords: seo.keywords }),
    alternates: { canonical: url },
    robots: { index, follow: !preview && seo.followLinks },
    openGraph: {
      title: label,
      description: summary,
      url,
      siteName: name,
      type: extra.type || "website",
      locale: seo.locale || "en_US",
      images,
      ...(extra.modified && { modifiedTime: extra.modified }),
    },
    twitter: {
      card: "summary_large_image",
      title: label,
      description: summary,
      images,
      ...(seo.twitterHandle && { site: seo.twitterHandle }),
    },
  };
}
/** The page for this address, or the "page not found" screen. */
export async function need(slug: string): Promise<PageContent> {
  const page = await getPage(slug);
  if (!page) {
    if (slug === "home") throw new Error("Publish the Home page in the CMS.");
    notFound();
  }
  return page;
}
export async function pageMeta(slug: string, photo?: string) {
  const page = await need(slug);
  return meta(
    slug === "home" ? "/" : "/" + slug,
    page.seoTitle,
    page.seoDesc,
    photo,
  );
}
