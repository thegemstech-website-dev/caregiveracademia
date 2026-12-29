"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/account/api";
import { adminSignOut, cmsSignIn, requireAdmin } from "@/lib/admin/session";
import { statuses } from "@/lib/account/types";

export type AdminState = { error?: string; ok?: string; values?: Record<string, string> };
const field = (form: FormData, name: string, max = 300) => String(form.get(name) ?? "").trim().slice(0, max);
const problem = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
const safeNext = (v: string) =>
  /^\/admin\/[\w\-/]*(\?[\w=&%\-]*)?$/.test(v) && !v.includes("//") ? v : "/admin/bookings/";
const numberOf = (form: FormData) => {
  const n = field(form, "number", 40);
  return /^[\w-]{1,40}$/.test(n) ? n : "";
};

export async function adminLogin(_: AdminState, form: FormData): Promise<AdminState> {
  const email = field(form, "email", 200).toLowerCase();
  const password = field(form, "password", 200);
  if (!email || !password) return { error: "Enter your CMS email and password.", values: { email } };
  try {
    await cmsSignIn(email, password);
  } catch (error) {
    return { error: problem(error), values: { email } };
  }
  redirect(safeNext(field(form, "next")));
}
export async function adminLogout() {
  await adminSignOut();
  redirect("/admin/login/?signedout=1");
}

async function post(form: FormData, action: string, body: unknown, done: string): Promise<AdminState> {
  const { token } = await requireAdmin();
  const number = numberOf(form);
  if (!number) return { error: "Unknown booking." };
  try {
    await api("/admin/bookings/" + number + "/" + action, { method: "POST", token, body });
  } catch (error) {
    return { error: problem(error) };
  }
  revalidatePath("/admin/bookings/" + number + "/");
  return { ok: done };
}
export async function setStatus(_: AdminState, form: FormData) {
  const status = field(form, "status", 20);
  if (!(status in statuses)) return { error: "Choose a status." };
  return post(form, "status", { status }, "Status updated.");
}
export async function assignCaregiver(_: AdminState, form: FormData) {
  const raw = field(form, "caregiver", 4000);
  let caregiver: Record<string, unknown>;
  try {
    caregiver = JSON.parse(raw);
  } catch {
    return { error: "Choose a caregiver." };
  }
  return post(
    form,
    "assign",
    {
      caregiver: {
        staffId: caregiver.staffId ?? null,
        name: String(caregiver.name ?? ""),
        phone: String(caregiver.phone ?? ""),
        cvUrl: String(caregiver.cvUrl ?? ""),
      },
    },
    "Caregiver assigned.",
  );
}
export async function addNote(_: AdminState, form: FormData) {
  return post(form, "notes", { note: field(form, "note", 1000) }, "Note saved.");
}
