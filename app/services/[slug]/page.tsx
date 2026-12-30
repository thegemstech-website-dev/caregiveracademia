import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BadgeCheck, ShieldCheck, Wallet } from "lucide-react";
import { Label, SweepTitle } from "@/components/ui";
import { Photo } from "@/components/photo";
import { getService } from "@/lib/account/session";
import { priceText } from "@/lib/account/types";
import { meta, origin, absolute } from "@/lib/meta";
import { JsonLd, breadcrumbs, provider } from "@/components/json-ld";
import type { Service, ServiceCategory } from "@/lib/account/types";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

/** The CMS post's SEO description, or a plain sentence about the service and where it is given. */
const summary = (s: Service, c: ServiceCategory) =>
  s.seoDesc ||
  (s.description.length >= 90
    ? s.description
    : [
        s.description,
        `${s.name} at home in Butwal, Nepal, from our ${c.name.toLowerCase()} team.`,
        s.clinical ? "Given by licensed nursing staff." : "",
        "Book online and we confirm and assign a caregiver.",
      ]
        .filter(Boolean)
        .join(" "));

export async function generateMetadata({ params }: Props) {
  const found = await getService((await params).slug);
  if (!found) return {};
  const { service: s, category: c } = found;
  return meta("/services/" + s.slug, s.seoTitle || s.name + " in Butwal", summary(s, c), s.image || undefined, {
    modified: s.updatedAt,
  });
}

export default async function Page({ params }: Props) {
  const found = await getService((await params).slug);
  if (!found) notFound();
  const { service: s, category: c } = found;
  const others = c.services.filter((x) => x.slug !== s.slug).slice(0, 6);
  const url = origin + "/services/" + s.slug + "/";
  const structured = [
    {
      "@type": "Service",
      "@id": url + "#service",
      name: s.name,
      ...(s.nameNe && { alternateName: s.nameNe }),
      serviceType: c.name,
      description: summary(s, c),
      url,
      ...(s.image && { image: absolute(s.image) }),
      provider,
      areaServed: [
        { "@type": "City", name: "Butwal" },
        { "@type": "Country", name: "Nepal" },
      ],
      ...(s.price != null && {
        offers: { "@type": "Offer", price: s.price, priceCurrency: "NPR", url },
      }),
    },
    breadcrumbs([
      { name: "Care services", path: "/services" },
      { name: s.name, path: "/services/" + s.slug },
    ]),
  ];
  return (
    <>
      <JsonLd data={structured} />
      <section className="cms-hero svc-hero">
        <div className="wrap cms-hero-grid">
          <div>
            <Label>{c.name}</Label>
            <h1>
              <SweepTitle>{s.name}</SweepTitle>
            </h1>
            {s.nameNe && (
              <p className="svc-ne is-big" lang="ne">
                {s.nameNe}
              </p>
            )}
            {s.description && <p className="cms-hero-lede">{s.description}</p>}
            <ul className="about-facts">
              <li>
                <Wallet size={16} aria-hidden />
                {priceText(s.price)}
              </li>
              {s.qualification && (
                <li>
                  <BadgeCheck size={16} aria-hidden />
                  {s.qualification}
                </li>
              )}
              {s.clinical && (
                <li>
                  <ShieldCheck size={16} aria-hidden />
                  Given by licensed staff
                </li>
              )}
            </ul>
            <div className="job-actions">
              <Link href={"/account/book/?service=" + encodeURIComponent(s.slug)} className="btn">
                Book this service
                <span className="btn-go" aria-hidden>
                  <ArrowRight size={16} />
                </span>
              </Link>
              <Link href="/services/" className="course-ask">
                All services
              </Link>
            </div>
          </div>
          {s.image && (
            <div className="cms-hero-photo">
              <Photo src={s.image} alt="" priority />
            </div>
          )}
        </div>
      </section>
      {others.length > 0 && (
        <section className="wrap section svc-page">
          <Label>More in {c.name}</Label>
          <ul className="svc-cards">
            {others.map((o) => (
              <li key={o.slug} className="svc-card">
                <h3>
                  <Link href={"/services/" + o.slug + "/"} className="svc-card-link">
                    {o.name}
                  </Link>
                </h3>
                <div className="svc-foot">
                  <span className="svc-price">{priceText(o.price)}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
