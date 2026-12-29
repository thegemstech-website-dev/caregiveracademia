import { ApplyForm } from "@/components/account/course-forms";
import { requireCustomer } from "@/lib/account/session";
import { getSite } from "@/lib/content";
import { price } from "@/lib/courses";

export const metadata = { title: "Apply for a Course" };
type Props = { searchParams: Promise<{ course?: string }> };

export default async function Page({ searchParams }: Props) {
  const { course } = await searchParams;
  const slug = course && /^[\w-]{1,160}$/.test(course) ? course : undefined;
  await requireCustomer("/account/apply/" + (slug ? "?course=" + encodeURIComponent(slug) : ""));
  const { courses } = await getSite();
  const list = courses.map((c) => ({ slug: c.slug, title: c.title, hours: c.hours, fee: price(c) }));
  return (
    <div className="acct-panel">
      <h1>Apply for a Course</h1>
      <p className="acct-lede">
        Your name, email and phone come from your profile. Admissions will call you to confirm your place,
        batch and fee.
      </p>
      <ApplyForm courses={list} initial={list.some((c) => c.slug === slug) ? slug : undefined} />
    </div>
  );
}
