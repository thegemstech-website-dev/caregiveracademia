import {
  BookOpen,
  CalendarCheck,
  CircleCheck,
  Clock3,
  MessageCircle,
  Receipt,
  Wallet,
} from "lucide-react";
import { Action, Disclosures, FeeTable, Label } from "@/components/ui";
import { Planner } from "@/components/planner";
import { More, Rich } from "@/components/rich";
import { getSite } from "@/lib/content";
import { need, pageMeta } from "@/lib/meta";
import { items, lead } from "@/lib/rich";
import { PageExtras } from "@/components/extras";

export const generateMetadata = () =>
  pageMeta("fees", "/images/notebook-760.webp");

const npr = (n: number) => "NPR " + n.toLocaleString("en-US");

/** Sections in order: training hours, included, extra costs, questions. */
export default async function Fees() {
  const [page, { ask, courses, year }] = await Promise.all([need("fees"), getSite()]);
  const [hours, included, extra, questions, ...more] = page.sections;
  const fees = courses.flatMap((c) => c.fee).filter((n) => n > 0);
  const low = fees.length ? Math.min(...fees) : 0;
  const high = fees.length ? Math.max(...fees) : 0;
  const notes = [
    { s: included, label: "Included", Icon: CircleCheck },
    { s: extra, label: "Before you pay", Icon: Receipt },
  ];
  return (
    <>
      <section className="fee-hero">
        <div className="wrap fee-hero-grid">
          <div>
            <Label>Training costs</Label>
            <h1>{page.title}</h1>
            <div className="fee-lead">
              <Rich nodes={page.lead} />
            </div>
            <ul className="about-facts">
              <li>
                <BookOpen size={16} aria-hidden />
                {courses.length} courses
              </li>
              <li>
                <CalendarCheck size={16} aria-hidden />
                {year} published fees
              </li>
              <li>
                <Wallet size={16} aria-hidden />
                Prices in NPR
              </li>
            </ul>
          </div>
          {high > 0 && (
            <aside className="fee-range">
              <span className="fee-range-icon">
                <Wallet size={22} aria-hidden />
              </span>
              <small>Course fees range from</small>
              <strong>{npr(low)}</strong>
              <small>to</small>
              <strong>{npr(high)}</strong>
              <Action href={ask(undefined, "Fees")} className="fee-range-ask">
                <MessageCircle size={17} />
                Confirm your batch fee
              </Action>
            </aside>
          )}
        </div>
      </section>

      <div className="wrap fee-page fees-home">
        <FeeTable items={courses} />
        {hours && (
          <div className="fee-hours">
            <span>
              <Clock3 size={18} aria-hidden />
            </span>
            <Rich nodes={hours.body} />
          </div>
        )}
      </div>

      <section className="wrap fee-notes">
        {notes.map(
          ({ s, label, Icon }) =>
            s && (
              <article key={s.id} className="fee-note">
                <span className="fee-note-icon">
                  <Icon size={20} aria-hidden />
                </span>
                <div>
                  <Label>{label}</Label>
                  <h2>{s.title}</h2>
                </div>
                <div className="fee-note-body">
                  <Rich nodes={s.body} />
                </div>
              </article>
            ),
        )}
      </section>

      <Planner />

      {questions && (
        <section className="wrap section two-col payment fee-questions">
          <div>
            <Label>Paying for your course</Label>
            <h2>{questions.title}</h2>
            <Rich nodes={lead(questions.body)} />
            <Action className="fee-questions-ask" href={ask(undefined, "Instalments")}>
              <MessageCircle size={17} />
              Ask about instalments
            </Action>
          </div>
          <Disclosures items={items(questions.body)} />
        </section>
      )}
      <More sections={more} />
      <PageExtras slug="fees" shows={["courses"]} />
    </>
  );
}
