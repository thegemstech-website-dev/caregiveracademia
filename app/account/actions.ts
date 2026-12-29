"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/account/api";
import { endSession, requireCustomer, startSession } from "@/lib/account/session";
import {
  durationUnits,
  scheduleTypes,
  type Booking,
  type CourseApplication,
  type Customer,
} from "@/lib/account/types";

/** What a form shows after a failed try: a message and the values to keep. */
export type FormState = { error?: string; ok?: string; values?: Record<string, string> };

const field = (form: FormData, name: string, max = 300) =>
  String(form.get(name) ?? "").trim().slice(0, max);
const keep = (form: FormData, names: string[]) =>
  Object.fromEntries(names.map((n) => [n, field(form, n, 1000)]));
const problem = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
/** Only send people on to pages inside the account area. */
const safeNext = (value: string) =>
  /^\/account\/[\w\-/]*(\?[\w=&%\-]*)?$/.test(value) && !value.includes("//") ? value : "/account/";
const emailOk = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const values = keep(form, ["name", "email", "phone"]);
  const password = field(form, "password", 200);
  if (!values.name || !emailOk(values.email))
    return { error: "Enter your name and a valid email address.", values };
  if (password.length < 8) return { error: "Choose a password of at least 8 characters.", values };
  if (password !== field(form, "confirm", 200)) return { error: "The two passwords do not match.", values };
  let session: { token: string };
  try {
    // Only these fields are sent. A role is never sent: the CMS always makes a Customer.
    session = await api<{ token: string }>("/customers/register", {
      method: "POST",
      body: { name: values.name, email: values.email.toLowerCase(), phone: values.phone, password },
    });
  } catch (error) {
    return { error: problem(error), values };
  }
  await startSession(session.token);
  redirect(safeNext(field(form, "next")));
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const values = keep(form, ["email"]);
  const password = field(form, "password", 200);
  if (!emailOk(values.email) || !password) return { error: "Enter your email and password.", values };
  let session: { token: string };
  try {
    session = await api<{ token: string }>("/customers/login", {
      method: "POST",
      body: { email: values.email.toLowerCase(), password },
    });
  } catch (error) {
    return { error: problem(error), values };
  }
  await startSession(session.token);
  redirect(safeNext(field(form, "next")));
}

export async function logout() {
  await endSession();
  redirect("/account/login/?signedout=1");
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const { token } = await requireCustomer();
  const values = keep(form, ["name", "phone", "address"]);
  if (!values.name) return { error: "Your name is required.", values };
  try {
    await api<Customer>("/customers/me", { method: "PUT", token, body: values });
  } catch (error) {
    return { error: problem(error), values };
  }
  revalidatePath("/account/");
  return { ok: "Your profile is saved.", values };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const { token } = await requireCustomer("/account/password/");
  const currentPassword = field(form, "current", 200);
  const newPassword = field(form, "password", 200);
  if (!currentPassword) return { error: "Enter your current password." };
  if (newPassword.length < 8) return { error: "Choose a new password of at least 8 characters." };
  if (newPassword !== field(form, "confirm", 200)) return { error: "The two new passwords do not match." };
  try {
    await api("/customers/me/password", { method: "POST", token, body: { currentPassword, newPassword } });
  } catch (error) {
    return { error: problem(error) };
  }
  return { ok: "Your password is changed." };
}

const bookingFields = [
  "service", "scheduleType", "startDate", "duration", "durationUnit",
  "patientName", "patientAge", "patientGender", "condition",
  "addressLine", "city", "district", "contactPhone", "notes",
];

export async function createBooking(_: FormState, form: FormData): Promise<FormState> {
  const { token } = await requireCustomer("/account/book/");
  const v = keep(form, bookingFields);
  const duration = Number(v.duration);
  const today = new Date().toISOString().slice(0, 10);
  const errors = [
    !v.service && "Choose a service.",
    !scheduleTypes.some((t) => t.value === v.scheduleType) && "Choose a schedule type.",
    (!/^\d{4}-\d{2}-\d{2}$/.test(v.startDate) || v.startDate < today) && "Choose a start date from today on.",
    (!Number.isInteger(duration) || duration < 1 || duration > 365) && "Enter a duration from 1 to 365.",
    !durationUnits.some((u) => u.value === v.durationUnit) && "Choose hours, days, weeks or months.",
    !v.patientName && "Enter the patient's name.",
    (!v.addressLine || !v.city) && "Enter the address where care is needed.",
  ].filter(Boolean);
  if (errors.length) return { error: errors.join(" "), values: v };
  let booking: Booking;
  try {
    // The customer is never named here: the CMS takes it from the token.
    booking = await api<Booking>("/customers/me/bookings", {
      method: "POST",
      token,
      body: {
        service: v.service,
        scheduleType: v.scheduleType,
        startDate: v.startDate,
        duration,
        durationUnit: v.durationUnit,
        patient: { name: v.patientName, age: v.patientAge, gender: v.patientGender, condition: v.condition },
        address: { line: v.addressLine, city: v.city, district: v.district, phone: v.contactPhone },
        notes: v.notes,
      },
    });
  } catch (error) {
    return { error: problem(error), values: v };
  }
  revalidatePath("/account/bookings/");
  redirect("/account/bookings/" + encodeURIComponent(booking.number) + "/?new=1");
}

export async function cancelBooking(_: FormState, form: FormData): Promise<FormState> {
  const number = field(form, "number", 40);
  const { token } = await requireCustomer("/account/bookings/");
  if (!/^[\w-]{1,40}$/.test(number)) return { error: "Booking not found." };
  try {
    // The CMS only cancels this customer's own booking, and only while it is pending.
    await api("/customers/me/bookings/" + encodeURIComponent(number) + "/cancel", { method: "POST", token });
  } catch (error) {
    return { error: problem(error) };
  }
  revalidatePath("/account/bookings/");
  return { ok: "Your booking is cancelled." };
}

/** Apply for a course. The CMS makes the signed-in account an applicant (a Student) for it. */
export async function applyCourse(_: FormState, form: FormData): Promise<FormState> {
  const v = keep(form, ["course", "preferredStart", "message"]);
  const here = "/account/apply/" + (v.course ? "?course=" + encodeURIComponent(v.course) : "");
  const { token } = await requireCustomer(here);
  if (!/^[\w-]{1,160}$/.test(v.course)) return { error: "Choose a course.", values: v };
  let application: CourseApplication;
  try {
    // Name, email and phone come from the account on the CMS side, never from this form.
    application = await api<CourseApplication>("/customers/me/courses", {
      method: "POST",
      token,
      body: { course: v.course, preferredStart: v.preferredStart.slice(0, 80), message: v.message.slice(0, 1000) },
    });
  } catch (error) {
    return { error: problem(error), values: v };
  }
  revalidatePath("/account/courses/");
  redirect("/account/courses/?applied=" + encodeURIComponent(application.number));
}

/** Withdraw this account's own application, only while it is still waiting. */
export async function withdrawCourse(_: FormState, form: FormData): Promise<FormState> {
  const id = field(form, "id", 12);
  const { token } = await requireCustomer("/account/courses/");
  if (!/^\d{1,12}$/.test(id)) return { error: "Application not found." };
  try {
    await api("/customers/me/courses/" + id + "/withdraw", { method: "POST", token });
  } catch (error) {
    return { error: problem(error) };
  }
  revalidatePath("/account/courses/");
  return { ok: "Your application is withdrawn." };
}
