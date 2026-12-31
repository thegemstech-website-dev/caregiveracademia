"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CircleHelp,
  ClipboardCheck,
  LayoutGrid,
  LifeBuoy,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { Action, Label } from "@/components/ui";
import { Rich } from "@/components/rich";
import { words, type Item } from "@/lib/rich";
import { vars, type Block, type Part } from "@/lib/text";

type Group = { category: string; rows: (Item & { id: string })[] };

/** An icon for a topic, picked from its name so new CMS topics still get one. */
function topicIcon(name: string) {
  const n = name.toLowerCase();
  if (/course|programme|program/.test(n)) return BookOpen;
  if (/schedule|batch|time|class/.test(n)) return CalendarDays;
  if (/fee|cost|pay|price/.test(n)) return Wallet;
  if (/admission|apply|enrol/.test(n)) return ClipboardCheck;
  if (/certificate/.test(n)) return Award;
  if (/campus|visit|location/.test(n)) return MapPin;
  if (/support|help|career/.test(n)) return LifeBuoy;
  return CircleHelp;
}

export default function Questions({
  text,
  help,
  none,
  title,
  lead,
  groups,
}: {
  text: Block;
  help: Part;
  none: Part;
  title: string;
  lead?: ReactNode;
  groups: Group[];
}) {
  const w = text.list;
  const ALL = w[0] ?? "";
  const count = (n: number, one?: string, many?: string) =>
    vars((n === 1 ? one : many) ?? "", { n: String(n) });
  const [q, search] = useState(""),
    [cat, filter] = useState(ALL);
  const needle = q.trim().toLowerCase();
  const shown = groups
    .map((g) => ({
      ...g,
      rows: g.rows.filter(
        (row) =>
          (cat === ALL || cat === g.category) &&
          (g.category + " " + row.title + " " + words(row.body))
            .toLowerCase()
            .includes(needle),
      ),
    }))
    .filter((g) => g.rows.length);
  useEffect(() => {
    function reveal() {
      const id = location.hash.slice(1);
      const el = id && document.getElementById(id);
      if (el instanceof HTMLDetailsElement) {
        el.open = true;
        el.scrollIntoView({ block: "start" });
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  function reset() {
    search("");
    filter(ALL);
  }
  const total = groups.reduce((n, g) => n + g.rows.length, 0);
  const matches = shown.reduce((n, g) => n + g.rows.length, 0);
  const topics = [
    { name: ALL, count: total, Icon: LayoutGrid },
    ...groups.map((g) => ({
      name: g.category,
      count: g.rows.length,
      Icon: topicIcon(g.category),
    })),
  ];
  return (
    <>
      <section className="faq-hero">
        <div className="wrap faq-hero-inner">
          {text.title && <Label>{text.title}</Label>}
          <h1>{title}</h1>
          {lead && <div className="faq-lead">{lead}</div>}
          <label className="faq-searchbar">
            <Search size={20} aria-hidden />
            <input
              type="search"
              aria-label={w[1]}
              placeholder={w[1]}
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            {q && (
              <button type="button" onClick={() => search("")} aria-label="Clear search">
                <X size={16} />
              </button>
            )}
          </label>
          <p className="faq-count" aria-live="polite">
            {needle || cat !== ALL
              ? count(matches, w[3], w[4])
              : vars(w[2] ?? "", {
                  total: String(total),
                  topics: String(groups.length),
                })}
          </p>
        </div>
      </section>

      <section className="wrap faq-page">
        <aside className="faq-side">
          <nav className="faq-topics" aria-label="Filter questions by topic">
            {topics.map(({ name, count, Icon }) => (
              <button
                key={name}
                type="button"
                className={"faq-topic" + (cat === name ? " is-on" : "")}
                aria-pressed={cat === name}
                onClick={() => filter(name)}
              >
                <span className="faq-topic-icon">
                  <Icon size={16} aria-hidden />
                </span>
                <span className="faq-topic-name">{name}</span>
                <span className="faq-topic-count">{count}</span>
              </button>
            ))}
          </nav>
          {help.title && (
            <div className="faq-help">
              <span className="faq-help-icon">
                <MessageCircle size={20} aria-hidden />
              </span>
              <div>
                <strong>{help.title}</strong>
                {help.text && <p>{help.text}</p>}
                {help.links.map((l) => (
                  <Action key={l.href} href={l.href} className="link">
                    {l.label} <ArrowRight size={16} />
                  </Action>
                ))}
              </div>
            </div>
          )}
        </aside>

        <div className="faq-groups">
          {shown.map((g) => {
            const Icon = topicIcon(g.category);
            return (
              <section key={g.category} className="faq-group">
                <header>
                  <span className="faq-group-icon">
                    <Icon size={20} aria-hidden />
                  </span>
                  <h2>{g.category}</h2>
                  <span className="faq-group-count">
                    {count(g.rows.length, w[5], w[6])}
                  </span>
                </header>
                <div className="questions">
                  {g.rows.map(({ id, title, body }) => (
                    <details
                      key={id}
                      id={id}
                      onToggle={(e) => {
                        if (e.currentTarget.open)
                          history.replaceState(null, "", "#" + id);
                        else if (location.hash === "#" + id)
                          history.replaceState(null, "", location.pathname);
                      }}
                    >
                      <summary>
                        {title}
                        <Plus size={20} />
                      </summary>
                      <Rich nodes={body} />
                    </details>
                  ))}
                </div>
              </section>
            );
          })}
          {!shown.length && (
            <div className="faq-empty">
              <span className="faq-group-icon">
                <Search size={20} aria-hidden />
              </span>
              {none.title && <h2>{none.title}</h2>}
              {none.text && <p>{none.text}</p>}
              <div className="faq-empty-actions">
                {none.list[0] && (
                  <button type="button" className="btn outline" onClick={reset}>
                    {none.list[0]}
                  </button>
                )}
                {none.links.map((l) => (
                  <Action key={l.href} href={l.href} className="btn">
                    {l.label}
                  </Action>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
