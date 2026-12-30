import { BookOpen, Columns2, Globe2, HeartHandshake } from "lucide-react";
import { Label } from "@/components/ui";
import Directory from "@/components/directory";
import { More, Rich } from "@/components/rich";
import { getSite } from "@/lib/content";
import { abroad } from "@/lib/courses";
import { need, pageMeta } from "@/lib/meta";
import { PageExtras } from "@/components/extras";
import { getText, vars } from "@/lib/copy";
export const generateMetadata = () =>
  pageMeta("courses", "/images/practical-760.webp");
export default async function Page() {
  const [page, { courses }, t] = await Promise.all([
    need("courses"),
    getSite(),
    getText("courses"),
  ]);
  const hero = t("hero");
  const away = courses.filter((c) => c.group === abroad).length;
  const n = {
    courses: String(courses.length),
    general: String(courses.length - away),
    abroad: String(away),
  };
  const icons = [BookOpen, HeartHandshake, Globe2, Columns2];
  return (
    <>
      <section className="courses-hero">
        <div className="wrap courses-hero-inner">
          {hero.title && <Label>{hero.title}</Label>}
          <h1>{page.title}</h1>
          <div className="fee-lead">
            <Rich nodes={page.lead} />
          </div>
          {hero.list.length > 0 && (
            <ul className="about-facts">
              {hero.list.map((f, i) => {
                const Icon = icons[i] ?? BookOpen;
                return (
                  <li key={f}>
                    <Icon size={16} aria-hidden />
                    {vars(f, n)}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
      <Directory
        text={{
          toolbar: t("toolbar"),
          help: t("course help card"),
          tip: t("compare card"),
          none: t("no results"),
          note: t("fee note"),
          tray: t("compare tray"),
          dialog: t("compare dialog"),
        }}
      />
      <More sections={page.sections} />
      <PageExtras slug="courses" shows={["courses"]} />
    </>
  );
}
