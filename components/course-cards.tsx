"use client";
import { useState } from "react";
import { ArrowRight, Columns2, Sparkles, X } from "lucide-react";
import { comparison, type Course } from "@/lib/courses";
import type { Part } from "@/lib/text";
import { Action, CourseCard } from "./ui";

/**
 * Course cards exactly as on the Courses page: fee strip, View course and a
 * Compare tick. Ticked courses open side by side on the Courses page.
 */
export function CourseCards({ courses, help }: { courses: Course[]; help?: Part }) {
  const [ids, setIds] = useState<string[]>([]);
  const hasMax = ids.length === 3;
  const selection = ids
    .map((id) => courses.find((c) => c.slug === id))
    .filter((c): c is Course => !!c);
  const toggle = (slug: string) =>
    setIds((prev) =>
      prev.includes(slug) ? prev.filter((x) => x !== slug) : prev.length < 3 ? [...prev, slug] : prev,
    );

  return (
    <>
      <div className="cards">
        {courses.map((c, i) => (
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
                  aria-label={"Compare " + c.title}
                />
                Compare
              </label>
            }
          />
        ))}
        {help?.title ? (
          <aside className="finder-cta">
            <span className="finder-cta-icon">
              <Sparkles size={22} aria-hidden />
            </span>
            <h3>{help.title}</h3>
            {help.text ? <p>{help.text}</p> : null}
            {help.links.map((l) => (
              <Action key={l.href} href={l.href} className="btn">
                {l.label}
                <span className="btn-go">
                  <ArrowRight size={16} />
                </span>
              </Action>
            ))}
          </aside>
        ) : null}
      </div>
      {ids.length > 0 && (
        <div className="compare-tray">
          <div className="wrap">
            <div className="selection">
              <strong aria-live="polite">{ids.length} of 3 selected</strong>
              <p>
                {hasMax
                  ? "Remove one to select another."
                  : ids.length === 1
                    ? "Select at least one more course."
                    : "You can add one more course."}
              </p>
            </div>
            <div className="remove-list" aria-label="Remove selected courses">
              {selection.map((c) => (
                <button key={c.slug} aria-label={"Remove " + c.short} onClick={() => toggle(c.slug)}>
                  {c.short} <X size={16} />
                </button>
              ))}
            </div>
            <button className="link" onClick={() => setIds([])}>
              Clear all
            </button>
            {ids.length < 2 ? (
              <button className="btn" disabled>
                <Columns2 size={18} />
                Compare {ids.length} course
              </button>
            ) : (
              <Action href={comparison(selection)} className="btn">
                <Columns2 size={18} />
                Compare {ids.length} courses
              </Action>
            )}
          </div>
        </div>
      )}
    </>
  );
}
