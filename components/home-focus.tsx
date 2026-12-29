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

/** The three things the organisation does, right under the hero. */
export function Pillars({ courses, services }: { courses: number; services: number }) {
  const items = [
    {
      icon: GraduationCap,
      title: "Caregiver courses",
      text: "Train in Butwal for care work in Nepal and abroad.",
      fact: courses + " courses",
      href: "/courses/",
      action: "Explore courses",
    },
    {
      icon: HeartHandshake,
      title: "Care services",
      text: "Book trusted care at home or in hospital for someone you love.",
      fact: services ? services + " services" : "Care at home",
      href: services ? "/services/" : "/contact/",
      action: services ? "See services" : "Ask about care",
    },
    {
      icon: UserRoundCheck,
      title: "Caregivers",
      text: "Trained caregivers for families, and work for trained caregivers.",
      fact: "Hire or apply",
      href: "#caregivers",
      action: "Find out how",
    },
  ];
  return (
    <section className="wrap home-pillars" aria-label="What we do">
      {items.map(({ icon: Icon, ...item }) => (
        <Link key={item.title} href={item.href} className="home-pillar">
          <span className="home-pillar-icon" aria-hidden>
            <Icon size={24} />
          </span>
          <span className="home-pillar-fact">{item.fact}</span>
          <strong>{item.title}</strong>
          <span className="home-pillar-text">{item.text}</span>
          <span className="home-pillar-go">
            {item.action} <ArrowRight size={15} aria-hidden />
          </span>
        </Link>
      ))}
    </section>
  );
}

/** Care services from the CMS: one card per area of care. */
export function HomeServices({ areas }: { areas: ServiceCategory[] }) {
  if (!areas.length) return null;
  const total = areas.reduce((n, a) => n + a.services.length, 0);
  return (
    <section className="home-services" id="services">
      <div className="wrap section">
        <div className="home-services-head">
          <div>
            <Label>Care services</Label>
            <h2>Care for your family, at home or in hospital</h2>
            <p>
              {total} services across {areas.length} areas of care. Choose what you need and book online;
              our team confirms and assigns a suitable caregiver.
            </p>
          </div>
          <div className="home-services-actions">
            <Link className="btn" href="/account/book/">
              <CalendarCheck size={17} aria-hidden /> Book care
            </Link>
            <Link className="btn outline" href="/services/">
              All services <ArrowRight size={16} aria-hidden />
            </Link>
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
                    <span className="home-area-count">{a.services.length} services</span>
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
                    View <ArrowRight size={14} aria-hidden />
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

/** Caregivers: families hire one, trained caregivers find work. */
export function Caregivers({ booking }: { booking: boolean }) {
  return (
    <section className="wrap section home-caregivers" id="caregivers">
      <div className="home-caregivers-head">
        <Label>Caregivers</Label>
        <h2>Trained caregivers, ready to help</h2>
      </div>
      <div className="home-caregivers-grid">
        <article className="home-cg-card is-hire">
          <Photo src="/images/aged-care-760.webp" alt="A caregiver supports an older woman at home." sizes="(min-width: 900px) 40vw, 100vw" />
          <div className="home-cg-body">
            <span className="home-cg-tag">
              <HeartHandshake size={15} aria-hidden /> For families
            </span>
            <h3>Hire a caregiver</h3>
            <ul>
              <li>
                <ShieldCheck size={16} aria-hidden /> Clinical care only from licensed staff
              </li>
              <li>
                <CalendarCheck size={16} aria-hidden /> Hourly, day, night, live-in or respite care
              </li>
              <li>
                <UserRoundCheck size={16} aria-hidden /> See your caregiver&apos;s name in your account
              </li>
            </ul>
            <Link className="btn" href={booking ? "/account/book/" : "/contact/"}>
              {booking ? "Book a caregiver" : "Ask about care"} <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </article>
        <article className="home-cg-card is-work">
          <Photo src="/images/practical-760.webp" alt="Caregiver trainees practise with a trainer." sizes="(min-width: 900px) 40vw, 100vw" />
          <div className="home-cg-body">
            <span className="home-cg-tag">
              <BriefcaseBusiness size={15} aria-hidden /> For caregivers
            </span>
            <h3>Work as a caregiver</h3>
            <ul>
              <li>
                <GraduationCap size={16} aria-hidden /> Train on a caregiver course in Butwal
              </li>
              <li>
                <BriefcaseBusiness size={16} aria-hidden /> Send your CV to our placement team
              </li>
              <li>
                <ShieldCheck size={16} aria-hidden /> Get guidance on care roles in Nepal and abroad
              </li>
            </ul>
            <Link className="btn outline" href="/job-placement/">
              Find caregiver work <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
