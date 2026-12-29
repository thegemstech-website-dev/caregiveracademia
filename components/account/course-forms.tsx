"use client";
import { useActionState, useState } from "react";
import { BookOpen, Clock3, Wallet } from "lucide-react";
import { applyCourse, withdrawCourse } from "@/app/account/actions";
import { SearchSelect } from "@/components/cms-form";
import { Field, Status, Submit } from "./forms";

export type ApplyCourse = { slug: string; title: string; hours: number; fee: string };

const starts = ["The next batch", "Within a month", "In 2–3 months", "Later this year", "Not sure yet"];

export function ApplyForm({ courses, initial }: { courses: ApplyCourse[]; initial?: string }) {
  const [state, act, pending] = useActionState(applyCourse, {});
  const v = state.values || {};
  const [course, setCourse] = useState(v.course || initial || "");
  const [start, setStart] = useState(v.preferredStart || "");
  const chosen = courses.find((c) => c.slug === course);
  return (
    <form action={act} className="cms-form acct-form">
      <Status state={state} />
      <input type="hidden" name="course" value={course} />
      <input type="hidden" name="preferredStart" value={start} />
      <div className="cms-form-grid">
        <div className="cms-form-field is-wide">
          <label htmlFor="acct-course">
            Course
            <span className="cms-form-required" aria-hidden>
              *
            </span>
          </label>
          <SearchSelect
            id="acct-course"
            options={courses.map((c) => ({ value: c.slug, label: c.title }))}
            value={course}
            change={setCourse}
            placeholder="Search courses…"
          />
        </div>
        {chosen && (
          <div className="acct-pick is-wide">
            <BookOpen size={18} aria-hidden />
            <strong>{chosen.title}</strong>
            <span>
              <Clock3 size={14} aria-hidden /> {chosen.hours.toLocaleString("en-IN")} hours
            </span>
            {chosen.fee && (
              <span className="acct-price">
                <Wallet size={14} aria-hidden /> {chosen.fee}
              </span>
            )}
          </div>
        )}
        <div className="cms-form-field is-wide">
          <label htmlFor="acct-start">
            When would you like to start?<span className="cms-form-optional">optional</span>
          </label>
          <SearchSelect
            id="acct-start"
            options={starts.map((s) => ({ value: s, label: s }))}
            value={start}
            change={setStart}
            placeholder="Choose…"
          />
        </div>
        <Field name="message" label="Anything admissions should know?" value={v.message} rows={4} wide />
      </div>
      <div className="cms-form-foot">
        <Submit pending={pending} disabled={!course}>
          Send my application
        </Submit>
      </div>
    </form>
  );
}

export function WithdrawCourse({ id, course }: { id: number; course: string }) {
  const [state, act, pending] = useActionState(withdrawCourse, {});
  return (
    <form
      action={act}
      className="acct-cancel"
      onSubmit={(e) => {
        if (!confirm("Withdraw your application for " + course + "?")) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <Status state={state} />
      {!state.ok && (
        <button type="submit" className="acct-danger" disabled={pending}>
          {pending ? "Withdrawing…" : "Withdraw application"}
        </button>
      )}
    </form>
  );
}
