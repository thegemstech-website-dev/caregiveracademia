import { Suspense } from "react";
import { ClipboardCheck, MapPin, MessagesSquare } from "lucide-react";
import { Label } from "@/components/ui";
import { Photo } from "@/components/photo";
import { Admission, AdmissionForm } from "@/components/enquiry";
import { More, Rich } from "@/components/rich";
import { need, pageMeta } from "@/lib/meta";
import { getForm } from "@/lib/blocks";
import { PageExtras } from "@/components/extras";
export const generateMetadata = () =>
  pageMeta("admissions", "/images/students-760.webp");
export default async function Page() {
  const [page, form] = await Promise.all([
    need("admissions"),
    getForm("course-application"),
  ]);
  const [options, portal, ...more] = page.sections;
  return (
    <>
      <section className="admission-hero">
        <div className="wrap admission-hero-grid">
          <div>
            <Label>Admissions</Label>
            <h1>{page.title}</h1>
            <div className="fee-lead">
              <Rich nodes={page.lead} />
            </div>
            <ul className="about-facts">
              <li>
                <ClipboardCheck size={16} aria-hidden />
                Three simple steps
              </li>
              <li>
                <MessagesSquare size={16} aria-hidden />
                Free counselling
              </li>
              <li>
                <MapPin size={16} aria-hidden />
                Kalikanagar, Butwal
              </li>
            </ul>
          </div>
          <div className="admission-hero-photo" aria-hidden>
            <Photo src="/images/students-760.webp" alt="" priority sizes="(min-width: 900px) 40vw, 90vw" />
            <ol className="admission-hero-steps">
              <li>
                <span>1</span>Choose a course
              </li>
              <li>
                <span>2</span>Talk it through
              </li>
              <li>
                <span>3</span>Apply on the portal
              </li>
            </ol>
          </div>
        </div>
      </section>
      <Suspense fallback={<AdmissionForm options={options} portal={portal} form={form} />}>
        <Admission options={options} portal={portal} form={form} />
      </Suspense>
      <More sections={more} />
      <PageExtras slug="admissions" />
    </>
  );
}
