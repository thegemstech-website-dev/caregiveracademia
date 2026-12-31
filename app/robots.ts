import type { MetadataRoute } from "next";
import { origin } from "@/lib/meta";
import { preview } from "@/lib/flags";
import { getSeo } from "@/lib/seo";

export const dynamic = "force-static";
export const revalidate = 1800;
/** Crawlers that collect pages to train AI models; refused when the CMS turns AI training off. */
const aiCrawlers = ["GPTBot", "Google-Extended", "CCBot", "ClaudeBot", "anthropic-ai", "PerplexityBot", "Bytespider"];

/** Built from the CMS SEO settings: "Index this site", extra blocked paths and AI training. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const seo = await getSeo();
  if (preview || !seo.indexSite) return { rules: { userAgent: "*", disallow: "/" } };
  // Private areas: accounts, the staff area and the site's own API.
  const disallow = ["/account/", "/admin/", "/api/", ...seo.robotsExtraDisallow];
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      ...(seo.allowAiTraining ? [] : [{ userAgent: aiCrawlers, disallow: "/" }]),
    ],
    sitemap: origin + "/sitemap.xml",
    host: origin,
  };
}
