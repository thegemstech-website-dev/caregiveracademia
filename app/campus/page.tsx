import {
  ArrowRight,
  CalendarCheck,
  Clock3,
  MapPin,
  Navigation,
  Phone,
} from "lucide-react";
import { Label, SweepTitle, Action, Sequence } from "@/components/ui";
import { OpenNow } from "@/components/open-now";
import { Photo } from "@/components/photo";
import { More, Rich } from "@/components/rich";
import { getSite } from "@/lib/content";
import { counselling } from "@/lib/courses";
import { need, pageMeta } from "@/lib/meta";
import { items, lead } from "@/lib/rich";
import { tel } from "@/lib/site";
import { PageExtras } from "@/components/extras";

export const generateMetadata = () => pageMeta("campus");

const moments = [
  { src: "/images/practical-760.webp", label: "Practical classes" },
  { src: "/images/simulation-760.webp", label: "Care simulation" },
  { src: "/images/language-760.webp", label: "Language lessons" },
];

export default async function Campus() {
  const [page, { branch }] = await Promise.all([need("campus"), getSite()]);
  const [visit, ...more] = page.sections;
  const [road, area, ...town] = branch.address.split(/\s*,\s*/);
  const map =
    "https://www.google.com/maps?q=" +
    encodeURIComponent(branch.name + ", " + branch.address) +
    "&output=embed";
  return (
    <>
      <section className="campus-hero">
        <div className="wrap campus-hero-grid">
          <div>
            <Label>Campus visit</Label>
            <h1>
              <SweepTitle>{page.title}</SweepTitle>
            </h1>
            <div className="fee-lead">
              <Rich nodes={page.lead} />
            </div>
            <div className="campus-actions">
              <Action href={branch.map} className="btn">
                <Navigation size={18} />
                Get directions
              </Action>
              <Action
                href={counselling(undefined, "Campus visit")}
                className="course-ask"
              >
                <CalendarCheck size={17} />
                Arrange a visit
              </Action>
            </div>
          </div>
          <address className="campus-card">
            <span className="campus-card-pin">
              <MapPin size={24} aria-hidden />
            </span>
            <small>{branch.name}</small>
            <h2>
              {road}
              <br />
              {area}
            </h2>
            <p>{town.join(", ")}</p>
            <ul>
              <li>
                <Clock3 size={17} aria-hidden />
                <span>
                  {branch.hours} · Nepal time
                  <br />
                  {branch.closed}
                </span>
              </li>
              <li>
                <Phone size={17} aria-hidden />
                <Action href={tel(branch.admissions)}>{branch.admissions}</Action>
              </li>
            </ul>
            <OpenNow />
          </address>
        </div>
      </section>

      <section className="wrap campus-moments" aria-label="Inside the campus">
        {moments.map((m) => (
          <figure key={m.src}>
            <Photo src={m.src} alt={m.label} sizes="(min-width: 900px) 33vw, 90vw" />
            <figcaption>{m.label}</figcaption>
          </figure>
        ))}
      </section>

      <section className="wrap campus-map-band">
        <div className="campus-map">
          <iframe
            title={"Map showing " + branch.name}
            src={map}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
        <div className="campus-map-copy">
          <Label>Finding us</Label>
          <h2>On Mahadev Path in Kalikanagar</h2>
          <p>{branch.address}</p>
          <Action href={branch.map} className="admission-pill">
            <Navigation size={16} />
            Open in Google Maps
            <ArrowRight size={16} />
          </Action>
        </div>
      </section>

      {visit && (
        <section className="wrap section two-col campus-visit">
          <div>
            <Label>Before you travel</Label>
            <h2>{visit.title}</h2>
            <Rich nodes={lead(visit.body)} />
            <Action href={tel(branch.admissions)} className="admission-pill is-green">
              <Phone size={16} />
              {branch.admissions}
            </Action>
          </div>
          <Sequence items={items(visit.body)} />
        </section>
      )}
      <More sections={more} />
      <PageExtras slug="campus" />
    </>
  );
}
