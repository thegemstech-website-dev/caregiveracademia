import { Action, Label, Intro } from "@/components/ui";
import { More, Rich } from "@/components/rich";
import { Photo } from "@/components/photo";
import { getGuides } from "@/lib/content";
import { need, pageMeta } from "@/lib/meta";
import { PageExtras } from "@/components/extras";
import { Empty } from "@/components/blocks";
export const generateMetadata = () =>
  pageMeta("guides", "/images/notebook-760.webp");
export default async function Page() {
  const [guides, page] = await Promise.all([getGuides(), need("guides")]);
  return (
    <>
      <Intro label="Resources" title={page.title}>
        <Rich nodes={page.lead} />
      </Intro>
      {!guides.length && (
        <div className="wrap section">
          <Empty>
            New student guides are on the way. Until then, our team is happy
            to answer your questions.
          </Empty>
        </div>
      )}
      {guides.map((g, i) => (
        <article className="wrap section split" key={g.slug}>
          <Photo src={g.image} priority={!i} alt="" className="corner" />
          <div>
            <Label>Student guide</Label>
            <h2>{g.title}</h2>
            <p className="lede">{g.excerpt}</p>
            <Action href={"/guides/" + g.slug} className="btn mt-7">
              Read the guide
            </Action>
          </div>
        </article>
      ))}
      <More sections={page.sections} />
      <PageExtras slug="guides" shows={["guides"]} />
    </>
  );
}
