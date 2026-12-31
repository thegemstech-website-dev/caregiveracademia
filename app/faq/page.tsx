import { Rich } from "@/components/rich";
import { need, pageMeta } from "@/lib/meta";
import { items, slugify, words } from "@/lib/rich";
import { JsonLd, breadcrumbs } from "@/components/json-ld";
import Questions from "./questions";
import { getText } from "@/lib/copy";
import { PageExtras } from "@/components/extras";
export const generateMetadata = () =>
  pageMeta("faq", "/images/notebook-760.webp");
export default async function Page() {
  const [page, t] = await Promise.all([need("faq"), getText("faq")]);
  const groups = page.sections
    .map((s) => ({
      category: s.title,
      rows: items(s.body).map((q) => ({ ...q, id: slugify(q.title) })),
    }))
    .filter((g) => g.rows.length);
  const structured = [
    {
      "@type": "FAQPage",
      mainEntity: groups.flatMap((g) =>
        g.rows.map((q) => ({
          "@type": "Question",
          name: q.title,
          acceptedAnswer: { "@type": "Answer", text: words(q.body) },
        })),
      ),
    },
    breadcrumbs([{ name: page.title, path: "/faq" }]),
  ];
  return (
    <>
      <JsonLd data={structured} />
      <Questions
        text={t("hero")}
        help={t("help card")}
        none={t("no results")}
        title={page.title}
        lead={page.lead.length > 0 ? <Rich nodes={page.lead} /> : undefined}
        groups={groups}
      />
      <PageExtras slug="faq" />
    </>
  );
}
