import { getSite } from "@/lib/content";
import { origin } from "@/lib/meta";
import { getSeo } from "@/lib/seo";
import { getServices } from "@/lib/services";
import { detail } from "@/lib/courses";

export const dynamic = "force-static";
export const revalidate = 1800;

/**
 * llms.txt: a plain summary of the site for AI search tools. The CMS text is
 * used as written; when it is empty, the summary is built from the live courses
 * and services. Turned off in the CMS, this address does not exist.
 */
export async function GET() {
  const seo = await getSeo();
  if (!seo.llmsTxtEnabled) return new Response("Not found", { status: 404 });
  const body = seo.llmsTxtContent || (await build(seo.aiSummary || seo.metaDescription));
  return new Response(body.trim() + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=1800" },
  });
}

async function build(summary: string) {
  const [{ branch, courses }, areas] = await Promise.all([getSite(), getServices().catch(() => [])]);
  const link = (name: string, path: string) => `- [${name}](${origin}${path.replace(/\/?$/, "/")})`;
  return [
    `# ${branch.name}`,
    "",
    `> ${summary || `Caregiver training and home care services in Butwal, Nepal.`}`,
    "",
    `Address: ${branch.address}. Admissions: ${branch.admissions}. Email: ${branch.email}.`,
    "",
    "## Caregiver courses",
    ...courses.map((c) => link(c.title, detail(c))),
    ...(areas.length
      ? ["", "## Care services", ...areas.map((a) => `- ${a.name}: ${a.services.map((s) => s.name).join(", ")}`), link("All care services", "/services")]
      : []),
    "",
    "## Key pages",
    link("Fees", "/fees"),
    link("Admissions", "/admissions"),
    link("Frequently asked questions", "/faq"),
    link("Contact", "/contact"),
  ].join("\n");
}
