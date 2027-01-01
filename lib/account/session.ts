import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api, ApiError } from "./api";
import type { Billing, Booking, CourseApplication, Customer } from "./types";

/**
 * The customer's CMS token lives only in this cookie. It is httpOnly, so no
 * script in the browser can read it, and every request checks it with the
 * CMS again: the CMS decides who the customer is, never the browser.
 */
export const sessionCookie = "customer_session";
const week = 60 * 60 * 24 * 7;

export async function startSession(token: string) {
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: week,
  });
}
export async function endSession() {
  (await cookies()).delete(sessionCookie);
}
const token = async () => (await cookies()).get(sessionCookie)?.value;

/** The signed-in customer, or null. Checked with the CMS once per request. */
export const currentCustomer = cache(async (): Promise<Customer | null> => {
  const t = await token();
  if (!t) return null;
  try {
    return await api<Customer>("/customers/me", { token: t });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
});

/** The signed-in customer and token; anyone else goes to the sign-in page. */
export async function requireCustomer(next = "/account/") {
  const [customer, t] = await Promise.all([currentCustomer(), token()]);
  if (!customer || !t) redirect("/account/login/?next=" + encodeURIComponent(next));
  return { customer, token: t };
}

/** Only this customer's bookings: the CMS filters by the token's owner. */
export async function myBookings() {
  const { token: t } = await requireCustomer("/account/bookings/");
  return api<Booking[]>("/customers/me/bookings", { token: t });
}
/** One of this customer's bookings, or null if it is missing or someone else's. */
export async function myBooking(number: string) {
  const { token: t } = await requireCustomer("/account/bookings/");
  if (!/^[\w-]{1,40}$/.test(number)) return null;
  try {
    return await api<Booking>("/customers/me/bookings/" + encodeURIComponent(number), { token: t });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 403)) return null;
    throw error;
  }
}

/** Only this account's course applications and enrolments: the CMS filters by the token's owner. */
export async function myCourses() {
  const { token: t } = await requireCustomer("/account/courses/");
  return api<CourseApplication[]>("/customers/me/courses", { token: t });
}

/** Published services by category, from the CMS. Empty if none are set up yet. */
export { getServices, getService } from "../services";

/** This account's own bills and payments, for care and courses. Null while the CMS can't provide them. */
export async function myBilling() {
  const { token: t } = await requireCustomer("/account/billing/");
  try {
    return await api<Billing>("/customers/me/billing", { token: t });
  } catch (error) {
    if (error instanceof ApiError && [404, 501, 503].includes(error.status)) return null;
    throw error;
  }
}
