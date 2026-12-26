"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, ChevronDown, FileText, Search, Send, UploadCloud, X } from "lucide-react";
import { cmsSite } from "@/lib/cms-address";
import type { CmsForm as Form, FormField, FormOption } from "@/lib/forms";
import { useSite } from "./site";

type Values = Record<string, string | string[]>;

/** A select with a search box. Works by mouse, touch and keyboard. */
export function SearchSelect({
  id,
  options,
  value,
  change,
  placeholder = "Choose…",
  invalid,
  describedBy,
}: {
  id: string;
  options: FormOption[];
  value: string;
  change: (v: string) => void;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = id + "-list";
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);
  const chosen = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function show() {
    setQuery("");
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }
  function pick(o: FormOption) {
    change(o.value);
    setOpen(false);
    button.current?.focus();
  }
  function keys(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(shown.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (shown[active]) pick(shown[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      button.current?.focus();
    } else if (e.key === "Tab") setOpen(false);
  }

  return (
    <div className={"search-select" + (open ? " is-open" : "")} ref={box}>
      <button
        type="button"
        id={id}
        ref={button}
        className={"search-select-button" + (chosen ? "" : " is-empty")}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        data-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key) && !open) {
            e.preventDefault();
            show();
          }
        }}
      >
        <span>{chosen?.label || placeholder}</span>
        <ChevronDown size={18} aria-hidden />
      </button>
      {open && (
        <div className="search-select-panel">
          <div className="search-select-search">
            <Search size={16} aria-hidden />
            <input
              ref={search}
              type="text"
              role="combobox"
              aria-label="Search options"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={shown[active] ? listId + "-" + active : undefined}
              autoComplete="off"
              placeholder="Type to search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={keys}
            />
            {query && (
              <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>
                <X size={14} />
              </button>
            )}
          </div>
          <ul role="listbox" id={listId} ref={list}>
            {shown.map((o, i) => (
              <li
                key={o.value}
                id={listId + "-" + i}
                role="option"
                aria-selected={o.value === value}
                data-active={i === active}
                onPointerEnter={() => setActive(i)}
                onClick={() => pick(o)}
              >
                <span>{o.label}</span>
                {o.value === value && <Check size={16} aria-hidden />}
              </li>
            ))}
            {!shown.length && <li className="search-select-none">No matches</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The CMS accepts uploads up to 6 MB. */
const MAX_FILE = 6 * 1024 * 1024;
/** Splits an accept list such as ".pdf,application/pdf" into extensions and types. */
function allowed(accept?: string) {
  const parts = (accept || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  return { exts: parts.filter((x) => x.startsWith(".")), mimes: parts.filter((x) => x.includes("/")) };
}
function fits(file: File, accept?: string) {
  const { exts, mimes } = allowed(accept);
  if (!exts.length && !mimes.length) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  return (
    exts.some((e) => name.endsWith(e)) ||
    mimes.some((m) => (m.endsWith("/*") ? type.startsWith(m.slice(0, -1)) : type === m))
  );
}
/** "PDF" for ".pdf,application/pdf"; used in hints and errors. */
function kinds(accept?: string) {
  const { exts, mimes } = allowed(accept);
  const names = new Set([
    ...exts.map((e) => e.slice(1).toUpperCase()),
    ...mimes.map((m) => (m === "application/pdf" ? "PDF" : m.split("/")[1]?.toUpperCase() || m)),
  ]);
  return [...names].join(", ");
}
const size = (n: number) => (n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1024 / 1024).toFixed(1) + " MB");

/** A file picker shown as a drop area. */
function FilePick({
  id,
  accept,
  file,
  change,
  invalid,
  describedBy,
}: {
  id: string;
  accept?: string;
  file: File | null;
  change: (f: File | null) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const kind = kinds(accept);
  return (
    <div
      className={"file-pick" + (over ? " is-over" : "") + (file ? " has-file" : "")}
      data-invalid={invalid || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) change(f);
      }}
    >
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept || undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => change(e.target.files?.[0] || null)}
      />
      {file ? (
        <div className="file-pick-chosen">
          <span className="file-pick-icon is-file" aria-hidden>
            <FileText size={22} />
          </span>
          <span className="file-pick-name">
            <strong>{file.name}</strong>
            <small>{size(file.size)}</small>
          </span>
          <button
            type="button"
            className="file-pick-remove"
            aria-label={"Remove " + file.name}
            onClick={() => {
              change(null);
              if (input.current) input.current.value = "";
            }}
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <label htmlFor={id} className="file-pick-empty">
          <span className="file-pick-icon" aria-hidden>
            <UploadCloud size={24} />
          </span>
          <span className="file-pick-text">
            <strong>
              Drop your file here or <u>browse</u>
            </strong>
            <small>{(kind ? kind + " only" : "Documents") + ", up to 6 MB"}</small>
          </span>
        </label>
      )}
    </div>
  );
}

const isPhone = (f: FormField) => /phone|mobile|whatsapp|contact.?number/i.test(f.id + " " + f.label);
const optional = (label: string) => label.replace(/\s*\(optional\)\s*$/i, "");

/** Draws and sends a form built in the CMS Form Builder. */
export function CmsForm({
  form,
  defaults = {},
}: {
  form: Form;
  /** Values to start with, by field id, such as { course: "cna" } on a course page. */
  defaults?: Record<string, string>;
}) {
  const { bySlug, branch } = useSite();
  const params = useSearchParams();
  const uid = useId();
  /** The option matching a value or a course slug, such as "cna". */
  const pick = (f: FormField, given: string) => {
    const wanted = given.toLowerCase();
    const course = bySlug(given)?.title.toLowerCase();
    return (
      f.options.find((o) =>
        [o.value.toLowerCase(), o.label.toLowerCase()].some((v) => v === wanted || v === course),
      )?.value || ""
    );
  };
  const start = useMemo(() => {
    const values: Values = {};
    for (const f of form.fields) {
      if (f.type === "checkbox") values[f.id] = [];
      else if (f.type === "select" || f.type === "radio")
        // A link such as /contact?course=cna&topic=Fees picks the matching option.
        values[f.id] = pick(f, params.get(f.id) || defaults[f.id] || "");
      else values[f.id] = "";
    }
    return values;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, params, bySlug]);
  const [values, setValues] = useState<Values>(start);
  // When the page changes a default (a course picked elsewhere), follow it.
  const defaultsKey = JSON.stringify(defaults);
  const [seen, setSeen] = useState(defaultsKey);
  if (seen !== defaultsKey) {
    setSeen(defaultsKey);
    setValues((v) => {
      const next = { ...v };
      for (const f of form.fields)
        if (f.id in defaults && (f.type === "select" || f.type === "radio"))
          next[f.id] = pick(f, defaults[f.id]);
      return next;
    });
  }
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, go] = useState<"" | "sending" | "sent" | "failed">("");
  const busy = useRef(false);
  const thanks = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (state === "sent") thanks.current?.focus();
  }, [state]);

  const set = (id: string, v: string | string[]) => {
    setValues((prev) => ({ ...prev, [id]: v }));
    setErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const pickFile = (f: FormField, file: File | null) => {
    setFiles((prev) => ({ ...prev, [f.id]: file }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[f.id];
      if (file && !fits(file, f.accept)) next[f.id] = "Please choose a " + (kinds(f.accept) || "supported") + " file.";
      else if (file && file.size > MAX_FILE) next[f.id] = "This file is " + size(file.size) + ". Please choose one under 6 MB.";
      return next;
    });
  };

  function check() {
    const found: Record<string, string> = {};
    for (const f of form.fields) {
      if (f.type === "file") {
        const file = files[f.id];
        if (!file) {
          if (f.required) found[f.id] = "Please attach " + optional(f.label).toLowerCase() + ".";
        } else if (!fits(file, f.accept)) found[f.id] = "Please choose a " + (kinds(f.accept) || "supported") + " file.";
        else if (file.size > MAX_FILE) found[f.id] = "This file is " + size(file.size) + ". Please choose one under 6 MB.";
        continue;
      }
      const v = values[f.id];
      const text = Array.isArray(v) ? v.join("") : (v || "").trim();
      if (f.required && !text) found[f.id] = "Please fill in " + optional(f.label).toLowerCase() + ".";
      else if (text && f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text))
        found[f.id] = "Enter an email address like name@example.com.";
      else if (text && isPhone(f) && (text.match(/\d/g) || []).length < 7)
        found[f.id] = "Enter a phone number with at least 7 digits.";
    }
    return found;
  }

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    // People never see this box. Programs that fill in every box do.
    if (new FormData(e.currentTarget).get("website")) return go("sent");
    const found = check();
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(uid + Object.keys(found)[0])?.focus();
      return;
    }
    busy.current = true;
    go("sending");
    try {
      const data: Record<string, string> = {};
      for (const f of form.fields) {
        if (f.type === "image" || f.type === "file") continue;
        const v = values[f.id];
        data[f.id] = Array.isArray(v) ? v.join(", ") : (v || "").trim();
      }
      const attached = form.fields.filter((f) => f.type === "file" && files[f.id]);
      let body: BodyInit;
      const headers: Record<string, string> = {};
      if (attached.length) {
        // With a file, the CMS reads each field as its own part of the upload.
        const parts = new FormData();
        for (const [k, v] of Object.entries(data)) parts.append(k, v);
        for (const f of attached) parts.append(f.id, files[f.id]!);
        body = parts;
      } else {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify({ data });
      }
      const response = await fetch(cmsSite + "/forms/" + encodeURIComponent(form.slug) + "/submit", {
        method: "POST",
        headers,
        body,
        signal: AbortSignal.timeout(attached.length ? 60000 : 20000),
      });
      if (!response.ok) throw new Error("status " + response.status);
      go("sent");
      setValues(start);
      setFiles({});
    } catch {
      go("failed");
    } finally {
      busy.current = false;
    }
  }

  if (state === "sent")
    return (
      <div className="cms-form is-sent">
        <span className="cms-form-done" aria-hidden>
          <Check size={28} />
        </span>
        <h3 ref={thanks} tabIndex={-1}>
          {form.success}
        </h3>
        <button type="button" className="link" onClick={() => go("")}>
          Send another message
        </button>
      </div>
    );

  // Wide fields take a whole row. A half-width field left alone on its row
  // (before a wide field or at the end) is widened so no row has a gap.
  const natural = form.fields.map((f) => ["textarea", "radio", "checkbox", "image", "file"].includes(f.type));
  const spans = natural.slice();
  let col = 0;
  natural.forEach((w, n) => {
    if (w) {
      col = 0;
      return;
    }
    if (col === 0 && (n === natural.length - 1 || natural[n + 1])) spans[n] = true;
    col = col === 0 ? 1 : 0;
  });

  return (
    <form className="cms-form" onSubmit={send} noValidate>
      <div className="cms-form-grid">
        {form.fields.map((f, n) => {
          const id = uid + f.id;
          const err = errors[f.id];
          const hint = err ? id + "-error" : undefined;
          const wide = spans[n];
          const label = (
            <label htmlFor={id}>
              {optional(f.label)}
              {f.required ? (
                <span className="cms-form-required" aria-hidden>
                  *
                </span>
              ) : (
                <span className="cms-form-optional">optional</span>
              )}
            </label>
          );
          const v = values[f.id];
          let input: React.ReactNode;
          switch (f.type) {
            case "image":
              return (
                <figure key={f.id} className="cms-form-field is-wide cms-form-image">
                  <img src={f.image!.url} alt={f.image!.alt} />
                </figure>
              );
            case "file":
              input = (
                <FilePick
                  id={id}
                  accept={f.accept}
                  file={files[f.id] || null}
                  change={(x) => pickFile(f, x)}
                  invalid={!!err}
                  describedBy={hint}
                />
              );
              break;
            case "textarea":
              input = (
                <textarea
                  id={id}
                  rows={4}
                  maxLength={2000}
                  placeholder={f.placeholder}
                  value={v as string}
                  aria-invalid={!!err || undefined}
                  aria-describedby={hint}
                  onChange={(e) => set(f.id, e.target.value)}
                />
              );
              break;
            case "select":
              input = (
                <SearchSelect
                  id={id}
                  options={f.options}
                  value={v as string}
                  change={(x) => set(f.id, x)}
                  placeholder={f.placeholder || "Choose an option"}
                  invalid={!!err}
                  describedBy={hint}
                />
              );
              break;
            case "radio":
            case "checkbox":
              return (
                <fieldset key={f.id} className="cms-form-field is-wide" aria-describedby={hint}>
                  <legend>
                    {optional(f.label)}
                    {f.required && (
                      <span className="cms-form-required" aria-hidden>
                        *
                      </span>
                    )}
                  </legend>
                  <div className="cms-form-choices">
                    {f.options.map((o, i) => {
                      const on =
                        f.type === "radio" ? v === o.value : (v as string[]).includes(o.value);
                      return (
                        <label key={o.value} className={on ? "is-on" : ""}>
                          <input
                            id={i === 0 ? id : undefined}
                            type={f.type}
                            name={id}
                            checked={on}
                            onChange={() =>
                              set(
                                f.id,
                                f.type === "radio"
                                  ? o.value
                                  : on
                                    ? (v as string[]).filter((x) => x !== o.value)
                                    : [...(v as string[]), o.value],
                              )
                            }
                          />
                          {o.label}
                        </label>
                      );
                    })}
                  </div>
                  {err && (
                    <p className="cms-form-error" id={hint}>
                      {err}
                    </p>
                  )}
                </fieldset>
              );
            default:
              input = (
                <input
                  id={id}
                  type={f.type === "text" && isPhone(f) ? "tel" : f.type}
                  inputMode={isPhone(f) ? "tel" : undefined}
                  autoComplete={
                    isPhone(f) ? "tel" : f.type === "email" ? "email" : /name/i.test(f.id) ? "name" : undefined
                  }
                  maxLength={f.type === "text" || f.type === "email" ? 150 : undefined}
                  placeholder={f.placeholder}
                  value={v as string}
                  aria-invalid={!!err || undefined}
                  aria-describedby={hint}
                  onChange={(e) => set(f.id, e.target.value)}
                />
              );
          }
          return (
            <div key={f.id} className={"cms-form-field" + (wide ? " is-wide" : "")}>
              {label}
              {input}
              {err && (
                <p className="cms-form-error" id={hint}>
                  {err}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="trap" aria-hidden>
        <label htmlFor={uid + "website"}>Leave this empty</label>
        <input id={uid + "website"} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <p role="alert" className="form-error">
        {state === "failed" &&
          "Your message was not sent. Check your connection and try again, or call " +
            branch.admissions +
            "."}
      </p>
      <div className="cms-form-foot">
        <button className="btn" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : form.submitText}
          <span className="btn-go">
            <Send size={16} />
          </span>
        </button>
        <p className="fine">
          We use these details only to answer you. See our <Link href="/privacy">privacy policy</Link>.
        </p>
      </div>
    </form>
  );
}
