import Link from "next/link";
import { ArrowRight, HeartHandshake, ShieldCheck, Stethoscope } from "lucide-react";
import { Label, SweepTitle } from "@/components/ui";
import { getServices } from "@/lib/account/session";
import { priceText } from "@/lib/account/types";
import { meta, origin } from "@/lib/meta";
import { getPage } from "@/lib/content";
import { JsonLd, breadcrumbs } from "@/components/json-ld";

export const dynamic = "force-dynamic";
/** Title and description come from the "services" page in the CMS. */
export async function generateMetadata() {
  const page = await getPage("services").catch(() => undefined);
  return meta(
    "/services",
    page?.seoTitle || "Home care and elderly care services in Butwal",
    page?.seoDesc ||
      "Home care, home nursing, elderly care and patient attendant services in Butwal, Nepal. Book online and our team assigns a trained caregiver.",
  );
}

export default async function Page() {
  const categories = await getServices();
  const count = categories.reduce((n, c) => n + c.services.length, 0);
  const structured = [
    {
      "@type": "ItemList",
      name: "Care services",
      itemListElement: categories
        .flatMap((c) => c.services)
        .map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: origin + "/services/" + s.slug + "/" })),
    },
    breadcrumbs([{ name: "Care services", path: "/services" }]),
  ];
  return (
    <>
      <JsonLd data={structured} />
      <section className="cms-hero svc-hero">
        <div className="wrap cms-hero-grid">
          <div>
            <Label>Care at home</Label>
            <h1>
              <SweepTitle>Care services</SweepTitle>
            </h1>
            <p className="cms-hero-lede">
              Choose the care you need and book it online. Our team confirms every booking and assigns a
              suitable caregiver.
            </p>
            {count > 0 && (
              <ul className="about-facts">
                <li>
                  <HeartHandshake size={16} aria-hidden />
                  {count} services
                </li>
                <li>
                  <Stethoscope size={16} aria-hidden />
                  {categories.length} areas of care
                </li>
              </ul>
            )}
          </div>
          <div className="cms-hero-badge" aria-hidden>
            <span>
              <HeartHandshake size={46} strokeWidth={1.6} />
            </span>
          </div>
        </div>
      </section>
      <div className="wrap section svc-page">
        {categories.length ? (
          <>
            <nav className="svc-jump" aria-label="Areas of care">
              {categories.map((c) => (
                <a key={c.slug} href={"#" + c.slug}>
                  {c.name}
                </a>
              ))}
            </nav>
            {categories.map((c) => (
              <section key={c.slug} id={c.slug} className="svc-group">
                <h2>
                  {c.name}
                  {c.nameNe && <small lang="ne">{c.nameNe}</small>}
                </h2>
                <ul className="svc-cards">
                  {c.services.map((s) => (
                    <li key={s.slug} className="svc-card">
                      <h3>
                        <Link href={"/services/" + s.slug + "/"} className="svc-card-link">
                          {s.name}
                        </Link>
                      </h3>
                      {s.nameNe && (
                        <p className="svc-ne" lang="ne">
                          {s.nameNe}
                        </p>
                      )}
                      {s.description && <p className="svc-desc">{s.description}</p>}
                      <div className="svc-foot">
                        <span className="svc-price">{priceText(s.price)}</span>
                        {s.clinical && (
                          <span className="svc-clinical">
                            <ShieldCheck size={14} aria-hidden /> Licensed staff
                          </span>
                        )}
                      </div>
                      <Link
                        href={"/account/book/?service=" + encodeURIComponent(s.slug)}
                        className="svc-book"
                      >
                        Book <ArrowRight size={15} aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        ) : (
          <div className="cms-empty">
            <p>Our list of care services is on its way. Until then, our team is happy to help.</p>
            <Link href="/contact/">Contact us</Link>
          </div>
        )}
      </div>
    </>
  );
}
