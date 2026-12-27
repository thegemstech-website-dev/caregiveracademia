import {
  ArrowRight,
  BookOpen,
  Building2,
  FileCheck2,
  GraduationCap,
  Languages,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { Label, SweepTitle, Action } from "@/components/ui";
import { Photo } from "@/components/photo";
import { More, Rich } from "@/components/rich";
import { PageExtras } from "@/components/extras";
import { getSite } from "@/lib/content";
import { need, pageMeta } from "@/lib/meta";
import { items, lead, photo, withoutPhotos } from "@/lib/rich";

export const generateMetadata = () =>
  pageMeta("education-consultant", "/images/advice-760.webp");

const enquiry =
  "Hello National Aged Care and Research Consultant, could you tell me about education counselling and any separate fees for further study advice?";
/** Icons for the questions, in order; more questions reuse them. */
const questionIcons = [BookOpen, Languages, FileCheck2];

export default async function Page() {
  const [page, { whatsapp }] = await Promise.all([
    need("education-consultant"),
    getSite(),
  ]);
  // Sections in CMS order: the questions, the campus, the separate provider, then the rest.
  const [points, campus, provider, ...more] = page.sections;
  const questions = points ? items(points.body) : [];
  const image = photo(page.lead);
  return (
    <>
      <section className="job-hero edu-hero">
        <div className="wrap job-hero-grid">
          <div>
            <Label>Education counselling</Label>
            <h1>
              <SweepTitle>{page.title}</SweepTitle>
            </h1>
            <div className="fee-lead">
              <Rich nodes={withoutPhotos(page.lead)} />
            </div>
            <div className="job-actions">
              <Action href={whatsapp(enquiry)} className="btn">
                Ask about further study
                <span className="btn-go" aria-hidden>
                  <ArrowRight size={16} />
                </span>
              </Action>
              <Action href="/contact" className="course-ask">
                <MessageCircle size={17} />
                Talk to admissions
              </Action>
            </div>
            <ul className="about-facts">
              <li>
                <GraduationCap size={16} aria-hidden />
                Study planning
              </li>
              <li>
                <Languages size={16} aria-hidden />
                Language guidance
              </li>
              <li>
                <MapPin size={16} aria-hidden />
                Kalikanagar, Butwal
              </li>
            </ul>
          </div>
          {image && (
            <div className="job-hero-photo">
              <Photo priority {...image} />
              {questions.length > 0 && (
                <ol className="job-hero-steps" aria-label="Questions to bring">
                  {questions.map((q, i) => (
                    <li key={q.title}>
                      <span>{i + 1}</span>
                      {q.title}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      </section>

      {points && (
        <section className="wrap section edu-questions">
          <div className="edu-questions-head">
            <Label>Before a referral</Label>
            <h2>{points.title}</h2>
            <Rich nodes={lead(points.body)} />
          </div>
          <ol className="edu-question-list">
            {questions.map((q, i) => {
              const Icon = questionIcons[i % questionIcons.length];
              return (
                <li key={q.title}>
                  <div className="edu-question-top">
                    <span className="edu-question-icon" aria-hidden>
                      <Icon size={22} />
                    </span>
                    <span className="edu-question-num">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3>{q.title}</h3>
                  <Rich nodes={q.body} />
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {(campus || provider) && (
        <section className="job-band">
          <div className="wrap section job-cards">
            {[campus, provider].map(
              (s, i) =>
                s && (
                  <article key={s.id} className={i ? "job-card is-provider" : "job-card"}>
                    <div className="job-card-head">
                      <span className="job-card-icon" aria-hidden>
                        {i ? <Building2 size={22} /> : <GraduationCap size={22} />}
                      </span>
                      <div>
                        <small>{i ? "Separate provider" : "At the campus"}</small>
                        <h2>{s.title}</h2>
                      </div>
                    </div>
                    <Rich nodes={s.body} />
                  </article>
                ),
            )}
          </div>
        </section>
      )}

      <More sections={more} />

      <PageExtras slug="education-consultant" />
    </>
  );
}
