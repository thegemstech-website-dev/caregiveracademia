/**
 * Loads scripts/data/services.json into the Gems CMS. Safe to run twice:
 * categories, posts and the page are matched on slug and updated, never
 * duplicated. Nothing is deleted.
 *
 *   node scripts/seed-services.mjs            (reads API_BASE_URL, ACESS_TOKEN and
 *                                             NEXT_PUBLIC_CMS_WEBSITE_ID from .env
 *                                             and .env.local)
 *   node scripts/seed-services.mjs --dry-run  (prints what it would do)
 *
 * What it creates:
 * - Category "Services" (slug services), with one child category per area.
 * - One post per service in its area. Details live in a "Service details"
 *   list in the post: Nepali name, Price (NPR), Required qualification,
 *   Clinical. Draft posts are hidden on the site.
 * - Page "services" with one Category block per area (manual order). Move
 *   blocks to reorder areas; drag posts in a category to reorder services.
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
const data = JSON.parse(readFileSync(new URL("./data/services.json", import.meta.url), "utf8"));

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
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The post body. Keeps any text an admin wrote above the details list. */
function body(s, old) {
  const lead = old ? String(old).split(/<h2>\s*Service details\s*<\/h2>/i)[0].trim() : "";
  const intro = lead || (s.description ? `<p>${esc(s.description)}</p>` : "");
  const price = s.price == null ? "Price on request" : Number(s.price).toLocaleString("en-US");
  return (
    (intro ? intro + "\n" : "") +
    "<h2>Service details</h2>\n<ul>\n" +
    `<li><strong>Nepali name:</strong> ${esc(s.nameNe)}</li>\n` +
    `<li><strong>Price (NPR):</strong> ${price}</li>\n` +
    `<li><strong>Required qualification:</strong> ${esc(s.qualification)}</li>\n` +
    `<li><strong>Clinical:</strong> ${s.clinical ? "Yes" : "No"}</li>\n` +
    "</ul>"
  );
}

// Child categories come nested under their parent.
const flat = (list) => list.flatMap((c) => [c, ...flat(c.children || [])]);
const categories = flat(rows(await call("GET", site + "/category?limit=500")));
async function category(name, slug, parentId) {
  const found = categories.find((c) => c.slug === slug);
  const payload = { name, slug, ...(parentId && { parentId }) };
  if (found) {
    if (found.name !== name || (parentId && found.parentId !== parentId))
      await call("PUT", "/category/" + found.id, payload);
    return found.id;
  }
  const made = await call("POST", site + "/category", payload);
  console.log("created category", slug);
  return made.id;
}

const posts = rows(await call("GET", site + "/post?limit=1000"));
const counts = { created: 0, updated: 0 };
const parent = await category("Services", "services");
const blocks = [];
for (const area of [...data.categories].sort((a, b) => a.order - b.order)) {
  const areaId = await category(area.name, area.slug, parent);
  const ids = [];
  for (const s of [...area.services].sort((a, b) => a.order - b.order)) {
    const found = posts.find((p) => p.slug === s.slug);
    const old = found && (await call("GET", "/post/" + found.id));
    const html = body(s, old?.content?.html ?? old?.content);
    const payload = {
      title: s.name,
      slug: s.slug,
      excerpt: old?.excerpt || s.description || "",
      featureImage: old?.featureImage || s.image || "",
      content: { type: "html", html },
      contentType: "html",
      status: old?.status || s.status || "PUBLISHED",
      categoryIds: [areaId],
    };
    if (found) {
      await call("PUT", "/post/" + found.id, payload);
      counts.updated++;
      ids.push(found.id);
    } else {
      const made = await call("POST", site + "/post", payload);
      counts.created++;
      ids.push(made.id);
    }
  }
  await call("PUT", "/category/" + areaId + "/posts/order", {
    posts: ids.map((postId, order) => ({ postId, order })),
  });
  blocks.push({
    id: "services-" + area.slug,
    type: "category",
    label: area.name,
    categoryIds: [areaId],
    sortOrder: "manual",
    limit: 100,
    layout: "grid",
    columns: 4,
    structure: "standard",
    showImage: true,
    showExcerpt: true,
    showCategory: false,
    showDate: false,
    showAuthor: false,
  });
}

const pages = rows(await call("GET", site + "/page?limit=500"));
const page = pages.find((p) => p.slug === "services");
const seo = {
  title: "Care services",
  slug: "services",
  seoTitle: "Care services",
  seoDesc: "Home care, nursing and support services you can book online in Butwal.",
  isPublished: true,
};
if (page) {
  // Keep the admin's block order and settings; add any missing area blocks.
  const full = await call("GET", "/page/" + page.id);
  const have = full.content?.blocks || [];
  const missing = blocks.filter((b) => !have.some((h) => h.id === b.id));
  if (missing.length)
    await call("PUT", "/page/" + page.id, {
      title: full.title,
      slug: full.slug,
      seoTitle: full.seoTitle,
      seoDesc: full.seoDesc,
      isPublished: full.isPublished,
      content: { ...full.content, blocks: [...have, ...missing] },
    });
} else {
  await call("POST", site + "/page", {
    ...seo,
    showBanner: false,
    content: { type: "blocks", designSource: "default", sidebarLayout: "none", blocks },
  });
  console.log("created page services");
}
console.log(`services: ${counts.created} created, ${counts.updated} updated`);
