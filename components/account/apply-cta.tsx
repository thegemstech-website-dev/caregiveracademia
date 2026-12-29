"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, LogIn, UserPlus } from "lucide-react";

/**
 * Course applications need an account: whoever applies becomes a student in the CMS.
 * Signed in, this goes straight to the form; signed out, to sign-in and back.
 */
export function ApplyCta({ course }: { course?: string }) {
  const [me, setMe] = useState<{ name: string } | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    fetch("/api/account/me/", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && setMe(d && d.name ? d : null))
      .catch(() => live && setMe(null));
    return () => {
      live = false;
    };
  }, []);
  const target = "/account/apply/" + (course ? "?course=" + encodeURIComponent(course) : "");
  const next = encodeURIComponent(target);
  return (
    <div className="apply-cta">
      <ul className="apply-cta-points">
        <li>
          <CheckCircle2 size={16} aria-hidden /> Apply in a minute with your account
        </li>
        <li>
          <CheckCircle2 size={16} aria-hidden /> Follow your application in My Courses
        </li>
        <li>
          <CheckCircle2 size={16} aria-hidden /> Your certificate appears there when you finish
        </li>
      </ul>
      <div className="apply-cta-actions">
        {me ? (
          <Link href={target} className="btn">
            Apply for this course
            <span className="btn-go" aria-hidden>
              <ArrowRight size={16} />
            </span>
          </Link>
        ) : (
          <>
            <Link href={"/account/login/?next=" + next} className="btn">
              <LogIn size={17} aria-hidden />
              Sign in to apply
            </Link>
            <Link href={"/account/register/?next=" + next} className="btn outline">
              <UserPlus size={17} aria-hidden />
              Create an account
            </Link>
          </>
        )}
      </div>
      {me && <p className="apply-cta-who">Applying as {me.name}.</p>}
    </div>
  );
}
