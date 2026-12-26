import { Suspense } from "react";
import { CmsForm } from "./cms-form";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, CalendarDays, Download, Hash, Tag } from "lucide-react";
import { Rich } from "./rich";
import { Photo } from "./photo";
import { Action } from "./ui";
import type { Block, Card, Field, ListStyle, Media, Term } from "@/lib/blocks";

/** Draws CMS blocks in order. Every part copes with whatever the CMS sends. */
export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="cms-blocks">
      {blocks.map((b) => (
        <BlockView key={b.id} block={b} />
      ))}
    </div>
  );
}

function BlockView({ block: b }: { block: Block }): ReactNode {
  switch (b.kind) {
    case "form":
      return (
        <div className="cms-form-card">
          {b.form.name && <h2 className="cms-form-title">{b.form.name}</h2>}
          <Suspense fallback={null}>
            <CmsForm form={b.form} />
          </Suspense>
        </div>
      );
    case "rich":
      return (
        <div className="cms-rich article">
          <Rich nodes={b.nodes} />
        </div>
      );
    case "title":
      return <h2 className="cms-title">{b.text}</h2>;
    case "text":
      return <p className="cms-text">{b.text}</p>;
    case "image":
      return (
        <figure className="cms-figure">
          <Photo src={b.image.url} alt={b.image.alt} sizes="(min-width: 1200px) 1100px, 100vw" />
          {b.caption && <figcaption>{b.caption}</figcaption>}
        </figure>
      );
    case "gallery":
      return <Gallery items={b.items} columns={b.columns} />;
    case "video":
      return <Video url={b.url} poster={b.poster} ratio={b.ratio} />;
    case "button":
      return (
        <div className="actions">
          <Action href={b.url} className={b.primary ? "btn" : "btn outline"}>
            {b.text}
            <ArrowRight size={18} />
          </Action>
        </div>
      );
    case "posts":
      return (
        <section className="cms-list">
          {(b.label || b.more) && (
            <div className="cms-list-head">
              {b.label && <h2>{b.label}</h2>}
              {b.more && (
                <Link className="link" href={b.more.href}>
                  All in {b.more.name}
                  <ArrowRight size={17} />
                </Link>
              )}
            </div>
          )}
          <Cards posts={b.posts} style={b.style} />
        </section>
      );
    case "section":
      return <Section name={b.name} fields={b.fields} />;
    case "terms":
      return <Terms label={b.label} base={b.base} items={b.items} />;
    case "columns":
      return (
        <div
          className="cms-columns"
          style={{
            gridTemplateColumns: b.columns
              .map((c) => (c.width > 0 ? c.width + "fr" : "1fr"))
              .join(" "),
          }}
        >
          {b.columns.map((c, i) => (
            <Blocks key={i} blocks={c.blocks} />
          ))}
        </div>
      );
  }
}

const day = (iso: string) => {
  const d = new Date(iso);
  return isNaN(+d)
    ? ""
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

/** Post cards in a grid or a compact list. */
export function Cards({
  posts,
  style = { columns: 3, layout: "grid", image: true, excerpt: true, date: false, category: true },
}: {
  posts: Card[];
  style?: ListStyle;
}) {
  return (
    <ul
      className={"cms-cards " + (style.layout === "list" ? "is-list" : "")}
      style={{ "--cols": style.columns, "--cols-tab": Math.min(style.columns, 2) } as CSSProperties}
    >
      {posts.map((p) => (
        <li key={p.id} className="cms-card">
          {style.image && p.image && (
            <div className="cms-card-photo">
              <Photo src={p.image} alt="" sizes="(min-width: 900px) 30vw, 100vw" />
            </div>
          )}
          <div className="cms-card-body">
            {(style.category && p.category) || (style.date && p.date) ? (
              <div className="cms-meta">
                {style.category && p.category && (
                  <span className="cms-chip">{p.category.name}</span>
                )}
                {style.date && day(p.date) && (
                  <span className="cms-date">
                    <CalendarDays size={14} aria-hidden />
                    {day(p.date)}
                  </span>
                )}
              </div>
            ) : null}
            <h3>
              {/* The whole card is clickable through this one link. */}
              <Link href={p.href} className="cms-card-link">
                {p.title}
              </Link>
            </h3>
            {style.excerpt && p.excerpt && <p>{p.excerpt}</p>}
            {p.tags.length > 0 && (
              <div className="cms-tags" aria-label="Tags">
                {p.tags.slice(0, 3).map((t) => (
                  <Link key={t} href={"/tag/" + tagSlug(t) + "/"}>
                    <Hash size={12} aria-hidden />
                    {t}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Gallery({ items, columns }: { items: Media[]; columns: number }) {
  return (
    <ul
      className="cms-gallery"
      style={{ "--cols": columns, "--cols-tab": Math.min(columns, 2) } as CSSProperties}
    >
      {items.map((m, i) => (
        <li key={m.url + i}>
          <a href={m.url} target="_blank" rel="noopener noreferrer">
            <Photo src={m.url} alt={m.alt} sizes="(min-width: 900px) 33vw, 50vw" />
            <span className="sr-only"> (opens the full photo in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** YouTube and Vimeo play in an embedded player; other links as a video file. */
function embed(url: string) {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return "https://www.youtube-nocookie.com/embed/" + yt[1];
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return "https://player.vimeo.com/video/" + vimeo[1];
}
function Video({ url, poster, ratio }: { url: string; poster: string; ratio: string }) {
  const [w, h] = ratio.split(":").map(Number);
  const aspect = w && h ? w + " / " + h : "16 / 9";
  const player = embed(url);
  return (
    <div className="cms-video" style={{ aspectRatio: aspect }}>
      {player ? (
        <iframe
          src={player}
          title="Video"
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <video src={url} poster={poster || undefined} controls preload="metadata" />
      )}
    </div>
  );
}

function Terms({ label, base, items }: { label: string; base: "tag" | "category"; items: Term[] }) {
  return (
    <div className="cms-terms">
      {label && <strong>{label}</strong>}
      {items.map((t) => (
        <Link key={t.id} href={"/" + base + "/" + t.slug} className="cms-chip is-link">
          {base === "tag" ? <Hash size={13} aria-hidden /> : <Tag size={13} aria-hidden />}
          {t.name}
        </Link>
      ))}
    </div>
  );
}

/** A reusable CMS section: its fields in the order the editor set. */
function Section({ name, fields }: { name: string; fields: Field[] }) {
  const titled = fields[0]?.kind === "heading";
  return (
    <section className="cms-section" aria-label={titled ? undefined : name}>
      {fields.map((f, i) => (
        <FieldView key={i} field={f} />
      ))}
    </section>
  );
}
function FieldView({ field: f }: { field: Field }): ReactNode {
  switch (f.kind) {
    case "heading":
      return <h2>{f.text}</h2>;
    case "text":
      return <p className="cms-text">{f.text}</p>;
    case "rich":
      return (
        <div className="cms-rich article">
          <Rich nodes={f.nodes} />
        </div>
      );
    case "images":
      return f.items.length === 1 ? (
        <figure className="cms-figure">
          <Photo src={f.items[0].url} alt={f.items[0].alt} />
        </figure>
      ) : (
        <Gallery items={f.items} columns={Math.min(3, f.items.length)} />
      );
    case "pairs":
      return (
        <dl className="cms-pairs">
          {f.items.map((p, i) => (
            <div key={i}>
              <dt>{p.key}</dt>
              <dd>{p.value}</dd>
            </div>
          ))}
        </dl>
      );
    case "file":
      return (
        <div className="actions">
          <Action href={f.url} className="btn outline">
            <Download size={18} />
            {f.label}
          </Action>
        </div>
      );
    case "posts":
      return (
        <div className="cms-list">
          {f.label && <h3 className="cms-subtitle">{f.label}</h3>}
          <Cards posts={f.posts} style={f.style} />
        </div>
      );
    case "terms":
      return <Terms label={f.label} base={f.base} items={f.items} />;
  }
}

/** The categories and tags a page or post is filed under, as links. */
export function TermLinks({ categories, tags }: { categories: Term[]; tags: Term[] }) {
  if (!categories.length && !tags.length) return null;
  return (
    <div className="cms-terms">
      {categories.map((t) => (
        <Link key={"c" + t.id} href={"/category/" + t.slug} className="cms-chip is-link">
          <Tag size={13} aria-hidden />
          {t.name}
        </Link>
      ))}
      {tags.map((t) => (
        <Link key={"t" + t.id} href={"/tag/" + t.slug} className="cms-chip is-link">
          <Hash size={13} aria-hidden />
          {t.name}
        </Link>
      ))}
    </div>
  );
}

/** The friendly note for a page or list with nothing published yet. */
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="cms-empty">
      <p>{children}</p>
      <Action href="/contact">Ask the Butwal team</Action>
    </div>
  );
}

/** A tag's address from its name, the way the CMS makes tag slugs. */
function tagSlug(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
