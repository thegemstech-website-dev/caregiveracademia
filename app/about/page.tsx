import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react";
import { Trainer, Label } from "@/components/ui";
import { More, Rich } from "@/components/rich";
import { Photo } from "@/components/photo";
import { getSite, getTeamInCmsOrder } from "@/lib/content";
import { getText, vars } from "@/lib/copy";
import { need, pageMeta } from "@/lib/meta";
import { PageExtras } from "@/components/extras";

export const generateMetadata = async () =>
  pageMeta("about", (await getSite()).team[0]?.image);

const briefIcons = [MapPin, Award, BookOpen, Sparkles];

export default async function About() {
  const [page, { courses }, team, t] = await Promise.all([
    need("about"),
    getSite(),
    getTeamInCmsOrder(),
    getText("about"),
  ]);
  const hero = t("hero");
  const crew = t("team");
  const values = { courses: courses.length, team: team.length };
  const [mainPhoto, smallPhoto] = hero.photos;
  const brief = page.sections.slice(0, 2);
  const [first, ...people] = team;
  return (
    <>
      <section className="about-hero">
        <div className="wrap about-hero-grid">
          <div className="about-hero-copy">
            {hero.title ? <Label>{hero.title}</Label> : null}
            <h1>{page.title}</h1>
            <div className="about-lead">
              <Rich nodes={page.lead} />
            </div>
            {hero.list.length ? (
              <ul className="about-facts">
                {hero.list.map((fact, i) => {
                  const Icon = [MapPin, BookOpen, Users][i % 3];
                  return (
                    <li key={i}>
                      <Icon size={16} aria-hidden />
                      {vars(fact, values)}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
          {mainPhoto ? (
            <div className="about-collage">
              <Photo
                src={mainPhoto.src}
                alt={mainPhoto.alt}
                className="about-collage-main"
                sizes="(min-width: 900px) 40vw, 90vw"
                priority
              />
              {smallPhoto ? (
                <Photo src={smallPhoto.src} alt={smallPhoto.alt} className="about-collage-small" sizes="220px" />
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      <section className="about-team" id="people">
        <div className="wrap">
          <div className="about-team-head">
            {crew.title ? <Label>{crew.title}</Label> : null}
            {crew.heading ? <h2>{crew.heading}</h2> : null}
          </div>
          <div className="home-trainer about-lead-card">
            <Trainer full person={first} label={crew.tag} profile={crew.links[0]?.label} />
          </div>
          {people.length > 0 && (
            <div className="about-people">
              {people.map((p) => (
                <article key={p.slug} className="about-person">
                  <Photo src={p.image} alt={p.name} sizes="140px" />
                  <div>
                    <h3>
                      <Link href={"/posts/" + p.slug + "/"}>{p.name}</Link>
                    </h3>
                    {p.role && <span className="about-role">{p.role}</span>}
                    <Rich nodes={p.bio} />
                    {crew.links[0] ? (
                      <Link className="about-profile" href={"/posts/" + p.slug + "/"}>
                        {crew.links[0].label} <ArrowRight size={15} />
                      </Link>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {brief.length > 0 && (
        <section className="wrap about-brief">
          {brief.map((s, i) => {
            const Icon = briefIcons[i % briefIcons.length];
            return (
              <article key={s.id} className="about-brief-card">
                <span className="about-brief-icon">
                  <Icon size={20} aria-hidden />
                </span>
                <h2>{s.title}</h2>
                <Rich nodes={s.body} />
              </article>
            );
          })}
        </section>
      )}
      <More sections={page.sections.slice(2)} />
      <PageExtras slug="about" shows={["team"]} />
    </>
  );
}
