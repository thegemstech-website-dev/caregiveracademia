import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, ApiError } from "../account/api";
import type { AdminBooking, Caregiver, StaffMember } from "./types";

/**
 * Admins sign in with their Gems CMS account (the same email and password as
 * the CMS). The CMS token stays in this httpOnly cookie, and every request
 * asks the CMS again who it belongs to.
 */
export const adminCookie = "admin_session";
const cmsApi = (process.env.NEXT_PUBLIC_CMS_API_URL || "https://api.thegemstech.com/api").replace(/\/$/, "");
const websiteId = Number(process.env.NEXT_PUBLIC_CMS_WEBSITE_ID);

export type AdminUser = { id: number; name: string; email: string };
type CmsUser = AdminUser & { websites?: { websiteId: number }[] };

async function cms<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, ...rest } = init;
  const res = await fetch(cmsApi + path, {
    ...rest,
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(rest.body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: "Bearer " + token }),
    },
    signal: AbortSignal.timeout(15000),
  });
  const json = (await res.json().catch(() => ({}))) as { data?: T; message?: string };
  if (!res.ok) throw new ApiError(res.status, json.message || "The CMS said no (" + res.status + ").");
  return json.data as T;
}
const belongs = (u: CmsUser | undefined) =>
  !!u && (u.websites || []).some((w) => Number(w.websiteId) === websiteId);

/** Signs in with the CMS. Only users of this website get in. */
export async function cmsSignIn(email: string, password: string) {
  const data = await cms<{ token?: string; user?: CmsUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  const token = data?.token;
  if (!token) throw new ApiError(401, "Email or password is not correct.");
  const me = await cms<{ user?: CmsUser } & CmsUser>("/auth/me", { token });
  if (!belongs(me.user ?? me)) throw new ApiError(403, "This account does not manage this website.");
  (await cookies()).set(adminCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}
export async function adminSignOut() {
  (await cookies()).delete(adminCookie);
}

export const currentAdmin = cache(async (): Promise<(AdminUser & { token: string }) | null> => {
  const token = (await cookies()).get(adminCookie)?.value;
  if (!token) return null;
  try {
    const me = await cms<{ user?: CmsUser } & CmsUser>("/auth/me", { token });
    const user = me.user ?? me;
    return belongs(user) ? { id: user.id, name: user.name, email: user.email, token } : null;
  } catch {
    return null;
  }
});
export async function requireAdmin(next = "/admin/bookings/") {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login/?next=" + encodeURIComponent(next));
  return admin;
}

export async function allBookings(q = "", status = "") {
  const { token } = await requireAdmin();
  const query = new URLSearchParams({ ...(q && { q }), ...(status && { status }) }).toString();
  return api<AdminBooking[]>("/admin/bookings" + (query ? "?" + query : ""), { token });
}
export async function oneBooking(number: string) {
  const { token } = await requireAdmin("/admin/bookings/" + number + "/");
  if (!/^[\w-]{1,40}$/.test(number)) return null;
  try {
    return await api<AdminBooking>("/admin/bookings/" + encodeURIComponent(number), { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/**
 * Who can be assigned: staff (with their licence status) and everyone who
 * sent a CV through the Job placement form in the CMS.
 */
export async function caregivers(): Promise<Caregiver[]> {
  const { token } = await requireAdmin();
  const [staff, cvs] = await Promise.all([
    api<StaffMember[]>("/admin/staff", { token }).catch(() => []),
    cvApplicants(token),
  ]);
  return [
    ...staff.map((s) => ({
      key: "staff-" + s.id,
      staffId: s.id,
      name: s.name,
      phone: s.phone || "",
      cvUrl: s.cvUrl || "",
      licenceVerified: s.licenceVerified,
      source: "Staff" as const,
    })),
    ...cvs,
  ];
}
async function cvApplicants(token: string): Promise<Caregiver[]> {
  try {
    const forms = await cms<{ id: number; slug?: string }[] | { data?: { id: number; slug?: string }[] }>(
      "/website/" + websiteId + "/custom-form",
      { token },
    );
    const list = Array.isArray(forms) ? forms : forms.data || [];
    const form = list.find((f) => f.slug === "job-placement-application");
    if (!form) return [];
    const subs = await cms<{ id: number; createdAt: string; data: Record<string, string> }[]>(
      "/custom-form/" + form.id + "/submission",
      { token },
    );
    return (Array.isArray(subs) ? subs : [])
      .filter((s) => s.data?.name && /^https:\/\//.test(s.data?.cv || ""))
      .map((s) => ({
        key: "cv-" + s.id,
        staffId: null,
        name: s.data.name,
        phone: s.data.phone || "",
        cvUrl: s.data.cv,
        licenceVerified: false,
        source: "CV" as const,
        note: [s.data.course, s.data.destination].filter(Boolean).join(" · "),
      }));
  } catch {
    return [];
  }
}
