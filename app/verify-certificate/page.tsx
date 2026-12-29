import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  CalendarCheck,
  CircleAlert,
  Clock3,
  GraduationCap,
  Hash,
  Search,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import { Label } from "@/components/ui";
import { verifyCertificate, type Verification } from "@/lib/certificates";

export const metadata: Metadata = {
  title: "Verify a certificate",
  description: "Check that a certificate issued by our Butwal campus is genuine.",
  alternates: { canonical: "/verify-certificate/" },
};

const pretty = (iso: string | null) =>
  iso
    ? new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

function Details({ c }: { c: Verification }) {
  const rows = [
    { icon: GraduationCap, label: "Course", value: c.courseName + (c.courseHours ? ` · ${c.courseHours}` : "") },
    { icon: CalendarCheck, label: "Completed", value: pretty(c.completedAt) },
    { icon: Clock3, label: "Issued", value: pretty(c.issuedAt) },
    { icon: Hash, label: "Certificate number", value: c.number },
  ];
  return (
    <dl className="vc-rows">
      {rows.map(({ icon: Icon, label, value }) => (
        <div key={label}>
          <dt>
            <Icon size={16} aria-hidden />
            {label}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function VerifyCertificatePage({
  searchParams,
}: {
  searchParams: Promise<{ number?: string | string[] }>;
}) {
  const raw = (await searchParams).number;
  const number = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 40) ?? "";
  const valid = /^[\w-]{3,40}$/.test(number);
  const result = number && valid ? await verifyCertificate(number) : null;

  return (
    <section className="vc">
      <div className="wrap vc-grid">
        <div className="vc-copy">
          <Label>Certificates</Label>
          <h1>Verify a certificate</h1>
          <p>
            Enter the number printed on the certificate, or scan its QR code,
            to check that it was issued by our Butwal campus.
          </p>
          <ul className="vc-points">
            <li>
              <ShieldCheck size={18} aria-hidden /> Shows the name, course and dates printed on it
            </li>
            <li>
              <BadgeCheck size={18} aria-hidden /> Tells you if a certificate has been withdrawn
            </li>
          </ul>
        </div>

        <div className="vc-card">
          <form className="vc-form" action="/verify-certificate/" method="get">
            <label htmlFor="vc-number">Certificate number</label>
            <div className="vc-input">
              <Hash size={18} aria-hidden />
              <input
                id="vc-number"
                name="number"
                defaultValue={number}
                placeholder="e.g. NAC-2026-00001"
                autoComplete="off"
                spellCheck={false}
                required
              />
              <button type="submit" className="btn">
                <Search size={17} aria-hidden /> Check
              </button>
            </div>
          </form>

          {number && !valid && (
            <div className="vc-result vc-warn" role="status">
              <CircleAlert size={22} aria-hidden />
              <div>
                <strong>Check the number</strong>
                <p>Certificate numbers use letters, digits and dashes, like NAC-2026-00001.</p>
              </div>
            </div>
          )}

          {result?.kind === "found" && result.data.valid && (
            <div className="vc-result vc-ok" role="status">
              <div className="vc-result-head">
                <span className="vc-seal" aria-hidden>
                  <BadgeCheck size={26} />
                </span>
                <div>
                  <small>Genuine certificate</small>
                  <strong>{result.data.studentName}</strong>
                </div>
              </div>
              <Details c={result.data} />
              {result.data.organisationName && (
                <p className="vc-by">Issued by {result.data.organisationName}</p>
              )}
            </div>
          )}

          {result?.kind === "found" && !result.data.valid && (
            <div className="vc-result vc-bad" role="status">
              <div className="vc-result-head">
                <span className="vc-seal" aria-hidden>
                  <ShieldX size={26} />
                </span>
                <div>
                  <small>Not valid</small>
                  <strong>This certificate was withdrawn</strong>
                </div>
              </div>
              <p>
                Certificate {result.data.number} was withdrawn on {pretty(result.data.revokedAt)}. Please{" "}
                <Link href="/contact/">contact us</Link> if you have questions.
              </p>
            </div>
          )}

          {result?.kind === "missing" && (
            <div className="vc-result vc-warn" role="status">
              <CircleAlert size={22} aria-hidden />
              <div>
                <strong>No certificate found</strong>
                <p>
                  We have no certificate numbered {number}. Check it carefully, or{" "}
                  <Link href="/contact/">contact us</Link>.
                </p>
              </div>
            </div>
          )}

          {result?.kind === "unavailable" && (
            <div className="vc-result vc-warn" role="status">
              <CircleAlert size={22} aria-hidden />
              <div>
                <strong>We couldn&apos;t check right now</strong>
                <p>
                  Please try again in a few minutes, or <Link href="/contact/">contact us</Link>.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
