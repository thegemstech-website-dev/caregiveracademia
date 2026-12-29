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
export const generateMetadata = () => pageMeta("home");
/** Sections in order: course finder, a practical class, fees, questions. */
export default async function Home() {
  const [page, { courses }, moments, phrases, areas] = await Promise.all([
    need("home"),
    getSite(),
    getMoments(),
    getPhrases(),
    getServices().catch(() => []),
  ]);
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
            <div className="place">
              <span className="place-icon">
                <MapPin aria-hidden size={15} />
              </span>
              Kalikanagar, Butwal
            </div>
            <h1>
              <SweepTitle>{page.title}</SweepTitle>
            </h1>
            <Rich nodes={withoutPhotos(page.lead)} />
            <div className="actions">
              <Action className="btn" href="/#match">
                Find my course <ArrowRight size={20} />
              </Action>
              <Action href="/fees">
                View fees <ArrowRight size={18} />
              </Action>
            </div>
            <OpenNow />
          </div>
          <Depth>
            <Photo
              src={image?.src || "/images/hero-1536.webp"}
              alt={image?.alt || ""}
              priority
              sizes="(min-width: 1300px) 655px, (min-width: 840px) 51vw, 96vw"
            />
            <p className="hero-badge">
              <span>
                <HeartHandshake aria-hidden size={20} />
              </span>
              <strong>Hands-on practice</strong>
              <small>Practical classes on campus</small>
            </p>
            <ul className="hero-facts">
              <li>
                <GraduationCap aria-hidden />
                <span>
                  <strong>
                    <Count value={courses.length} />
                  </strong>{" "}
                  courses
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
                    training hours
                  </span>
                </li>
              )}
              {lowest < Infinity && (
                <li>
                  <Wallet aria-hidden />
                  <span>
                    From{" "}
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
      <Pillars courses={courses.length} services={serviceCount} />
      <HomeServices areas={areas} />
      <Caregivers booking={serviceCount > 0} />
      <Matcher />
      {finder && <Finder title={finder.title} note={words(finder.body)} />}
      {practice && (
        <section className="sky home-practice">
          <div className="wrap section split">
            {practical && (
              <div className="practice-photo">
                <Photo {...practical} className="corner" />
                <p className="practice-badge">
                  <span>
                    <Users aria-hidden size={18} />
                  </span>
                  <strong>Guided by a trainer</strong>
                  <small>Learn it, try it, improve it</small>
                </p>
              </div>
            )}
            <div>
              <Label>How you’ll learn</Label>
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
          <h2>{costs?.title || "Compare training costs"}</h2>
          <Action href="/fees">
            View all course fees <ArrowRight size={18} />
          </Action>
        </div>
        <Rich nodes={costs?.body || []} />
        <FeeTable items={courses.slice(0, 3)} compact />
        <Action href="/contact?topic=Fees#counselling">
          Confirm current fee
        </Action>
      </section>
      {questions && (
        <section id="faq" className="wrap section two-col home-faq">
          <div>
            <Label>Before you enrol</Label>
            <h2>{questions.title}</h2>
            <Action href="/faq" className="link mt-5">
              All questions <ArrowRight size={18} />
            </Action>
            <div className="faq-help">
              <span className="faq-help-icon">
                <MessageCircle aria-hidden size={20} />
              </span>
              <div>
                <strong>Still have a question?</strong>
                <p>Our admissions team is happy to help, in person or by phone.</p>
                <Action href="/contact" className="link">
                  Talk to admissions <ArrowRight size={16} />
                </Action>
              </div>
            </div>
          </div>
          <Disclosures items={items(questions.body)} />
        </section>
      )}
      <More sections={more} />
      <PageExtras slug="home" shows={["courses"]} />
    </>
  );
}
