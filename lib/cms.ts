import "server-only";
import { cmsSite } from "./cms-address";
import { preview } from "./flags";

/** Without a website number the site shows the wording in the content folder. */
export const connected = !!cmsSite;
/**
 * Draft preview: on a preview or development build only, a CMS token in
 * CMS_PREVIEW_TOKEN lets the site show unpublished pages and posts for review.
 * A production build never sends it.
 */
const draftToken = preview ? process.env.CMS_PREVIEW_TOKEN?.trim() || "" : "";
/** Seconds before a visit makes the site look for CMS changes again. */
const refresh = Number(process.env.CMS_REFRESH_SECONDS) || 30;

/**
 * Read one public CMS address. A failure throws on purpose: the visitor keeps
 * the last good copy of the page and never sees out-of-date built-in fees.
 */
async function get<T>(path: string): Promise<T> {
  const url = cmsSite + path;
  let problem = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((next) => setTimeout(next, 500 * attempt));
    try {
      const response = await fetch(url, {
        next: { revalidate: refresh },
        ...(draftToken && { headers: { Authorization: "Bearer " + draftToken } }),
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok) return (await response.json()).data as T;
      problem = "status " + response.status;
      if (response.status < 500 && response.status !== 429) break;
    } catch (error) {
      problem = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error("The CMS did not answer " + path + " (" + problem + ")");
}

export type CmsSettings = {
  siteName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  logoUrl?: string | null;
  /** Site-wide SEO settings from the CMS (Theme & Layout → SEO). */
  seo?: Record<string, unknown> | null;
  socialLinks?: Record<string, unknown> | null;
};
export type CmsMenuItem = {
  id: number;
  label: string;
  url: string;
  parentId: number | null;
  order: number;
};
type View = {
  view: { kind: string };
  content: {
    page?: {
      title: string;
      content: string;
      blocks?: { type: string; html?: string }[];
      seoTitle?: string | null;
      seoDesc?: string | null;
    };
    post?: {
      title: string;
      content: string;
      excerpt?: string | null;
      featuredImage?: string | null;
      seoTitle?: string | null;
      seoDesc?: string | null;
    };
  };
};
type Summary = {
  id: number;
  slug: string;
  title: string;
  excerpt?: string | null;
  featuredImage?: string | null;
};
export const cmsSettings = () => get<CmsSettings>("/settings");
/** A Form Builder form by its slug. Undefined when there is none. */
export const cmsForm = (slug: string) =>
  get<unknown>("/forms/" + encodeURIComponent(slug)).catch(() => undefined);
export const cmsMenus = () =>
  get<{ menus: Record<string, CmsMenuItem[]> }>("/menus").then((d) => d.menus);
/** A footer section as Footer Management saves it. */
export type CmsFooterSection = {
  type: string;
  row?: number;
  column?: number;
  heading?: string;
  title?: string;
  label?: string;
  text?: string;
  html?: string;
  imageUrl?: string | null;
  alt?: string;
  slug?: string;
  limit?: number;
  categoryIds?: number[];
  items?: { label?: string; href?: string; url?: string; platform?: string; link?: string }[];
};
export type CmsFooter = {
  description?: string | null;
  copyrightText?: string | null;
  content?: {
    title?: string | null;
    subtitle?: string | null;
    sections?: CmsFooterSection[];
    footerBottom?: { copyright?: string | null };
  };
};
export const cmsFooter = () => get<CmsFooter | null>("/footer/default");
/** Published posts, in the order they were added. */
export const cmsList = (category: string) =>
  get<{ items: Summary[] }>("/posts?category=" + category + "&limit=100").then(
    (d) => [...d.items].sort((a, b) => a.id - b.id),
  );
export const cmsLive = (
  kind: "page" | "post" | "category" | "tag",
  slug: string,
  limit = 100,
  page = 1,
) =>
  get<{ view: { kind: string }; content: Record<string, unknown> }>(
    "/live-view?kind=" +
      kind +
      "&slug=" +
      encodeURIComponent(slug) +
      "&limit=" +
      limit +
      (page > 1 ? "&page=" + page : ""),
  ).then((d) => (d.view.kind === "not_found" ? undefined : d.content));
export const cmsPost = (slug: string) =>
  get<View>("/live-view?kind=post&slug=" + encodeURIComponent(slug)).then(
    (d) => (d.view.kind === "not_found" ? undefined : d.content.post),
  );
