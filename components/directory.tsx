"use client";
import { useCallback, useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { X, Search, RotateCcw, Columns2, Sparkles, ArrowRight, SquareCheck } from "lucide-react";
import {
  abroad,
  detail,
  general,
  price,
  time,
  type Course,
} from "@/lib/courses";
import { useSite } from "./site";
import { Action, CourseCard } from "./ui";
import { SearchSelect } from "./cms-form";
import { vars, type Part } from "@/lib/text";

/** Wording for the directory, one CMS spot each. */
export type DirectoryText = {
  toolbar: Part;
  help: Part;
  tip: Part;
  none: Part;
  note: Part;
  tray: Part;
  dialog: Part;
};
const say = (s: string | undefined, values: Record<string, string | number> = {}) =>
  vars(s ?? "", Object.fromEntries(Object.entries(values).map(([k, v]) => [k, String(v)])));
const plural = (n: number, one?: string, many?: string) => say(n === 1 ? one : many, { n });
const initial = { type: "All", sort: "default", q: "", ids: [] as string[] };
const groups = ["All", general, abroad];
const key = "butwal-directory-v1";
function ComparisonLink({ receive }: { receive: (s: string) => void }) {
  const query = useSearchParams().get("compare");
  useEffect(() => {
    if (query) receive(query);
  }, [query, receive]);
  return null;
}
export default function Directory({ text }: { text: DirectoryText }) {
  const bar = text.toolbar.list,
    tray = text.tray.list,
    dlg = text.dialog.list;
  const { courses, bySlug } = useSite();
  const valid = useCallback(
    (ids: string[]) => [...new Set(ids)].filter((s) => !!bySlug(s)).slice(0, 3),
    [bySlug],
  );
  const [state, set] = useState(initial);
  const [ready, initialise] = useState(false);
  const [preset, receive] = useState("");
  const [pair, swap] = useState([0, 1]);
  const dialog = useRef<HTMLDialogElement>(null);
  const { type, sort, q, ids } = state;
  const hasMax = ids.length === 3;
  const selection = ids.map(bySlug).filter((c) => !!c);
  useEffect(() => {
    let saved = initial;
    try {
      const raw = JSON.parse(sessionStorage.getItem(key) || "null");
      if (
        raw &&
        groups.includes(raw.type) &&
        Array.isArray(raw.ids) &&
        typeof raw.q === "string"
      )
        saved = { ...initial, ...raw, ids: valid(raw.ids) };
    } catch {}
    const frame = requestAnimationFrame(() => {
      set(saved);
      initialise(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [valid]);
  useEffect(() => {
    if (ready)
      try {
        sessionStorage.setItem(key, JSON.stringify(state));
      } catch {}
  }, [state, ready]);
  useEffect(() => {
    if (!preset || !ready) return;
    const frame = requestAnimationFrame(() => {
      const ids = valid(preset.split(","));
      if (ids.length) {
        set((prev) => ({ ...prev, ids }));
        swap([0, 1]);
        if (ids.length > 1 && !dialog.current?.open)
          dialog.current?.showModal();
      }
      receive("");
    });
    return () => cancelAnimationFrame(frame);
  }, [preset, ready, valid]);
  function update(patch: Partial<typeof initial>) {
    set((prev) => ({ ...prev, ...patch }));
  }
  function toggle(slug: string) {
    update({
      ids: ids.includes(slug)
        ? ids.filter((id) => id !== slug)
        : valid([...ids, slug]),
    });
    swap([0, 1]);
  }
  function clear() {
    update({ ids: [] });
    swap([0, 1]);
  }
  function dismiss() {
    if (new URLSearchParams(location.search).has("compare"))
      history.replaceState(null, "", location.pathname);
  }
  function open() {
    history.replaceState(
      null,
      "",
      location.pathname + "?compare=" + ids.join(","),
    );
    dialog.current?.showModal();
  }
  const results = courses
    .filter(
      (c) =>
        (type === "All" || c.group === type) &&
        (c.title + " " + c.focus + " " + c.short)
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "default"
        ? 0
        : sort === "fee"
          ? (a.fee[0] || Infinity) - (b.fee[0] || Infinity)
          : (a.hours || Infinity) - (b.hours || Infinity),
    );
  function pick(i: number, n: number) {
    const next = [...pair];
    if (pair.includes(n)) next[1 - i] = pair[i];
    next[i] = n;
    swap(next);
  }
  return (
    <div className="wrap directory">
      <Suspense>
        <ComparisonLink receive={receive} />
      </Suspense>
      <div className="toolbar">
        <div className="filters" role="group" aria-label="Training focus">
          {groups.map((g) => (
            <button
              key={g}
              aria-pressed={type === g}
              onClick={() => update({ type: g })}
            >
              {g === "All" ? bar[0] : g}
            </button>
          ))}
        </div>
        <label className="searchbox">
          <Search size={19} />
          <input
            type="search"
            aria-label={bar[1]}
            placeholder={bar[1]}
            value={q}
            onChange={(e) => update({ q: e.target.value })}
          />
        </label>
        <div className="directory-sort">
          <SearchSelect
            id="course-sort"
            value={sort}
            change={(v) => update({ sort: v || "default" })}
            options={[
              { label: bar[2] ?? "", value: "default" },
              { label: bar[3] ?? "", value: "fee" },
              { label: bar[4] ?? "", value: "duration" },
            ]}
          />
        </div>
      </div>
      <div className="directory-status">
        <span aria-live="polite">
          {plural(results.length, bar[5], bar[6])} ·{" "}
          {say(bar[7], { n: ids.length })}
        </span>
        <button className="link" onClick={() => set({ ...initial, ids })}>
          <RotateCcw size={16} />
          {bar[8]}
        </button>
      </div>
      {results.length ? (
        <div className="cards">
          {results.map((c, i) => (
            <CourseCard
              key={c.slug}
              first={i === 0}
              course={c}
              choice={
                <label className="choice">
                  <input
                    type="checkbox"
                    checked={ids.includes(c.slug)}
                    disabled={hasMax && !ids.includes(c.slug)}
                    onChange={() => toggle(c.slug)}
                    aria-label={bar[9] + " " + c.title}
                  />
                  {bar[9]}
                </label>
              }
            />
          ))}
          {text.help.title && (
            <aside className="finder-cta">
              <span className="finder-cta-icon">
                <Sparkles size={22} aria-hidden />
              </span>
              <h3>{text.help.title}</h3>
              {text.help.text && <p>{text.help.text}</p>}
              {text.help.links.map((l) => (
                <Action key={l.href} href={l.href} className="btn">
                  {l.label}
                  <span className="btn-go">
                    <ArrowRight size={16} />
                  </span>
                </Action>
              ))}
            </aside>
          )}
          {text.tip.title && (results.length + (text.help.title ? 1 : 0)) % 4 !== 0 && (
            <aside className="compare-tip">
              <span className="compare-tip-icon">
                <SquareCheck size={22} aria-hidden />
              </span>
              <h3>{text.tip.title}</h3>
              {text.tip.text && <p>{text.tip.text}</p>}
              <span className="compare-tip-count">
                {say(text.tip.list[0], { n: ids.length })}
              </span>
            </aside>
          )}
        </div>
      ) : (
        <div className="empty">
          {text.none.title && <h2>{text.none.title}</h2>}
          {text.none.text && <p>{text.none.text}</p>}
          {text.none.list[0] && (
            <button className="btn" onClick={() => set({ ...initial, ids })}>
              {text.none.list[0]}
            </button>
          )}
        </div>
      )}
      {(text.note.text || text.note.links.length > 0) && (
        <div className="fine mt-5">
          {text.note.text}{" "}
          {text.note.links.map((l) => (
            <Action key={l.href} href={l.href}>
              {l.label}
            </Action>
          ))}
        </div>
      )}
      {ids.length > 0 && (
        <div className="compare-tray">
          <div className="wrap">
            <div className="selection">
              <strong aria-live="polite">{say(tray[0], { n: ids.length })}</strong>
              <p>{hasMax ? tray[1] : ids.length === 1 ? tray[2] : tray[3]}</p>
            </div>
            <div className="remove-list" aria-label="Remove selected courses">
              {selection.map((c) => (
                <button
                  key={c.slug}
                  aria-label={"Remove " + c.short}
                  onClick={() => toggle(c.slug)}
                >
                  {c.short} <X size={16} />
                </button>
              ))}
            </div>
            <button className="link" onClick={clear}>
              {tray[4]}
            </button>
            <button className="btn" disabled={ids.length < 2} onClick={open}>
              <Columns2 size={18} />
              {plural(ids.length, tray[5], tray[6])}
            </button>
          </div>
        </div>
      )}
      <dialog
        aria-labelledby="compare-title"
        className="compare-dialog"
        ref={dialog}
        onClose={dismiss}
      >
        <div className="dialog-title">
          <h2 id="compare-title">{text.dialog.title}</h2>
          <button
            aria-label="Close comparison"
            className="iconbtn"
            onClick={() => dialog.current?.close()}
          >
            <X size={19} />
          </button>
        </div>
        {selection.length >= 2 && (
          <>
            {hasMax && (
              <div className="swap">
                {pair.map((n, i) => (
                  <label key={i}>
                    {say(dlg[0], { n: i + 1 })}
                    <select
                      value={n}
                      onChange={(e) => pick(i, Number(e.target.value))}
                    >
                      {selection.map((c, j) => (
                        <option value={j} key={c.slug}>
                          {c.short}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
            <CompareTable items={selection} mobile={false} words={dlg} />
            <CompareTable items={pair.map((i) => selection[i])} mobile words={dlg} />
            <div className="actions">
              {text.dialog.links.map((l) => (
                <Action key={l.href} href={l.href}>
                  {l.label}
                </Action>
              ))}
              <button className="link" onClick={() => dialog.current?.close()}>
                {dlg[10]}
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
function CompareTable({
  items,
  mobile,
  words: w,
}: {
  items: Course[];
  mobile: boolean;
  words: string[];
}) {
  const { year, ask } = useSite();
  const rows: [string, (c: Course) => React.ReactNode][] = [
    [w[2] ?? "", (c) => c.focus],
    [w[3] ?? "", time],
    [say(w[4], { year }), (c) => <strong>{price(c)}</strong>],
    [w[5] ?? "", (c) => c.language || w[6]],
    [
      w[7] ?? "",
      (c) => (
        <>
          <Action href={detail(c)} label={w[8] + ": " + c.title}>
            {w[8]}
          </Action>
          <br />
          <Action href={ask(c)} label={w[9] + ": " + c.title}>
            {w[9]}
          </Action>
        </>
      ),
    ],
  ];
  return (
    <table className={"compare-grid " + (mobile ? "small-view" : "wide-view")}>
      <thead>
        <tr>
          <th scope="col">{w[1]}</th>
          {items.map((c) => (
            <th scope="col" key={c.slug}>
              {c.title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([title, render]) => (
          <tr key={title}>
            <th scope="row">{title}</th>
            {items.map((c) => (
              <td key={c.slug}>{render(c)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
