import { BookOpen, Columns2, Globe2, HeartHandshake } from "lucide-react";
import { Label } from "@/components/ui";
import Directory from "@/components/directory";
import { More, Rich } from "@/components/rich";
import { getSite } from "@/lib/content";
import { abroad } from "@/lib/courses";
import { need, pageMeta } from "@/lib/meta";
import { PageExtras } from "@/components/extras";
export const generateMetadata = () =>
  pageMeta("courses", "/images/practical-760.webp");
export default async function Page() {
  const [page, { courses }] = await Promise.all([need("courses"), getSite()]);
  const away = courses.filter((c) => c.group === abroad).length;
  return (
    <>
      <section className="courses-hero">
        <div className="wrap courses-hero-inner">
          <Label>Courses</Label>
          <h1>{page.title}</h1>
          <div className="fee-lead">
            <Rich nodes={page.lead} />
          </div>
          <ul className="about-facts">
            <li>
              <BookOpen size={16} aria-hidden />
              {courses.length} courses
            </li>
            <li>
              <HeartHandshake size={16} aria-hidden />
              {courses.length - away} caregiving skills
            </li>
            <li>
              <Globe2 size={16} aria-hidden />
              {away} for a destination
            </li>
            <li>
              <Columns2 size={16} aria-hidden />
              Compare up to three
            </li>
          </ul>
        </div>
      </section>
      <Directory />
      <More sections={page.sections} />
      <PageExtras slug="courses" shows={["courses"]} />
    </>
  );
}
