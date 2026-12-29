import "server-only";
import { cmsSite } from "./cms-address";

export type Verification = {
  number: string;
  valid: boolean;
  studentName: string;
  courseName: string;
  courseHours: string;
  completedAt: string | null;
  issuedAt: string | null;
  organisationName: string;
  revokedAt: string | null;
};
export type VerifyResult =
  | { kind: "found"; data: Verification }
  | { kind: "missing" }
  | { kind: "unavailable" };

/**
 * Checks a certificate number with the CMS. Only what is printed on the
 * certificate comes back: never the student's contact details.
 * CERTIFICATE_API_URL can point at a local CMS while developing.
 */
export async function verifyCertificate(number: string): Promise<VerifyResult> {
  const base = process.env.CERTIFICATE_API_URL || cmsSite;
  if (!base) return { kind: "unavailable" };
  try {
    const res = await fetch(`${base}/certificates/verify/${encodeURIComponent(number)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) {
      const body = await res.json().catch(() => null);
      // A 404 from the verify route itself means "no such certificate"; a
      // bare 404 means the CMS doesn't offer verification yet.
      return body && body.success === false && /certificate/i.test(String(body.message))
        ? { kind: "missing" }
        : { kind: "unavailable" };
    }
    if (!res.ok) return { kind: "unavailable" };
    const body = await res.json();
    return body?.data ? { kind: "found", data: body.data } : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}
