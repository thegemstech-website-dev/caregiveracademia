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
import { need, pageMeta } from "@/lib/meta";
import { PageExtras } from "@/components/extras";

export const generateMetadata = async () =>
  pageMeta("about", (await getSite()).team[0]?.image);

const briefIcons = [MapPin, Award, BookOpen, Sparkles];

export default async function About() {
  const [page, { courses }, team] = await Promise.all([
    need("about"),
    getSite(),
    getTeamInCmsOrder(),
  ]);
  const brief = page.sections.slice(0, 2);
  const [first, ...people] = team;
  return (
    <>
      <section className="about-hero">
        <div className="wrap about-hero-grid">
          <div className="about-hero-copy">
            <Label>About us</Label>
            <h1>{page.title}</h1>
            <div className="about-lead">
              <Rich nodes={page.lead} />
            </div>
            <ul className="about-facts">
              <li>
                <MapPin size={16} aria-hidden />
                Kalikanagar, Butwal
              </li>
              <li>
                <BookOpen size={16} aria-hidden />
                {courses.length} courses
              </li>
              {team.length > 0 && (
                <li>
                  <Users size={16} aria-hidden />
                  {team.length} people on the team
                </li>
              )}
            </ul>
          </div>
          <div className="about-collage" aria-hidden>
            <Photo
              src="/images/students-760.webp"
              alt=""
              className="about-collage-main"
              sizes="(min-width: 900px) 40vw, 90vw"
              priority
            />
            <Photo
              src="/images/practical-400.webp"
              alt=""
              className="about-collage-small"
              sizes="220px"
            />
          </div>
        </div>
      </section>

      <section className="about-team" id="people">
        <div className="wrap">
          <div className="about-team-head">
            <Label>Our team</Label>
            <h2>The people you will meet</h2>
          </div>
          <div className="home-trainer about-lead-card">
            <Trainer full person={first} />
          </div>
          {people.length > 0 && (
            <div className="about-people">
              {people.map((t) => (
                <article key={t.slug} className="about-person">
                  <Photo src={t.image} alt={t.name} sizes="140px" />
                  <div>
                    <h3>
                      <Link href={"/posts/" + t.slug + "/"}>{t.name}</Link>
                    </h3>
                    {t.role && <span className="about-role">{t.role}</span>}
                    <Rich nodes={t.bio} />
                    <Link
                      className="about-profile"
                      href={"/posts/" + t.slug + "/"}
                    >
                      View profile <ArrowRight size={15} />
                    </Link>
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
