import { ApplyCta } from "@/components/account/apply-cta";
import { JsonLd, breadcrumbs } from "@/components/json-ld";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  Columns2,
  FileSignature,
  MessageCircle,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  abroad,
  comparison,
  counselling,
  detail,
  price,
  time,
} from "@/lib/courses";
import { getPhrases } from "@/lib/activities";
import { getCourse, getSite } from "@/lib/content";
import { getCmsPost } from "@/lib/blocks";
import { TermLinks } from "@/components/blocks";
import { items, lead, photo, withoutPhotos } from "@/lib/rich";
import { Rich } from "@/components/rich";
import {
  Action,
  Disclosures,
  Breadcrumb,
  Label,
  CourseCard,
  Sequence,
  NextBatch,
} from "@/components/ui";
import { CoursePhoto } from "@/components/motion";
import { Photo } from "@/components/photo";
import { Phrases } from "@/components/phrases";
import { Share } from "@/components/share";
import { absolute, meta, origin } from "@/lib/meta";
type Props = { params: Promise<{ slug: string }> };
export async function generateStaticParams() {
  return (await getSite()).courses.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  const { year } = await getSite();
  const c = await getCourse((await params).slug);
  if (!c) notFound();
  return meta(
    detail(c),
    c.seoTitle || c.title + " in Butwal",
    c.seoDesc ||
      c.focus +
        " Explore " +
        (c.hours ? c.hours + " hours of training, " : "") +
        year +
        " fees, entry requirements and admission in Butwal.",
    c.image,
  );
}
export default async function Course({ params }: Props) {
  const { slug } = await params;
  const [site, phrases, c, cms] = await Promise.all([
    getSite(),
    getPhrases(),
    getCourse(slug),
    getCmsPost(slug),
  ]);
  const { ask, branch, year } = site;
  if (!c) notFound();
  // Three suggestions: the course's own picks first, then the rest in order.
  const related = [
    ...new Set([
      ...site.related(c),
      ...site.courses.filter((o) => o.slug !== c.slug),
    ]),
  ].slice(0, 3);
  const [other] = related;
  const inPairs = c.group === abroad;
  const triple = slug === "caregiving-level-iv";
  const language = phrases?.languages.filter((l) => l.course?.slug === slug);
  // The training section: a photo and text, the steps, then notes and links.
  const steps = c.training ? items(c.training.body) : [];
  const opening = c.training ? lead(c.training.body) : [];
  const picture = photo(opening);
  const caption = withoutPhotos(opening);
  const notes = steps.flatMap((s) => s.body.slice(1));
  const points = steps.map((s) => ({ ...s, body: s.body.slice(0, 1) }));
  const structured = {
    "@type": "Course",
    name: c.title,
    description: c.intro,
    url: origin + detail(c) + "/",
    image: absolute(c.image),
    provider: {
      "@type": "EducationalOrganization",
      name: branch.name,
      "@id": origin + "/#institute",
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "Onsite",
      ...(c.hours && { courseWorkload: "PT" + c.hours + "H" }),
      location: branch.address,
    },
    ...(c.fee.length > 0 && {
      offers: {
        "@type": "Offer",
        category: "Paid",
        price: Math.min(...c.fee),
        priceCurrency: "NPR",
        url: origin + detail(c) + "/",
      },
    }),
    inLanguage: "en",
  };
  return (
    <>
      <JsonLd
        data={[
          structured,
          breadcrumbs([
            { name: "Courses", path: "/courses" },
            { name: c.short || c.title, path: detail(c) },
          ]),
        ]}
      />
      <section className="course-hero">
        <div className="wrap">
          <Breadcrumb title={c.short} href="/courses" parent="Courses" />
          <div className="course-hero-grid" data-intro id="overview">
            <div className="course-hero-copy">
              <Label>{c.group}</Label>
              <h1>{c.title}</h1>
              <p className="lede">{c.intro}</p>
              <ul className="about-facts">
                {c.hours > 0 && (
                  <li>
                    <Clock3 size={16} aria-hidden />
                    {time(c)}
                  </li>
                )}
                <li>
                  <Wallet size={16} aria-hidden />
                  {price(c)}
                </li>
                <li>
                  <BadgeCheck size={16} aria-hidden />
                  Classes in Butwal
                </li>
              </ul>
              <div className="course-hero-actions">
                <a href="#apply" className="btn">
                  Apply now
                  <span className="btn-go">
                    <ArrowRight size={16} />
                  </span>
                </a>
                <Action href={ask(c)} className="course-ask">
                  <MessageCircle size={17} />
                  Ask on WhatsApp
                </Action>
                <Share title={c.title} text={c.intro} heading="Share this course" />
              </div>
              <TermLinks categories={[]} tags={cms?.tagTerms || []} />
            </div>
            <div className="course-hero-photo">
              <CoursePhoto slug={c.slug}>
                <Photo src={c.image} alt={c.alt} priority />
              </CoursePhoto>
              <div className="course-hero-badge">
                <span>
                  <Wallet size={18} aria-hidden />
                </span>
                <small>{year} published fee</small>
                <strong>{price(c)}</strong>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="wrap detail-layout">
        <aside className="summary-box course-summary">
          <div className="course-summary-fee">
            <small>{year} published fee</small>
            <strong>{price(c)}</strong>
            {c.hours > 0 && (
              <span>
                <Clock3 size={16} aria-hidden />
                {time(c)} of training
              </span>
            )}
          </div>
          <a href="#apply" className="btn">
            <FileSignature size={18} />
            Apply for this course
          </a>
          <Action href={ask(c)} className="course-ask">
            <MessageCircle size={17} />
            Ask about this course
          </Action>
          {other && (
            <Action href={comparison([c, other])} className="link">
              <Columns2 size={17} />
              Compare with {other.short}
            </Action>
          )}
          <div className="course-summary-share">
            <span>Know someone who’d like this?</span>
            <Share title={c.title} text={c.intro} heading="Share this course" />
          </div>
        </aside>
        <article className="reading course-reading">
          <nav className="jump" aria-label="Course sections">
            {["Overview", "Skills", "Training", "Fees", "FAQs", "Apply"].map((s) => (
              <a key={s} href={"#" + s.toLowerCase()}>
                {s}
              </a>
            ))}
          </nav>
          <section id="skills">
            <h2>What you’ll practise</h2>
            <p>{c.focus}</p>
            <Disclosures items={c.skills} first />
          </section>
          <section id="training">
            <h2>{c.training?.title || "How training works"}</h2>
            {picture && caption.length > 0 ? (
              <figure>
                <Photo {...picture} />
                <figcaption>
                  <Rich nodes={caption} />
                </figcaption>
              </figure>
            ) : picture ? (
              <Photo {...picture} />
            ) : (
              <Rich nodes={caption} />
            )}
            {inPairs || triple ? (
              <div className={"contexts " + (triple ? "triple" : "")}>
                {points.map(({ title, body }) => (
                  <div key={title}>
                    <h3>{title}</h3>
                    <Rich nodes={body} />
                  </div>
                ))}
              </div>
            ) : (
              <Sequence items={points} numbered={slug !== "cna"} />
            )}
            <Rich nodes={notes} />
          </section>
          {c.extras.map((s) => {
            const list = items(s.body);
            return (
              <section key={s.id} id={s.id}>
                <h2>{s.title}</h2>
                <Rich nodes={lead(s.body)} />
                {list.length > 0 && <Sequence items={list} />}
              </section>
            );
          })}
          {phrases && language && language.length > 0 && (
            <section>
              <Phrases {...phrases} languages={language} only />
            </section>
          )}
          <section>
            <h2>Entry requirements</h2>
            <Rich nodes={c.entry} />
            <Action href={counselling(c)}>
              Check eligibility with admissions
            </Action>
          </section>
          <section id="fees">
            <h2>Fees and class times</h2>
            <p>
              The {year} published fee is <strong>{price(c)}</strong>. Ask for a
              written breakdown of tuition, materials and any extras.{" "}
              {c.hours > 0 &&
                "The " + c.hours + " hours refer to training time. "}
              Your weekly timetable will depend on the batch.
            </p>
            <div className="actions">
              <Action href={ask(c, "Fees")}>Confirm current fee</Action>
              <NextBatch course={c} />
            </div>
          </section>
          <section id="faqs">
            <h2>Course questions</h2>
            <Disclosures items={c.faqs} />
          </section>
          <section id="apply" className="course-apply">
            <div className="course-apply-head">
              <span className="course-apply-icon">
                <FileSignature size={22} aria-hidden />
              </span>
              <div>
                <h2>Apply for this course</h2>
                <p>
                  Sign in or create an account to apply. Admissions will then
                  call you to confirm your place, batch and fee.
                </p>
              </div>
            </div>
            <ApplyCta course={c.slug} />
          </section>
        </article>
      </div>
      {related.length > 0 && (
        <section className="wrap related-courses">
          <div className="section-head">
            <div>
              <Label>Keep exploring</Label>
              <h2>You might also like</h2>
            </div>
            {other && (
              <Action href={comparison([c, other])} className="link compare-all">
                <Columns2 size={18} />
                Compare with {other.short}
              </Action>
            )}
          </div>
          <div className="cards">
            {related.map((r) => (
              <CourseCard key={r.slug} course={r} />
            ))}
            <aside className="finder-cta">
              <span className="finder-cta-icon">
                <Sparkles size={22} aria-hidden />
              </span>
              <h3>Not sure which fits?</h3>
              <p>Answer four quick questions and we’ll suggest a course for you.</p>
              <Action href="/#match" className="btn">
                Find my course
                <span className="btn-go">
                  <ArrowRight size={16} />
                </span>
              </Action>
            </aside>
          </div>
        </section>
      )}
    </>
  );
}
