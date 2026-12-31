#!/usr/bin/env node
/**
 * Load the designed pages' fixed wording (scripts/data/page-text.json) into the CMS.
 *
 * Each entry becomes a section named "<Page title> · <Spot> (page text)" attached to
 * its page, so admins edit it in Page Management / Sections Management.
 *
 * - A section that already exists (same name) is left alone, so CMS edits are kept.
 *   Pass --update to replace its wording with the file's.
 * - Before a page's blocks change, the page is saved to scripts/backups/.
 * - --dry-run shows what would happen without changing anything.
 *
 *   node scripts/seed-page-text.mjs [--dry-run] [--update] [--only=home,contact]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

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
if (!base || !token || !websiteId) throw new Error("Set API_BASE_URL, ACESS_TOKEN and NEXT_PUBLIC_CMS_WEBSITE_ID");
const dry = process.argv.includes("--dry-run");
const update = process.argv.includes("--update");
const only = (process.argv.find((a) => a.startsWith("--only=")) || "").slice(7).split(",").filter(Boolean);
const site = "/website/" + websiteId;
const data = JSON.parse(readFileSync(new URL("./data/page-text.json", import.meta.url), "utf8"));

async function call(method, path, body) {
  if (dry && method !== "GET") {
    console.log("  [dry-run]", method, path);
    return { id: 0 };
  }
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(base + path, {
      method,
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
    const text = await res.text();
    if (res.status === 429 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 15000));
      continue;
    }
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
    if (!res.ok) throw new Error(`${method} ${path} ${res.status} ${String(text).slice(0, 300)}`);
    return json?.data ?? json;
  }
}
const rows = (r) => (Array.isArray(r) ? r : r?.data || r?.items || []);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const widgets = (spot) => [
  ...(spot.title ? [{ type: "HEADING", data: { name: "Heading", content: spot.title } }] : []),
  ...(spot.html ? [{ type: "RICHTEXT", data: { name: "Text", content: spot.html } }] : []),
];

const pages = rows(await call("GET", site + "/page?limit=500"));
const sections = rows(await call("GET", site + "/section?limit=1000"));
const byName = new Map(sections.map((s) => [s.name, s]));
mkdirSync(new URL("./backups/", import.meta.url), { recursive: true });

for (const [pageSlug, spots] of Object.entries(data)) {
  if (pageSlug.startsWith("_") || (only.length && !only.includes(pageSlug))) continue;
  const found = pages.find((p) => p.slug === pageSlug);
  if (!found) {
    console.log(`! no CMS page "${pageSlug}", skipped`);
    continue;
  }
  const page = await call("GET", "/page/" + found.id);
  const blocks = Array.isArray(page.content?.blocks) ? page.content.blocks : [];
  const attached = new Set(blocks.flatMap((b) => [b.sectionId, ...(b.sectionIds || [])]).map(Number));
  const add = [];
  console.log(`${pageSlug}:`);
  for (const spot of spots) {
    const name = `${page.title} · ${spot.spot} (page text)`;
    let sec = byName.get(name);
    if (!sec) {
      sec = await call("POST", site + "/section", { name, isActive: true, content: { settings: {}, widgets: widgets(spot) } });
      byName.set(name, sec);
      console.log("  + section", name);
    } else if (update) {
      await call("PUT", "/section/" + sec.id, { name, isActive: sec.isActive ?? true, content: { settings: sec.content?.settings || {}, widgets: widgets(spot) } });
      console.log("  ~ updated", name);
    } else console.log("  = kept", name);
    if (!attached.has(Number(sec.id))) {
      add.push({ id: `${pageSlug}-text-${slug(spot.spot)}`, type: "section", label: `${spot.spot} (page text)`, sectionIds: [sec.id] });
    }
  }
  if (add.length) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    if (!dry) writeFileSync(new URL(`./backups/page-${pageSlug}-${stamp}.json`, import.meta.url), JSON.stringify(page, null, 2));
    await call("PUT", "/page/" + found.id, {
      title: page.title,
      slug: page.slug,
      seoTitle: page.seoTitle,
      seoDesc: page.seoDesc,
      isPublished: page.isPublished,
      content: { ...page.content, blocks: [...blocks, ...add] },
    });
    console.log(`  attached ${add.length} section(s) to the page`);
  }
}
