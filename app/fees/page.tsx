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
import { getText, vars } from "@/lib/copy";
import { items, lead } from "@/lib/rich";
import { PageExtras } from "@/components/extras";

export const generateMetadata = () =>
  pageMeta("fees", "/images/notebook-760.webp");

const npr = (n: number) => "NPR " + n.toLocaleString("en-US");

/** Sections in order: training hours, included, extra costs, questions. */
export default async function Fees() {
  const [page, { ask, courses, year }, t] = await Promise.all([need("fees"), getSite(), getText("fees")]);
  const hero = t("hero");
  const range = t("fee range");
  const paying = t("paying");
  const [includedLabel = "", extraLabel = ""] = t("notes").list;
  const values = { courses: courses.length, year };
  const [hours, included, extra, questions, ...more] = page.sections;
  const fees = courses.flatMap((c) => c.fee).filter((n) => n > 0);
  const low = fees.length ? Math.min(...fees) : 0;
  const high = fees.length ? Math.max(...fees) : 0;
  const notes = [
    { s: included, label: includedLabel, Icon: CircleCheck },
    { s: extra, label: extraLabel, Icon: Receipt },
  ];
  return (
    <>
      <section className="fee-hero">
        <div className="wrap fee-hero-grid">
          <div>
            {hero.title ? <Label>{hero.title}</Label> : null}
            <h1>{page.title}</h1>
            <div className="fee-lead">
              <Rich nodes={page.lead} />
            </div>
            {hero.list.length ? (
              <ul className="about-facts">
                {hero.list.map((fact, i) => {
                  const Icon = [BookOpen, CalendarCheck, Wallet][i % 3];
                  return (
                    <li key={i}>
                      <Icon size={16} aria-hidden />
                      {vars(fact, values)}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
          {high > 0 && (
            <aside className="fee-range">
              <span className="fee-range-icon">
                <Wallet size={22} aria-hidden />
              </span>
              {range.title ? <small>{range.title}</small> : null}
              <strong>{npr(low)}</strong>
              {range.text ? <small>{range.text}</small> : null}
              <strong>{npr(high)}</strong>
              {range.tag ? (
                <Action href={ask(undefined, "Fees")} className="fee-range-ask">
                  <MessageCircle size={17} />
                  {range.tag}
                </Action>
              ) : null}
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

      <Planner text={t("planner")} />

      {questions && (
        <section className="wrap section two-col payment fee-questions">
          <div>
            {paying.title ? <Label>{paying.title}</Label> : null}
            <h2>{questions.title}</h2>
            <Rich nodes={lead(questions.body)} />
            {paying.tag ? (
              <Action className="fee-questions-ask" href={ask(undefined, "Instalments")}>
                <MessageCircle size={17} />
                {paying.tag}
              </Action>
            ) : null}
          </div>
          <Disclosures items={items(questions.body)} />
        </section>
      )}
      <More sections={more} />
      <PageExtras slug="fees" shows={["courses"]} />
    </>
  );
}
