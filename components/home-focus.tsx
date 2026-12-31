import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarCheck,
  GraduationCap,
  HeartHandshake,
  ShieldCheck,
  Stethoscope,
  UserRoundCheck,
} from "lucide-react";
import { Label } from "@/components/ui";
import { Photo } from "@/components/photo";
import type { ServiceCategory } from "@/lib/account/types";
import { part, vars, type Block } from "@/lib/copy";

const pillarIcons = [GraduationCap, HeartHandshake, UserRoundCheck];
const listIcons = [ShieldCheck, CalendarCheck, UserRoundCheck];

/**
 * The three things the organisation does, right under the hero. Each card is a
 * Heading 3 in the CMS spot "What we do": its bold text is the fact, then the
 * text and a link. {courses} and {services} are counted from the CMS.
 */
export function Pillars({ text, courses, services }: { text: Block; courses: number; services: number }) {
  if (!text.items.length) return null;
  return (
    <section className="wrap home-pillars" aria-label={text.title || undefined}>
      {text.items.map((item, i) => {
        const p = part(item.title, item.body);
        const Icon = pillarIcons[i % pillarIcons.length];
        const link = p.links[0];
        const body = (
          <>
            <span className="home-pillar-icon" aria-hidden>
              <Icon size={24} />
            </span>
            {p.tag ? <span className="home-pillar-fact">{vars(p.tag, { courses, services })}</span> : null}
            <strong>{p.title}</strong>
            {p.text ? <span className="home-pillar-text">{p.text}</span> : null}
            {link ? (
              <span className="home-pillar-go">
                {link.label} <ArrowRight size={15} aria-hidden />
              </span>
            ) : null}
          </>
        );
        return link ? (
          <Link key={p.title} href={link.href} className="home-pillar">
            {body}
          </Link>
        ) : (
          <div key={p.title} className="home-pillar">
            {body}
          </div>
        );
      })}
    </section>
  );
}

/**
 * Care services from the CMS: one card per area of care. The spot "Care
 * services" holds the label, heading, text and two buttons; its two bullet
 * points are the card wording: "{count} services" and the card's link text.
 */
export function HomeServices({ text, areas }: { text: Block; areas: ServiceCategory[] }) {
  if (!areas.length) return null;
  const total = areas.reduce((n, a) => n + a.services.length, 0);
  const values = { services: total, areas: areas.length };
  const [first, second] = text.links;
  const [countLabel = "{count}", goLabel = ""] = text.list;
  return (
    <section className="home-services" id="services">
      <div className="wrap section">
        <div className="home-services-head">
          <div>
            {text.title ? <Label>{text.title}</Label> : null}
            {text.heading ? <h2>{text.heading}</h2> : null}
            {text.text ? <p>{vars(text.text, values)}</p> : null}
          </div>
          <div className="home-services-actions">
            {first ? (
              <Link className="btn" href={first.href}>
                <CalendarCheck size={17} aria-hidden /> {first.label}
              </Link>
            ) : null}
            {second ? (
              <Link className="btn outline" href={second.href}>
                {second.label} <ArrowRight size={16} aria-hidden />
              </Link>
            ) : null}
          </div>
        </div>
        <ul className="home-areas">
          {areas.map((a) => {
            const clinical = a.services.some((s) => s.clinical);
            return (
              <li key={a.slug}>
                <Link href={"/services/#" + a.slug} className="home-area">
                  <span className="home-area-top">
                    <span className="home-area-icon" aria-hidden>
                      {clinical ? <Stethoscope size={20} /> : <HeartHandshake size={20} />}
                    </span>
                    <span className="home-area-count">{vars(countLabel, { count: a.services.length })}</span>
                  </span>
                  <strong>{a.name}</strong>
                  <span className="home-area-list">
                    {a.services
                      .slice(0, 3)
                      .map((s) => s.name)
                      .join(" · ")}
                    {a.services.length > 3 && " …"}
                  </span>
                  <span className="home-area-go">
                    {goLabel} <ArrowRight size={14} aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/**
 * Caregivers: families hire one, trained caregivers find work. Each card is a
 * Heading 3 in the CMS spot "Caregivers": bold tag, picture, bullets, a link.
 */
export function Caregivers({ text }: { text: Block }) {
  if (!text.items.length) return null;
  return (
    <section className="wrap section home-caregivers" id="caregivers">
      <div className="home-caregivers-head">
        {text.title ? <Label>{text.title}</Label> : null}
        {text.heading ? <h2>{text.heading}</h2> : null}
      </div>
      <div className="home-caregivers-grid">
        {text.items.map((item, i) => {
          const p = part(item.title, item.body);
          const work = i % 2 === 1;
          const Tag = work ? BriefcaseBusiness : HeartHandshake;
          return (
            <article key={p.title} className={"home-cg-card " + (work ? "is-work" : "is-hire")}>
              {p.photo ? <Photo src={p.photo.src} alt={p.photo.alt} sizes="(min-width: 900px) 40vw, 100vw" /> : null}
              <div className="home-cg-body">
                {p.tag ? (
                  <span className="home-cg-tag">
                    <Tag size={15} aria-hidden /> {p.tag}
                  </span>
                ) : null}
                <h3>{p.title}</h3>
                {p.list.length ? (
                  <ul>
                    {p.list.map((line, j) => {
                      const Icon = listIcons[j % listIcons.length];
                      return (
                        <li key={j}>
                          <Icon size={16} aria-hidden /> {line}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                {p.links.map((l) => (
                  <Link key={l.href} className={work ? "btn outline" : "btn"} href={l.href}>
                    {l.label} <ArrowRight size={16} aria-hidden />
                  </Link>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
