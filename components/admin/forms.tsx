"use client";
import { useActionState, useState } from "react";
import { LogOut, MessageCircle, ShieldCheck, FileText } from "lucide-react";
import {
  addNote,
  adminLogin,
  adminLogout,
  assignCaregiver,
  setStatus,
  type AdminState,
} from "@/app/admin/actions";
import { Field, Status, Submit } from "@/components/account/forms";
import { SearchSelect } from "@/components/cms-form";
import { statuses } from "@/lib/account/types";
import type { Caregiver } from "@/lib/admin/types";

export function AdminLoginForm({ next }: { next: string }) {
  const [state, act, pending] = useActionState<AdminState, FormData>(adminLogin, {});
  return (
    <form action={act} className="cms-form">
      <input type="hidden" name="next" value={next} />
      <div className="cms-form-grid">
        <Field name="email" label="CMS email" type="email" auto="email" value={state.values?.email} required wide />
        <Field name="password" label="Password" type="password" auto="current-password" required wide />
      </div>
      <Status state={state} />
      <div className="cms-form-foot">
        <Submit pending={pending}>Sign in</Submit>
      </div>
    </form>
  );
}

export function AdminLogout() {
  return (
    <form action={adminLogout}>
      <button className="acct-logout" type="submit">
        <LogOut size={17} aria-hidden /> Sign out
      </button>
    </form>
  );
}

export function StatusForm({ number, current }: { number: string; current: string }) {
  const [state, act, pending] = useActionState<AdminState, FormData>(setStatus, {});
  return (
    <form action={act} className="adm-inline">
      <input type="hidden" name="number" value={number} />
      <select id="adm-status" name="status" defaultValue={current} aria-label="Status">
        {Object.entries(statuses).map(([value, s]) => (
          <option key={value} value={value}>
            {s.label}
          </option>
        ))}
      </select>
      <Submit pending={pending}>Update</Submit>
      <Status state={state} />
    </form>
  );
}

export function AssignForm({
  number,
  clinical,
  people,
  current,
}: {
  number: string;
  clinical: boolean;
  people: Caregiver[];
  current?: string;
}) {
  const [state, act, pending] = useActionState<AdminState, FormData>(assignCaregiver, {});
  // Clinical services can only go to staff with a verified licence.
  const allowed = clinical ? people.filter((p) => p.licenceVerified) : people;
  const [key, setKey] = useState(allowed.find((p) => p.name === current)?.key || "");
  const chosen = allowed.find((p) => p.key === key);
  return (
    <form action={act} className="adm-assign">
      <input type="hidden" name="number" value={number} />
      <input type="hidden" name="caregiver" value={chosen ? JSON.stringify(chosen) : ""} />
      {clinical && (
        <p className="adm-note">
          <ShieldCheck size={16} aria-hidden /> Clinical service: only staff with a verified licence are listed.
        </p>
      )}
      <SearchSelect
        id="adm-caregiver"
        value={key}
        change={setKey}
        placeholder="Choose a caregiver"
        options={allowed.map((p) => ({
          value: p.key,
          label:
            p.name +
            (p.source === "CV" ? " · CV" : " · Staff") +
            (p.licenceVerified ? " · licence verified" : "") +
            (p.note ? " · " + p.note : ""),
        }))}
      />
      {chosen?.cvUrl && (
        <a className="adm-cv" href={chosen.cvUrl} target="_blank" rel="noreferrer">
          <FileText size={15} aria-hidden /> Open {chosen.name}&apos;s CV
        </a>
      )}
      <Status state={state} />
      <Submit pending={pending} disabled={!chosen}>
        Assign caregiver
      </Submit>
    </form>
  );
}

export function NoteForm({ number }: { number: string }) {
  const [state, act, pending] = useActionState<AdminState, FormData>(addNote, {});
  return (
    <form action={act} className="cms-form">
      <input type="hidden" name="number" value={number} />
      <div className="cms-form-grid">
        <Field name="note" label="Internal note (staff only)" rows={3} wide required />
      </div>
      <Status state={state} />
      <div className="cms-form-foot">
        <Submit pending={pending}>Save note</Submit>
      </div>
    </form>
  );
}

export function WhatsAppShare({ href, ready }: { href: string; ready: boolean }) {
  return (
    <a className={"btn adm-wa" + (ready ? "" : " is-muted")} href={href} target="_blank" rel="noreferrer">
      <MessageCircle size={17} aria-hidden />
      {ready ? "Share caregiver & CV on WhatsApp" : "Share booking on WhatsApp"}
    </a>
  );
}
