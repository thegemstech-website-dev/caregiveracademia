import {
  ArrowRight,
  Clock3,
  GraduationCap,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Users,
  Wallet,
} from "lucide-react";
import { need, pageMeta } from "@/lib/meta";
import { getMoments, getPhrases } from "@/lib/activities";
import { getSite } from "@/lib/content";
import { items, photo, withoutPhotos, words } from "@/lib/rich";
import { More, Rich } from "@/components/rich";
import { Finder } from "@/components/finder";
import { Matcher } from "@/components/match";
import { Count, Depth } from "@/components/motion";
import { Moments } from "@/components/moments";
import { OpenNow } from "@/components/open-now";
import { Phrases } from "@/components/phrases";
import { Photo } from "@/components/photo";
import {
  Label,
  Action,
  SweepTitle,
  Sequence,
  FeeTable,
  Disclosures,
} from "@/components/ui";
import { PageExtras } from "@/components/extras";
import { Caregivers, HomeServices, Pillars } from "@/components/home-focus";
import { getServices } from "@/lib/services";
import { getText, part } from "@/lib/copy";
export const generateMetadata = () => pageMeta("home");
/** Sections in order: course finder, a practical class, fees, questions. */
export default async function Home() {
  const [page, { courses }, moments, phrases, areas, t, shared] = await Promise.all([
    need("home"),
    getSite(),
    getMoments(),
    getPhrases(),
    getServices().catch(() => []),
    getText("home"),
    getText("courses"),
  ]);
  const hero = t("hero");
  const badge = t("hero badge");
  const facts = t("hero facts");
  const learn = t("practical class");
  const learnBadge = t("practical class badge");
  const fees = t("fees");
  const faq = t("questions");
  const faqHelp = t("question help");
  const [findCourse, viewFees] = hero.links;
  const [factCourses, factHours, factFrom] = facts.list;
  const serviceCount = areas.reduce((n, a) => n + a.services.length, 0);
  const [finder, practice, costs, questions, ...more] = page.sections;
  const image = photo(page.lead);
  const practical = practice && photo(practice.body);
  const hours = courses.map((c) => c.hours).filter(Boolean);
  const lowest = Math.min(...courses.flatMap((c) => c.fee));
  return (
    <>
      <section className="paper home-hero" data-intro>
        <div className="wrap hero-grid">
          <div className="hero-copy">
            {hero.title ? (
              <div className="place">
                <span className="place-icon">
                  <MapPin aria-hidden size={15} />
                </span>
                {hero.title}
              </div>
            ) : null}
            <h1>
              <SweepTitle>{page.title}</SweepTitle>
            </h1>
            <Rich nodes={withoutPhotos(page.lead)} />
            <div className="actions">
              {findCourse ? (
                <Action className="btn" href={findCourse.href}>
                  {findCourse.label} <ArrowRight size={20} />
                </Action>
              ) : null}
              {viewFees ? (
                <Action href={viewFees.href}>
                  {viewFees.label} <ArrowRight size={18} />
                </Action>
              ) : null}
            </div>
            <OpenNow />
          </div>
          <Depth>
            {image ? (
              <Photo
                src={image.src}
                alt={image.alt}
                priority
                sizes="(min-width: 1300px) 655px, (min-width: 840px) 51vw, 96vw"
              />
            ) : null}
            {badge.title ? (
              <p className="hero-badge">
                <span>
                  <HeartHandshake aria-hidden size={20} />
                </span>
                <strong>{badge.title}</strong>
                {badge.text ? <small>{badge.text}</small> : null}
              </p>
            ) : null}
            <ul className="hero-facts">
              <li>
                <GraduationCap aria-hidden />
                <span>
                  <strong>
                    <Count value={courses.length} />
                  </strong>{" "}
                  {factCourses}
                </span>
              </li>
              {hours.length > 0 && (
                <li>
                  <Clock3 aria-hidden />
                  <span>
                    <strong>
                      <Count value={Math.min(...hours)} />–
                      <Count value={Math.max(...hours)} />
                    </strong>{" "}
                    {factHours}
                  </span>
                </li>
              )}
              {lowest < Infinity && (
                <li>
                  <Wallet aria-hidden />
                  <span>
                    {factFrom}{" "}
                    <strong>
                      NPR <Count value={lowest} />
                    </strong>
                  </span>
                </li>
              )}
            </ul>
          </Depth>
        </div>
      </section>
      <Pillars text={t("what we do")} courses={courses.length} services={serviceCount} />
      <HomeServices text={t("care services")} areas={areas} />
      <Caregivers text={t("caregivers")} />
      <Matcher
        wording={t("course matcher").items.map((q) => ({ title: q.title, options: part(q.title, q.body).list }))}
        note={t("course matcher").text}
      />
      {finder && (
        <Finder
          title={finder.title}
          note={words(finder.body)}
          text={t("course finder")}
          help={shared("course help card")}
        />
      )}
      {practice && (
        <section className="sky home-practice">
          <div className="wrap section split">
            {practical && (
              <div className="practice-photo">
                <Photo {...practical} className="corner" />
                {learnBadge.title ? (
                  <p className="practice-badge">
                    <span>
                      <Users aria-hidden size={18} />
                    </span>
                    <strong>{learnBadge.title}</strong>
                    {learnBadge.text ? <small>{learnBadge.text}</small> : null}
                  </p>
                ) : null}
              </div>
            )}
            <div>
              {learn.title ? <Label>{learn.title}</Label> : null}
              <h2>{practice.title}</h2>
              <Sequence items={items(practice.body)} />
            </div>
          </div>
        </section>
      )}
      {moments && <Moments {...moments} />}
      {phrases && (
        <section className="wrap section">
          <Phrases {...phrases} />
        </section>
      )}
      <section className="wrap section fees-home">
        <div className="section-head">
          <h2>{costs?.title}</h2>
          {fees.links[0] ? (
            <Action href={fees.links[0].href}>
              {fees.links[0].label} <ArrowRight size={18} />
            </Action>
          ) : null}
        </div>
        <Rich nodes={costs?.body || []} />
        <FeeTable items={courses.slice(0, 3)} compact />
        {fees.links[1] ? <Action href={fees.links[1].href}>{fees.links[1].label}</Action> : null}
      </section>
      {questions && (
        <section id="faq" className="wrap section two-col home-faq">
          <div>
            {faq.title ? <Label>{faq.title}</Label> : null}
            <h2>{questions.title}</h2>
            {faq.links.map((l) => (
              <Action key={l.href} href={l.href} className="link mt-5">
                {l.label} <ArrowRight size={18} />
              </Action>
            ))}
            {faqHelp.title ? (
              <div className="faq-help">
                <span className="faq-help-icon">
                  <MessageCircle aria-hidden size={20} />
                </span>
                <div>
                  <strong>{faqHelp.title}</strong>
                  {faqHelp.text ? <p>{faqHelp.text}</p> : null}
                  {faqHelp.links.map((l) => (
                    <Action key={l.href} href={l.href} className="link">
                      {l.label} <ArrowRight size={16} />
                    </Action>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          <Disclosures items={items(questions.body)} />
        </section>
      )}
      <More sections={more} />
      <PageExtras slug="home" shows={["courses"]} />
    </>
  );
}
