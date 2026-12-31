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
import { getText, phonesIn } from "@/lib/copy";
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
  const [page, { branch, ask }, form, t] = await Promise.all([
    need("contact"),
    getSite(),
    getPageForm("contact"),
    getText("contact"),
  ]);
  const [admissions, support, counsellor, ...more] = page.sections;
  const hero = t("hero");
  const badge = t("hero badge");
  const email = t("email card");
  const counsel = t("counselling");
  const formText = t("message form");
  // Phone numbers are call links in the CMS sections themselves.
  const admit = phonesIn(admissions?.body || []);
  const help = phonesIn(support?.body || []);
  return (
    <>
      <section className="contact-hero" data-intro>
        <div className="wrap contact-hero-grid">
          <div>
            {hero.title ? <Label>{hero.title}</Label> : null}
            <h1>{page.title}</h1>
            <div className="contact-lead">
              <Rich nodes={page.lead} />
            </div>
          </div>
          {hero.photo ? (
            <div className="contact-hero-photo">
              <Photo
                src={hero.photo.src}
                alt={hero.photo.alt}
                priority
                className="corner"
                sizes="(min-width: 900px) 520px, 92vw"
              />
              {badge.title ? (
                <a href="#counselling" className="contact-hero-badge">
                  <span>
                    <Sparkles size={18} aria-hidden />
                  </span>
                  <strong>{badge.title}</strong>
                  {badge.text ? <small>{badge.text}</small> : null}
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      <section className="wrap contact-ways" aria-label="Ways to reach us">
        <article className="contact-way">
          <span className="contact-way-icon">
            <Phone size={20} aria-hidden />
          </span>
          <h2>{admissions?.title}</h2>
          <Rich nodes={admit.rest} />
          <div className="contact-way-actions">
            {(admit.phones.length ? admit.phones : [{ label: branch.admissions, href: tel(branch.admissions) }]).map((p) => (
              <Action key={p.href} href={p.href} label={"Call admissions " + p.label} className="contact-pill">
                <Phone size={16} />
                {p.label}
              </Action>
            ))}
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
          <h2>{support?.title}</h2>
          <Rich nodes={help.rest} />
          <div className="contact-way-actions">
            {(help.phones.length ? help.phones : [{ label: branch.support, href: tel(branch.support) }]).map((p) => (
              <Action key={p.href} href={p.href} label={"Call student support " + p.label} className="contact-pill">
                <Phone size={16} />
                {p.label}
              </Action>
            ))}
          </div>
        </article>
        <article className="contact-way">
          <span className="contact-way-icon is-sky">
            <Mail size={20} aria-hidden />
          </span>
          <h2>{email.title}</h2>
          {email.text ? <p>{email.text}</p> : null}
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
            {counsel.title ? <Label>{counsel.title}</Label> : null}
            <h2>{counsellor?.title}</h2>
            <div className="mt-4">
              <Rich nodes={counsellor?.body || []} />
            </div>
            {counsel.list.length ? (
              <ul className="contact-steps">
                {counsel.list.map((step, i) => (
                  <li key={i}>
                    <span>{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ul>
            ) : null}
            {counsel.links.map((l) => (
              <Action key={l.href} href={l.href} className="link">
                {l.label} <ArrowRight size={16} />
              </Action>
            ))}
          </div>
          <div className="contact-form-card">
            {formText.title ? <h3>{formText.title}</h3> : null}
            {formText.text ? <p className="fine">{formText.text}</p> : null}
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
