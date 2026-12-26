import { Rich } from "@/components/rich";
import { need, pageMeta } from "@/lib/meta";
import { items, slugify } from "@/lib/rich";
import Questions from "./questions";
import { PageExtras } from "@/components/extras";
export const generateMetadata = () =>
  pageMeta("faq", "/images/notebook-760.webp");
export default async function Page() {
  const page = await need("faq");
  const groups = page.sections
    .map((s) => ({
      category: s.title,
      rows: items(s.body).map((q) => ({ ...q, id: slugify(q.title) })),
    }))
    .filter((g) => g.rows.length);
  return (
    <>
      <Questions
        label="Student resources"
        title={page.title}
        lead={page.lead.length > 0 ? <Rich nodes={page.lead} /> : undefined}
        groups={groups}
      />
      <PageExtras slug="faq" />
    </>
  );
}
