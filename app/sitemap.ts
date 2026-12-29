import { getGuides, getPage, getSite } from "@/lib/content";
import { detail } from "@/lib/courses";
import { origin } from "@/lib/meta";
import { dataPages, designedCategories, getInventory } from "@/lib/blocks";
import { getServices } from "@/lib/services";
export const dynamic = "force-static";
export const revalidate = 1800;
const pages =
  "courses admissions contact about campus faq fees privacy terms job-placement education-consultant".split(
    " ",
  );
export default async function sitemap() {
  const [{ courses }, guides, services, inventory, ...found] = await Promise.all([
    getSite(),
    getGuides(),
    getServices().catch(() => []),
    getInventory(),
    ...pages.map(getPage),
  ]);
  // Pages, posts, categories and tags added in the CMS, with no code changes.
  const known = new Set([...pages, "guides", "services"]);
  const serviceSlugs = new Set(services.flatMap((c) => c.services.map((x) => x.slug)));
  const cms = [
    ...inventory.pages
      .filter((p) => !dataPages.has(p.slug) && !known.has(p.slug))
      .map((p) => "/" + p.slug),
    ...inventory.posts
      .filter((p) => !designedCategories.has(p.category?.slug || "") && !serviceSlugs.has(p.slug))
      .map((p) => p.href),
    ...inventory.categories.map((c) => "/category/" + c.slug),
    ...inventory.tags.map((t) => "/tag/" + t.slug),
  ];
  const paths = [
    "",
    ...pages.filter((_, i) => found[i]).map((slug) => "/" + slug),
    ...courses.map(detail),
    "/guides",
    "/verify-certificate",
    ...guides.map((g) => "/guides/" + g.slug),
    ...(serviceSlugs.size ? ["/services", ...[...serviceSlugs].map((s) => "/services/" + s)] : []),
    ...cms,
  ];
  return paths.map((path) => ({ url: origin + path + "/" }));
}
