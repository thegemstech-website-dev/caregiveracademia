#!/usr/bin/env node
/**
 * Load the keyword landing pages (scripts/data/landing-pages.json) into the CMS.
 *
 * - New pages are created as DRAFTS: review them in CMS → Pages, then publish.
 * - A page that already exists (same slug) is left alone, so edits made in the
 *   CMS are never overwritten. Pass --update to replace its blocks and SEO text.
 * - --dry-run shows what would happen without changing anything.
 *
 *   node scripts/seed-landing.mjs [--dry-run] [--update]
 */
import { readFileSync } from "node:fs";

const read = (name) => {
  try {
    return readFileSync(new URL("../" + name, import.meta.url), "utf8");
  } catch {
    return "";
  }
};
const env = Object.fromEntries(
  (read(".env") + "\n" + read(".env.local"))
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);
const base = (process.env.API_BASE_URL || env.API_BASE_URL || "").replace(/\/$/, "");
const token = process.env.ACESS_TOKEN || env.ACESS_TOKEN;
const websiteId = process.env.NEXT_PUBLIC_CMS_WEBSITE_ID || env.NEXT_PUBLIC_CMS_WEBSITE_ID;
const dry = process.argv.includes("--dry-run");
if (!base || !token || !websiteId) throw new Error("Set API_BASE_URL, ACESS_TOKEN and NEXT_PUBLIC_CMS_WEBSITE_ID");
const site = "/website/" + websiteId;
const update = process.argv.includes("--update");
const data = JSON.parse(readFileSync(new URL("./data/landing-pages.json", import.meta.url), "utf8"));

async function call(method, path, body) {
  if (dry && method !== "GET") {
    console.log("[dry-run]", method, path);
    return { id: 0 };
  }
  const res = await fetch(base + path, {
    method,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  if (!res.ok) throw new Error(`${method} ${path} ${res.status} ${String(text).slice(0, 300)}`);
  return json?.data ?? json;
}

const rows = (r) => (Array.isArray(r) ? r : r?.data || r?.items || []);

/** Category slugs, children included, to ids. */
const categories = new Map();
const walk = (list) =>
  list.forEach((c) => {
    categories.set(c.slug, c.id);
    walk(c.children || []);
  });
walk(rows(await call("GET", site + "/category?limit=200")));

const blocksFor = (page) =>
  page.blocks.map((b, i) => {
    const id = page.slug + "-" + (i + 1);
    if (b.type !== "category") return { id, ...b };
    const categoryId = categories.get(b.category);
    if (!categoryId) throw new Error(`${page.slug}: no CMS category "${b.category}"`);
    return {
      id,
      type: "category",
      label: b.label,
      categoryIds: [categoryId],
      sortOrder: "manual",
      limit: 12,
      layout: "grid",
      columns: 4,
      structure: "standard",
      showImage: true,
      showExcerpt: true,
      showCategory: false,
      showDate: false,
      showAuthor: false,
    };
  });

const existing = rows(await call("GET", site + "/page?limit=500"));
const counts = { created: 0, updated: 0, kept: 0 };
for (const page of data.pages) {
  const payload = {
    title: page.title,
    slug: page.slug,
    seoTitle: page.seoTitle,
    seoDesc: page.seoDesc,
    content: { type: "blocks", designSource: "default", sidebarLayout: "none", blocks: blocksFor(page) },
  };
  const found = existing.find((p) => p.slug === page.slug);
  if (!found) {
    await call("POST", site + "/page", { ...payload, isPublished: false, showBanner: false });
    counts.created++;
    console.log("created draft", page.slug);
  } else if (update) {
    const full = await call("GET", "/page/" + found.id);
    await call("PUT", "/page/" + found.id, { ...payload, isPublished: full.isPublished });
    counts.updated++;
    console.log("updated", page.slug);
  } else {
    counts.kept++;
    console.log("kept (already in the CMS)", page.slug);
  }
}
console.log(`landing pages: ${counts.created} created as drafts, ${counts.updated} updated, ${counts.kept} kept`);
