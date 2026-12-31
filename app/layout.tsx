import "./globals.css";
import type { ReactNode } from "react";
import { preconnect } from "react-dom";
import Link from "next/link";
import {
  ArrowUp,
  Clock,
  Headset,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
} from "lucide-react";
import { Header, MobileActions } from "@/components/navigation";
import { Action } from "@/components/ui";
import { Rich } from "@/components/rich";
import { SiteProvider } from "@/components/site";
import { getSpots } from "@/lib/copy";
import { OpenNow } from "@/components/open-now";
import { getSiteData } from "@/lib/content";
import { readHours, schemaHours } from "@/lib/hours";
import { type FooterBlock, type FooterLink, type SiteData } from "@/lib/site";
import type { Metadata } from "next";
import { origin } from "@/lib/meta";
import { getSeo } from "@/lib/seo";

const photos = "https://res.cloudinary.com";

/** Icon for a captioned footer link, from its caption or address. */
function footIcon(l: FooterLink) {
  const c = (l.caption || "").toLowerCase();
  if (l.path.startsWith("mailto:") || c.includes("mail")) return <Mail size={17} />;
  if (/support|help/.test(c)) return <Headset size={17} />;
  if (l.path.startsWith("tel:") || /phone|call|admission/.test(c)) return <Phone size={17} />;
  if (/hour|time|open/.test(c)) return <Clock size={17} />;
  return <MapPin size={17} />;
}
/** An email address may break after the @; " · " starts a new line. */
function soft(text: string) {
  const lines = text.split(" · ");
  if (lines.length > 1)
    return lines.map((line, i) => (
      <span key={i} className="foot-line">
        {line}
      </span>
    ));
  const at = text.indexOf("@");
  return at < 0 ? text : (
    <>
      {text.slice(0, at)}@<wbr />
      {text.slice(at + 1)}
    </>
  );
}
function FootBlock({ block, first, tag }: { block: FooterBlock; first: boolean; tag?: string }) {
  switch (block.kind) {
    case "logo":
      return (
        <div className="foot-brand">
          <Link href="/" className="brand" aria-label={block.alt + " home"}>
            <img src={block.src} width={1470} height={420} alt={block.alt} />
            {tag ? <span>{tag}</span> : null}
          </Link>
          {first && <OpenNow />}
        </div>
      );
    case "title":
      return <h3>{block.text}</h3>;
    case "text":
      return <p className="foot-text">{block.text}</p>;
    case "rich":
      return (
        <div className="foot-text">
          <Rich nodes={block.nodes} />
        </div>
      );
    case "social":
      return (
        <div className="foot-social">
          {block.links.map((l) => (
            <Action key={l.path + l.name} href={l.path} className="foot-pill">
              {l.name}
            </Action>
          ))}
        </div>
      );
    case "links": {
      const { heading, links } = block;
      // "Caption: value" links are contact rows with an icon.
      if (links.every((l) => l.caption))
        return (
          <div className="foot-info">
            {heading && <h3>{heading}</h3>}
            {links.map((l) => {
              const inner = (
                <>
                  <span className="foot-chip" aria-hidden>
                    {footIcon(l)}
                  </span>
                  <span className={l.path.startsWith("mailto:") ? "mail" : undefined}>
                    <small>{l.caption}</small>
                    {soft(l.name)}
                  </span>
                </>
              );
              return l.path ? (
                <Action key={l.caption + l.name} href={l.path} className="foot-contact">
                  {inner}
                </Action>
              ) : (
                <p key={l.caption + l.name} className="foot-row">
                  {inner}
                </p>
              );
            })}
          </div>
        );
      // A single link without a heading is a button, such as Get directions.
      if (!heading && links.length === 1 && links[0].path)
        return (
          <Action href={links[0].path} className="foot-pill">
            {/maps|goo\.gl|share\.google/.test(links[0].path) ? (
              <Navigation size={16} aria-hidden />
            ) : null}
            {links[0].name}
          </Action>
        );
      return (
        <div>
          {heading && <h3>{heading}</h3>}
          <ul className="foot-links">
            {links.map((l) => (
              <li key={l.path + l.name}>
                {l.path ? (
                  <Action href={l.path} className="">
                    {l.name}
                  </Action>
                ) : (
                  l.name
                )}
              </li>
            ))}
          </ul>
        </div>
      );
    }
  }
}
function Footer({ data }: { data: SiteData }) {
  const { footer, legal } = data;
  const { invite, columns, bottom, credit } = footer;
  return (
    <footer>
      <div className="foot-glow" aria-hidden />
      <div className="wrap">
        {invite && (
          <div className="foot-invite">
            <div>
              {invite.eyebrow && <p className="foot-eyebrow">{invite.eyebrow}</p>}
              <h2>{invite.title}</h2>
              {invite.text && <p>{invite.text}</p>}
            </div>
            {invite.actions.length > 0 && (
              <div className="foot-invite-actions">
                {invite.actions.map((a, i) =>
                  a.path.startsWith("tel:") ? (
                    <a key={a.path} className="btn ghost" href={a.path}>
                      <Phone size={17} />
                      {a.name}
                    </a>
                  ) : (
                    <Action key={a.path + a.name} className={i ? "btn ghost" : "btn"} href={a.path}>
                      {i === 0 && <MessageCircle size={18} />}
                      {a.name}
                    </Action>
                  ),
                )}
              </div>
            )}
          </div>
        )}
        <div className="foot-grid">
          {columns.map((col, i) => (
            <div key={i} className={col.some((b) => b.kind === "logo") ? "foot-about" : undefined}>
              {col.map((b, n) => (
                <FootBlock key={n} block={b} first={n === 0} tag={data.shared?.["header"]?.title} />
              ))}
            </div>
          ))}
        </div>
        <div className="credits">
          <div className="foot-bottom">
            {credit && <span>{credit}</span>}
            {bottom.map((b, n) =>
              b.kind === "links" ? (
                <p key={n} className="foot-partner">
                  {b.heading && <span>{b.heading}</span>}
                  {b.links.map((l) =>
                    l.path ? (
                      <Action key={l.path + l.name} href={l.path}>
                        {l.name}
                      </Action>
                    ) : (
                      <strong key={l.name}>{l.name}</strong>
                    ),
                  )}
                </p>
              ) : (
                <FootBlock key={n} block={b} first={false} />
              ),
            )}
          </div>
          <div className="foot-legal">
            {legal.map((l) => (
              <Action key={l.path} href={l.path} className="">
                {l.name}
              </Action>
            ))}
            <a className="foot-top" href="#top" aria-label="Back to top">
              <ArrowUp size={20} strokeWidth={2.4} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
/** Defaults for every page; each page sets its own title, description and canonical link. */
export async function generateMetadata(): Promise<Metadata> {
  const [{ branch }, seo] = await Promise.all([getSiteData(), getSeo()]);
  return {
    metadataBase: new URL(origin),
    applicationName: branch.name,
    ...(seo.metaDescription && { description: seo.metaDescription }),
    verification: {
      ...(seo.googleSiteVerification && { google: seo.googleSiteVerification }),
      ...(seo.bingSiteVerification && { other: { "msvalidate.01": seo.bingSiteVerification } }),
    },
    formatDetection: { telephone: false },
  };
}
export default async function Layout({ children }: { children: ReactNode }) {
  const [site0, seo, shared] = await Promise.all([getSiteData(), getSeo(), getSpots("site-details")]);
  const data = { ...site0, shared };
  // Course photos come from another address. Open that connection early.
  if (data.courses.some((c) => c.image.startsWith(photos))) preconnect(photos);
  const { branch } = data;
  const week = readHours(branch.hours);
  const org = {
    "@type": ["EducationalOrganization", "LocalBusiness"],
    "@id": origin + "/#institute",
    name: seo.organizationName || branch.name,
    ...((seo.aiSummary || seo.metaDescription) && { description: seo.aiSummary || seo.metaDescription }),
    url: origin,
    logo: branch.logo.startsWith("/") ? origin + branch.logo : branch.logo,
    image: origin + "/cover.jpg",
    telephone: branch.admissions,
    email: branch.email,
    hasMap: branch.map,
    address: {
      "@type": "PostalAddress",
      streetAddress: branch.address
        .split(/\s*,\s*/)
        .slice(0, 2)
        .join(", "),
      addressLocality: "Butwal",
      addressRegion: "Lumbini",
      addressCountry: "NP",
    },
    ...(week && { openingHours: schemaHours(week) }),
    areaServed: [
      { "@type": "City", name: "Butwal" },
      { "@type": "AdministrativeArea", name: "Rupandehi" },
      { "@type": "Country", name: "Nepal" },
    ],
    ...(seo.sameAs.length && { sameAs: seo.sameAs }),
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: branch.admissions,
        contactType: "Admissions",
        areaServed: "NP",
      },
      {
        "@type": "ContactPoint",
        telephone: branch.support,
        contactType: "Student support",
        areaServed: "NP",
      },
    ],
  };
  const site = {
    "@type": "WebSite",
    "@id": origin + "/#website",
    url: origin,
    name: branch.name,
    publisher: { "@id": origin + "/#institute" },
    inLanguage: "en",
  };
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body id="top">
        <a href="#main" className="skip">
          Skip to content
        </a>
        <SiteProvider data={data}>
          <Header />
          <main id="main">{children}</main>
          <MobileActions />
          <Footer data={data} />
        </SiteProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({ "@context": "https://schema.org", "@graph": [org, site] }).replace(/</g, "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
