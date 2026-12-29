import Link from "next/link";
import { Award, BookOpen, CalendarCheck2, GraduationCap } from "lucide-react";
import { WithdrawCourse } from "@/components/account/course-forms";
import { myCourses } from "@/lib/account/session";
import { studentStatus } from "@/lib/account/types";

export const metadata = { title: "My Courses" };
type Props = { searchParams: Promise<{ applied?: string }> };

const longDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";

/** The CMS may send 390 or "390 hours"; show it once either way. */
const hoursText = (h: number | string | null) =>
  h ? (/hour/i.test(String(h)) ? String(h) : Number(h).toLocaleString("en-IN") + " hours") + " · " : "";

export default async function Page({ searchParams }: Props) {
  const [{ applied }, courses] = await Promise.all([searchParams, myCourses()]);
  const fresh = courses.find((c) => c.number === applied);
  return (
    <div className="acct-panel">
      <div className="acct-head">
        <div>
          <h1>My Courses</h1>
          <p className="acct-lede">Your course applications, enrolments and certificates.</p>
        </div>
        <Link href="/account/apply/" className="btn">
          <GraduationCap size={17} aria-hidden />
          Apply for a Course
        </Link>
      </div>
      {fresh && (
        <p className="acct-alert is-ok" role="status">
          Application {fresh.number} for {fresh.course.name} is sent. Admissions will call you soon.
        </p>
      )}
      {courses.length ? (
        <ul className="acct-bookings acct-courses">
          {courses.map((c) => {
            const s = studentStatus(c.status);
            return (
              <li key={c.id}>
                <div className="acct-course">
                  <div className="acct-booking-top">
                    <span className="acct-number">{c.number}</span>
                    <span className={"acct-status is-" + s.tone}>{s.label}</span>
                  </div>
                  <strong>
                    <BookOpen size={17} aria-hidden /> {c.course.name}
                  </strong>
                  <span className="acct-meta">
                    {hoursText(c.course.hours)}
                    Applied {longDate(c.appliedAt)}
                    {c.preferredStart ? " · Start: " + c.preferredStart : ""}
                  </span>
                  {c.enrolledAt && (
                    <span className="acct-staff">
                      <CalendarCheck2 size={15} aria-hidden />
                      Enrolled {longDate(c.enrolledAt)}
                      {c.batch ? " · Batch " + c.batch : ""}
                    </span>
                  )}
                  {c.certificate ? (
                    <Link
                      className="acct-cert"
                      href={"/verify-certificate/?number=" + encodeURIComponent(c.certificate)}
                    >
                      <Award size={16} aria-hidden />
                      Certificate {c.certificate}
                    </Link>
                  ) : (
                    <span className="acct-note">{s.note}</span>
                  )}
                  {c.status === "APPLIED" && <WithdrawCourse id={c.id} course={c.course.name} />}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="cms-empty">
          <p>You have not applied for a course yet.</p>
          <Link href="/courses/">Explore courses</Link>
        </div>
      )}
    </div>
  );
}
