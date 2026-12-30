import "server-only";
import { cache } from "react";
import { cmsSettings, connected } from "./cms";

/**
 * Site-wide SEO settings, managed in the CMS. Every field is optional there,
 * so each has a safe default: the site stays indexable with plain metadata.
 */
export type SeoSettings = {
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  ogImage: string;
  twitterHandle: string;
  locale: string;
  indexSite: boolean;
  followLinks: boolean;
  robotsExtraDisallow: string[];
  googleSiteVerification: string;
  bingSiteVerification: string;
  organizationName: string;
  /** Profiles of the organisation elsewhere (Facebook, Google Business Profile, …). */
  sameAs: string[];
  /** False asks AI crawlers (GPTBot, Google-Extended, ClaudeBot, …) to stay away. */
  allowAiTraining: boolean;
  llmsTxtEnabled: boolean;
  llmsTxtContent: string;
  aiSummary: string;
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const strs = (v: unknown) =>
  (Array.isArray(v) ? v : typeof v === "string" ? v.split(/[,\n]/) : []).map(str).filter(Boolean);
/** A real profile address, not a placeholder like "https://facebook.com". */
const profile = (v: unknown) => {
  try {
    const u = new URL(str(v));
    return /^https?:$/.test(u.protocol) && u.pathname.replace(/\/+$/, "").length > 1 ? u.href : "";
  } catch {
    return "";
  }
};
/** A verification code may be pasted as the whole meta tag; keep only the code. */
const code = (v: unknown) => {
  const s = str(v);
  return (s.match(/content=["']([^"']+)["']/i)?.[1] || s).trim();
};

export const defaultSeo: SeoSettings = {
  metaTitle: "",
  metaDescription: "",
  keywords: [],
  ogImage: "",
  twitterHandle: "",
  locale: "",
  indexSite: true,
  followLinks: true,
  robotsExtraDisallow: [],
  googleSiteVerification: "",
  bingSiteVerification: "",
  organizationName: "",
  sameAs: [],
  allowAiTraining: true,
  llmsTxtEnabled: false,
  llmsTxtContent: "",
  aiSummary: "",
};

export const getSeo = cache(async (): Promise<SeoSettings> => {
  if (!connected) return defaultSeo;
  const settings = await cmsSettings().catch(() => null);
  if (!settings) return defaultSeo;
  const seo = (settings.seo || {}) as Record<string, unknown>;
  const social = Object.values(settings.socialLinks || {}).map(profile);
  return {
    metaTitle: str(seo.metaTitle),
    metaDescription: str(seo.metaDescription),
    keywords: strs(seo.keywords),
    ogImage: str(seo.ogImage),
    twitterHandle: str(seo.twitterHandle).replace(/^@?/, "@").replace(/^@$/, ""),
    locale: str(seo.locale),
    indexSite: seo.indexSite !== false,
    followLinks: seo.followLinks !== false,
    robotsExtraDisallow: strs(seo.robotsExtraDisallow).filter((p) => p.startsWith("/")),
    googleSiteVerification: code(seo.googleSiteVerification),
    bingSiteVerification: code(seo.bingSiteVerification),
    organizationName: str(seo.organizationName),
    sameAs: [...new Set([...strs(seo.sameAs).map(profile), ...social].filter(Boolean))],
    allowAiTraining: seo.allowAiTraining !== false,
    llmsTxtEnabled: seo.llmsTxtEnabled === true,
    llmsTxtContent: str(seo.llmsTxtContent),
    aiSummary: str(seo.aiSummary),
  };
});

/**
 * Keep titles inside what Google shows (about 60 characters): add the full
 * name when it fits, then a shorter form, else the page title alone.
 */
export function fitTitle(title: string, name: string) {
  const short = name.replace(/\s+(pvt\.?\s*ltd\.?|private limited)$/i, "").trim();
  const shortest = short.split(/\s+/).slice(0, 3).join(" ");
  if (!title) return name;
  if (title.toLowerCase().includes(shortest.toLowerCase())) return title;
  for (const brand of [name, short, shortest]) {
    const label = title + " | " + brand;
    if (label.length <= 60) return label;
  }
  return title;
}

/** Trim a description to about 155 characters, on a word boundary. */
export function fitDescription(text: string, max = 158) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\-–]+$/, "") + "…";
}
