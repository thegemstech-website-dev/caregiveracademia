import { Suspense } from "react";
import {
  ArrowRight,
  Headset,
  Mail,
  MessageCircle,
  Phone,
  Sparkles,
} from "lucide-react";
import { Label, Action } from "@/components/ui";
import { Enquiry, EnquiryForm } from "@/components/enquiry";
import { CmsForm } from "@/components/cms-form";
import { Photo } from "@/components/photo";
import { More, Rich } from "@/components/rich";
import { getSite } from "@/lib/content";
import { getPageForm } from "@/lib/blocks";
import { need, pageMeta } from "@/lib/meta";
import { tel } from "@/lib/site";
import { PageExtras } from "@/components/extras";
export const generateMetadata = () =>
  pageMeta("contact", "/images/advice-760.webp");
/**
 * Sections in order: admissions, student support, counselling. The enquiry
 * form is the form placed on the Contact page in the CMS.
 */
export default async function Page() {
  const [page, { branch, ask }, form] = await Promise.all([
    need("contact"),
    getSite(),
    getPageForm("contact"),
  ]);
  const [admissions, support, counsellor, ...more] = page.sections;
  return (
    <>
      <section className="contact-hero" data-intro>
        <div className="wrap contact-hero-grid">
          <div>
            <Label>Contact us</Label>
            <h1>{page.title}</h1>
            <div className="contact-lead">
              <Rich nodes={page.lead} />
            </div>
          </div>
          <div className="contact-hero-photo">
            <Photo
              src="/images/advice-760.webp"
              alt=""
              priority
              className="corner"
              sizes="(min-width: 900px) 520px, 92vw"
            />
            <a href="#counselling" className="contact-hero-badge">
              <span>
                <Sparkles size={18} aria-hidden />
              </span>
              <strong>Free counselling</strong>
              <small>Send us a message below</small>
            </a>
          </div>
        </div>
      </section>

      <section className="wrap contact-ways" aria-label="Ways to reach us">
        <article className="contact-way">
          <span className="contact-way-icon">
            <Phone size={20} aria-hidden />
          </span>
          <h2>{admissions?.title || "Admissions"}</h2>
          <Rich nodes={admissions?.body || []} />
          <div className="contact-way-actions">
            <Action href={tel(branch.admissions)} className="contact-pill">
              <Phone size={16} />
              {branch.admissions}
            </Action>
            <Action href={ask()} className="contact-pill is-green">
              <MessageCircle size={16} />
              WhatsApp
            </Action>
          </div>
        </article>
        <article className="contact-way" id="support">
          <span className="contact-way-icon is-green">
            <Headset size={20} aria-hidden />
          </span>
          <h2>{support?.title || "Current student support"}</h2>
          <Rich nodes={support?.body || []} />
          <div className="contact-way-actions">
            <Action
              href={tel(branch.support)}
              label={"Call current student support " + branch.support}
              className="contact-pill"
            >
              <Phone size={16} />
              {branch.support}
            </Action>
          </div>
        </article>
        <article className="contact-way">
          <span className="contact-way-icon is-sky">
            <Mail size={20} aria-hidden />
          </span>
          <h2>Email</h2>
          <p>Write to us any time. We reply during opening hours.</p>
          <div className="contact-way-actions">
            <Action href={"mailto:" + branch.email} className="contact-pill is-email">
              <Mail size={16} />
              {branch.email}
            </Action>
          </div>
        </article>
      </section>

      <section className="contact-counsel" id="counselling">
        <div className="wrap contact-counsel-grid">
          <div className="contact-counsel-copy">
            <Label>Free counselling</Label>
            <h2>{counsellor?.title || "Ask a counsellor"}</h2>
            <div className="mt-4">
              <Rich nodes={counsellor?.body || []} />
            </div>
            <ul className="contact-steps">
              <li>
                <span>1</span>Tell us a little about yourself.
              </li>
              <li>
                <span>2</span>Admissions calls or messages you back.
              </li>
              <li>
                <span>3</span>Pick a course that fits you.
              </li>
            </ul>
            <Action href="/courses" className="link">
              Browse courses first <ArrowRight size={16} />
            </Action>
          </div>
          <div className="contact-form-card">
            <h3>Send us a message</h3>
            <p className="fine">Fields marked * are needed.</p>
            {form ? (
              <Suspense fallback={null}>
                <CmsForm form={form} />
              </Suspense>
            ) : (
              <Suspense fallback={<EnquiryForm />}>
                <Enquiry />
              </Suspense>
            )}
          </div>
        </div>
      </section>

      <More sections={more} />
      <PageExtras slug="contact" skip={["form"]} />
    </>
  );
}
