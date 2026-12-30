import "server-only";
import { cache } from "react";
import { cmsLive, cmsPost } from "./cms";
import type { Service, ServiceCategory } from "./account/types";

type BlockPost = {
  id: number;
  slug: string;
  title: string;
  excerpt?: string;
  featuredImage?: string;
  category?: { id: number; name: string; slug: string };
};
type Block = { type: string; label?: string; categoryIds?: number[]; posts?: BlockPost[] };

const text = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

/** Reads the "Service details" list an admin edits in each service post. */
function details(html: string) {
  const field = (name: string) => {
    const m = html.match(new RegExp(`<li>\\s*<strong>\\s*${name}[^<]*<\\/strong>([\\s\\S]*?)<\\/li>`, "i"));
    return m ? text(m[1]) : "";
  };
  const price = field("Price").replace(/[^\d.]/g, "");
  const [intro] = html.split(/<h2>\s*Service details\s*<\/h2>/i);
  return {
    nameNe: field("Nepali name") || null,
    price: price ? Number(price) : null,
    qualification: field("Required qualification"),
    clinical: /^yes/i.test(field("Clinical")),
    intro: text(intro || ""),
  };
}

/**
 * Services come from the CMS page "services": each Category block is one area
 * of care, in the page's block order, with its posts in the category's
 * manual order. Draft posts never appear. Empty areas are skipped.
 */
export const getServices = cache(async (): Promise<ServiceCategory[]> => {
  // Undefined when the CMS has no "services" page.
  const content = await cmsLive("page", "services").catch(() => undefined);
  if (!content) return [];
  const page = content.page as { content?: { blocks?: Block[] }; blocks?: Block[] };
  const blocks = (page?.content?.blocks || page?.blocks || []).filter((b) => b.type === "category");
  const areas = await Promise.all(
    blocks.map(async (b, order): Promise<ServiceCategory> => {
      const list = b.posts || [];
      const first = list.find((p) => p.category)?.category;
      const services = await Promise.all(
        list.map(async (p, i): Promise<Service> => {
          const post = (await cmsPost(p.slug).catch(() => undefined)) as
            | {
                content?: string;
                excerpt?: string;
                featuredImage?: string;
                seoTitle?: string | null;
                seoDesc?: string | null;
                updatedAt?: string;
              }
            | undefined;
          const d = details(post?.content || "");
          return {
            id: p.id,
            slug: p.slug,
            name: p.title,
            nameNe: d.nameNe,
            // An empty excerpt is auto-filled by the CMS from the details list.
            description:
              [post?.excerpt, p.excerpt].find((e) => e && !/^\s*Service details/i.test(e)) ||
              d.intro,
            image: post?.featuredImage || p.featuredImage || "",
            price: d.price,
            qualification: d.qualification,
            clinical: d.clinical,
            order: i,
            seoTitle: post?.seoTitle || "",
            seoDesc: post?.seoDesc || "",
            updatedAt: post?.updatedAt,
          };
        }),
      );
      return {
        id: first?.id ?? b.categoryIds?.[0] ?? order,
        slug: first?.slug ?? "area-" + (order + 1),
        name: b.label || first?.name || "Services",
        nameNe: null,
        order,
        services,
      };
    }),
  );
  return areas.filter((a) => a.services.length);
});

export async function getService(slug: string) {
  for (const category of await getServices()) {
    const service = category.services.find((s) => s.slug === slug);
    if (service) return { service, category };
  }
  return null;
}
