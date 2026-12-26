import { Suspense } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  FileText,
  GraduationCap,
  MapPin,
  MessageCircle,
  SendHorizontal,
  ShieldCheck,
} from "lucide-react";
import { Label, SweepTitle, Action } from "@/components/ui";
import { CourseCards } from "@/components/course-cards";
import { Blocks } from "@/components/blocks";
import { Photo } from "@/components/photo";
import { Rich } from "@/components/rich";
import { CmsForm } from "@/components/cms-form";
import { getCourse, getSite } from "@/lib/content";
import { getExtras, getForm } from "@/lib/blocks";
import { need, pageMeta } from "@/lib/meta";
import { items, lead, list, photo, withoutPhotos } from "@/lib/rich";

export const generateMetadata = () => pageMeta("job-placement", "/images/students-760.webp");

const enquiry =
  "Hello National Aged Care and Research Consultant, could you tell me about career support after training?";

export default async function Page() {
  const [page, { whatsapp }, form, extras] = await Promise.all([
    need("job-placement"),
    getSite(),
    getForm("job-placement-application"),
    getExtras("job-placement"),
  ]);
  // A CMS list made only of courses (the "Work abroad" tag) is drawn with the
  // same course cards as the Courses page. Any other block keeps its own look.
  const lists = await Promise.all(
    extras.map(async (b) => {
      if (b.kind !== "posts" || !b.posts.length) return null;
      const courses = await Promise.all(b.posts.map((p) => getCourse(p.slug)));
      return courses.every(Boolean) ? { block: b, courses: courses.map((c) => c!) } : null;
    }),
  );
  const others = extras.filter((_, i) => !lists[i]);
  // Sections in CMS order: the steps, the campus, the separate provider, then the rest.
  const [points, campus, provider, ...more] = page.sections;
  const steps = points ? items(points.body) : [];
  const image = photo(page.lead);

  return (
    <>
      <section className="job-hero">
        <div className="wrap job-hero-grid">
          <div>
            <Label>Career support</Label>
            <h1>
              <SweepTitle>{page.title}</SweepTitle>
            </h1>
            <div className="fee-lead">
              <Rich nodes={withoutPhotos(page.lead)} />
            </div>
            <div className="job-actions">
              {form && (
                <a href="#apply" className="btn">
                  Send your CV
                  <span className="btn-go" aria-hidden>
                    <ArrowRight size={16} />
                  </span>
                </a>
              )}
              <Action href={whatsapp(enquiry)} className="course-ask">
                <MessageCircle size={17} />
                Ask on WhatsApp
              </Action>
            </div>
            <ul className="about-facts">
              <li>
                <Briefcase size={16} aria-hidden />
                Career guidance
              </li>
              <li>
                <FileText size={16} aria-hidden />
                Application preparation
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
              {steps.length > 0 && (
                <ol className="job-hero-steps" aria-label="Your next steps">
                  {steps.map((s, i) => (
                    <li key={s.title}>
                      <span>{i + 1}</span>
                      {s.title}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      </section>

      {points && (
        <section className="wrap section job-steps">
          <div className="job-steps-head">
            <Label>After your course</Label>
            <h2>{points.title}</h2>
            <Rich nodes={lead(points.body)} />
          </div>
          <ol className="job-step-list">
            {steps.map((s, i) => (
              <li key={s.title}>
                <span className="job-step-num">{String(i + 1).padStart(2, "0")}</span>
                <h3>{s.title}</h3>
                <Rich nodes={s.body} />
              </li>
            ))}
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

      <section id="apply" className="wrap section job-apply">
        <div className="job-apply-side">
          <Label>Send your CV</Label>
          <h2>Share your CV with our placement team</h2>
          <p>
            Upload your CV as a PDF and tell us where you would like to work. The team will
            review it and contact you about the next steps.
          </p>
          {more.map((s) => {
            const points = list(s.body);
            return (
              <div key={s.id} className="job-check">
                <div className="job-check-head">
                  <span aria-hidden>
                    <ShieldCheck size={20} />
                  </span>
                  <h3>{s.title}</h3>
                </div>
                {points.length ? (
                  <ul>
                    {points.map((p, i) => (
                      <li key={i}>
                        <Check size={15} aria-hidden />
                        <span>
                          <Rich nodes={p} />
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Rich nodes={s.body} />
                )}
              </div>
            );
          })}
        </div>
        <div className="job-form-card">
          <div className="job-form-head">
            <span aria-hidden>
              <SendHorizontal size={20} />
            </span>
            <div>
              <h3>Application form</h3>
              <p>Fields marked * are required.</p>
            </div>
          </div>
          {form ? (
            <Suspense fallback={null}>
              <CmsForm form={form} />
            </Suspense>
          ) : (
            <p className="job-form-off">
              The form is not available right now.{" "}
              <Action href={whatsapp(enquiry)} className="link">
                Send your details on WhatsApp
              </Action>{" "}
              instead.
            </p>
          )}
        </div>
      </section>

      {lists.map(
        (l) =>
          l && (
            <section key={l.block.id} className="wrap directory job-courses">
              <div className="section-head">
                <div>
                  <Label>Train for it</Label>
                  <h2>{l.block.label || "Courses"}</h2>
                </div>
                {l.block.more && (
                  <Action href={l.block.more.href} className="link compare-all">
                    {l.block.more.name}
                    <ArrowRight size={18} />
                  </Action>
                )}
              </div>
              <CourseCards courses={l.courses.slice(0, 3)} />
            </section>
          ),
      )}
      {others.length > 0 && (
        <section className="cms-extras">
          <div className="wrap section">
            <Blocks blocks={others} />
          </div>
        </section>
      )}
    </>
  );
}
