"use client";
import { useState } from "react";
import { CalendarDays, MessageCircle } from "lucide-react";
import { Action, Label } from "./ui";
import { SearchSelect } from "./cms-form";
import { useSite } from "./site";
import { vars, type Block } from "@/lib/text";

const round = (n: number) => Math.ceil(n / 100) * 100;
/**
 * Wording from the CMS spot "Fees · Planner": label (Heading), main heading
 * (Heading 2), fine print (text), then bullets in this order: Course; Training
 * each week; {n} hours; Time to save; {n} month; {n} months; {hours} training
 * hours would take about; {n} weeks; To save the published fee, set aside about;
 * a month; Ask for class times; Ask about instalments.
 */
export function Planner({ text }: { text: Block }) {
  const [
    courseLabel = "",
    weekLabel = "",
    hoursUnit = "{n}",
    saveLabel = "",
    monthUnit = "{n}",
    monthsUnit = "{n}",
    takes = "",
    weeksUnit = "{n}",
    setAside = "",
    perMonth = "",
    askTimes = "",
    askInstalments = "",
  ] = text.list;
  const { ask, courses: all } = useSite();
  const courses = all.filter((c) => c.hours && c.fee.length);
  const [slug, set] = useState("caregiving-level-iv");
  const [weekly, study] = useState(30);
  const [months, save] = useState(6);
  const c = courses.find((o) => o.slug === slug) || courses[0];
  if (!c) return null;
  const weeks = Math.ceil(c.hours / weekly);
  const monthly =
    "NPR " +
    c.fee.map((f) => round(f / months).toLocaleString("en-US")).join("–");
  return (
    <section className="wrap section planner" aria-labelledby="planner-title">
      <div>
        {text.title ? <Label>{text.title}</Label> : null}
        <h2 id="planner-title">{text.heading}</h2>
        <label htmlFor="plan-course">{courseLabel}</label>
        <SearchSelect
          id="plan-course"
          value={c.slug}
          change={(v) => v && set(v)}
          options={courses.map((item) => ({ label: item.title, value: item.slug }))}
        />
        <label htmlFor="plan-hours">
          {weekLabel} <output>{vars(hoursUnit, { n: weekly })}</output>
        </label>
        <input
          id="plan-hours"
          type="range"
          min={10}
          max={40}
          step={5}
          value={weekly}
          aria-valuetext={vars(hoursUnit, { n: weekly })}
          style={{ "--fill": ((weekly - 10) / 30) * 100 + "%" } as never}
          onChange={(e) => study(Number(e.target.value))}
        />
        <label htmlFor="plan-months">
          {saveLabel}{" "}
          <output>{vars(months === 1 ? monthUnit : monthsUnit, { n: months })}</output>
        </label>
        <input
          id="plan-months"
          type="range"
          min={1}
          max={12}
          value={months}
          aria-valuetext={vars(months === 1 ? monthUnit : monthsUnit, { n: months })}
          style={{ "--fill": ((months - 1) / 11) * 100 + "%" } as never}
          onChange={(e) => save(Number(e.target.value))}
        />
      </div>
      <div className="plan-result">
        <div aria-live="polite">
          <p>{vars(takes, { hours: c.hours })}</p>
          <strong>{vars(weeksUnit, { n: weeks })}</strong>
          <p>{setAside}</p>
          <strong>
            {monthly}
            <small> {perMonth}</small>
          </strong>
        </div>
        {text.text ? <p className="fine">{text.text}</p> : null}
        <div className="actions">
          <Action href={ask(c, "Class schedule")} className="btn">
            <CalendarDays size={18} />
            {askTimes}
          </Action>
          <Action href={ask(c, "Instalments")}>
            <MessageCircle size={18} />
            {askInstalments}
          </Action>
        </div>
      </div>
    </section>
  );
}
