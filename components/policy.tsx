import {
  ArrowRight,
  BookOpenText,
  Clock3,
  Headset,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { Action, Label, SweepTitle } from "@/components/ui";
import { Rich } from "@/components/rich";
import { getSite } from "@/lib/content";
import { need } from "@/lib/meta";
import { words } from "@/lib/rich";
import { tel } from "@/lib/site";

/** "1. Information We Collect" → number "1" and title "Information We Collect". */
const numbered = (title: string, i: number) => {
  const m = title.match(/^\s*(\d+)[.)]\s*(.+)$/);
  return m ? { n: m[1], text: m[2] } : { n: String(i + 1), text: title };
};

export async function Policy({ slug }: { slug: string }) {
  const [page, { branch }] = await Promise.all([need(slug), getSite()]);
  const terms = slug === "terms";
  const Icon = terms ? Scale : ShieldCheck;
  const total = words(page.lead).split(" ").length +
    page.sections.reduce((sum, s) => sum + words(s.body).split(" ").length, 0);
  const minutes = Math.max(1, Math.round(total / 200));
  const updated = words(page.lead).replace(/^last updated:?\s*/i, "");
  const sections = page.sections.map((s, i) => ({ ...s, ...numbered(s.title, i) }));

  return (
    <>
      <section className="policy-hero">
        <div className="wrap policy-hero-grid">
          <div>
            <Label>{terms ? "Your agreement" : "Your privacy"}</Label>
            <h1>
              <SweepTitle>{page.title}</SweepTitle>
            </h1>
            <ul className="about-facts">
              {updated && (
                <li>
                  <Clock3 size={16} aria-hidden />
                  Updated {updated}
                </li>
              )}
              <li>
                <Layers size={16} aria-hidden />
                {sections.length} sections
              </li>
              <li>
                <BookOpenText size={16} aria-hidden />
                {minutes} min read
              </li>
            </ul>
          </div>
          <div className="policy-badge" aria-hidden>
            <span>
              <Icon size={44} strokeWidth={1.6} />
            </span>
          </div>
        </div>
      </section>

      <div className="wrap section policy-layout">
        <nav className="policy-nav" aria-label="On this page">
          <strong>On this page</strong>
          <ol>
            {sections.map((s) => (
              <li key={s.id}>
                <a href={"#" + s.id}>
                  <span>{s.n}</span>
                  {s.text}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="policy-body">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="policy-card">
              <h2>
                <span className="policy-num">{s.n.padStart(2, "0")}</span>
                {s.text}
              </h2>
              <div className="policy-text">
                <Rich nodes={s.body} />
              </div>
            </section>
          ))}
          <aside className="policy-contact">
            <div className="policy-contact-head">
              <span aria-hidden>
                <MessageCircle size={22} />
              </span>
              <div>
                <h2>Questions about this {terms ? "agreement" : "policy"}?</h2>
                <p>Write or call us. We are happy to explain anything on this page.</p>
              </div>
            </div>
            <ul>
              <li>
                <Mail size={18} aria-hidden />
                <span>
                  <small>Email</small>
                  <a href={"mailto:" + branch.email}>{branch.email}</a>
                </span>
              </li>
              <li>
                <MessageCircle size={18} aria-hidden />
                <span>
                  <small>Hotline (Business WhatsApp)</small>
                  <a href={tel(branch.admissions)}>{branch.admissions}</a>
                </span>
              </li>
              <li>
                <Headset size={18} aria-hidden />
                <span>
                  <small>Student support</small>
                  <a href={tel(branch.support)}>{branch.support}</a>
                </span>
              </li>
              <li>
                <MapPin size={18} aria-hidden />
                <span>
                  <small>Campus</small>
                  {branch.address.replace(/Nepal$/, "Lumbini Province, Nepal")}
                </span>
              </li>
            </ul>
            <Action href="/contact" className="btn">
              Contact Butwal
              <span className="btn-go">
                <ArrowRight size={16} />
              </span>
            </Action>
          </aside>
        </article>
      </div>
    </>
  );
}
