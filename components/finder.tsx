"use client";
import { useState } from "react";
import {
  HeartHandshake,
  Globe2,
  MessagesSquare,
  Columns2,
  ArrowRight,
} from "lucide-react";
import { Action } from "./ui";
import { CourseCards } from "./course-cards";
import { useSite } from "./site";
import { abroad } from "@/lib/courses";
import { inWords } from "@/lib/site";
import { vars, type Block, type Part } from "@/lib/text";
/**
 * The CMS spot "Course finder": its two bullet points name the tabs; its links
 * are "Compare all {count}", "Help me choose" and the fee link, in that order.
 */
export function Finder({ title, note, text, help }: { title: string; note: string; text: Block; help?: Part }) {
  const { courses } = useSite();
  const [destination, set] = useState(false);
  const shown = courses.filter((c) => (c.group === abroad) === destination);
  const [skills, places] = text.list;
  const [compare, choose, fee] = text.links;
  return (
    <section className="wrap finder directory" id="courses">
      <div className="finder-head">
        <h2>{title}</h2>
        {compare ? (
          <Action href={compare.href} className="link compare-all">
            <Columns2 size={19} />
            {vars(compare.label, { count: inWords(courses.length) })}
            <ArrowRight size={18} />
          </Action>
        ) : null}
      </div>
      <div
        className="finder-tabs"
        role="group"
        aria-label={text.title || undefined}
      >
        <button aria-pressed={!destination} onClick={() => set(false)}>
          <HeartHandshake />
          {skills}
        </button>
        <button aria-pressed={destination} onClick={() => set(true)}>
          <Globe2 />
          {places}
        </button>
        {choose ? (
          <Action href={choose.href} className="help">
            <MessagesSquare />
            {choose.label}
          </Action>
        ) : null}
      </div>
      <div className="swap-in" aria-live="polite" key={String(destination)}>
        <CourseCards courses={shown} help={help} />
      </div>
      <div className="fine flex gap-3 flex-wrap items-center mt-5">
        {note}{" "}
        {fee ? <Action href={fee.href}>{fee.label}</Action> : null}
      </div>
    </section>
  );
}
