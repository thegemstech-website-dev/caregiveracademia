"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, EyeOff, LogOut } from "lucide-react";
import {
  cancelBooking,
  changePassword,
  login,
  logout,
  register,
  updateProfile,
  type FormState,
} from "@/app/account/actions";
import type { Customer } from "@/lib/account/types";

export function Field({
  name,
  label,
  type = "text",
  value,
  required,
  auto,
  wide,
  rows,
}: {
  name: string;
  label: string;
  type?: string;
  value?: string;
  required?: boolean;
  auto?: string;
  wide?: boolean;
  rows?: number;
}) {
  const id = "acct-" + name;
  return (
    <div className={"cms-form-field" + (wide ? " is-wide" : "")}>
      <label htmlFor={id}>
        {label}
        {required ? (
          <span className="cms-form-required" aria-hidden>
            *
          </span>
        ) : (
          <span className="cms-form-optional">optional</span>
        )}
      </label>
      {rows ? (
        <textarea id={id} name={name} rows={rows} defaultValue={value} />
      ) : type === "password" ? (
        <Secret id={id} name={name} required={required} auto={auto} />
      ) : (
        <input id={id} name={name} type={type} defaultValue={value} required={required} autoComplete={auto} />
      )}
    </div>
  );
}

/** A password box with an eye button that shows or hides what was typed. */
function Secret({
  id,
  name,
  required,
  auto,
}: {
  id: string;
  name: string;
  required?: boolean;
  auto?: string;
}) {
  const [shown, show] = useState(false);
  return (
    <div className="pw-field">
      <input
        id={id}
        name={name}
        type={shown ? "text" : "password"}
        required={required}
        autoComplete={auto}
        autoCapitalize="none"
        spellCheck={false}
      />
      <button
        type="button"
        className="pw-eye"
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        aria-controls={id}
        onClick={() => show((v) => !v)}
      >
        {shown ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
      </button>
    </div>
  );
}

export function Status({ state }: { state: FormState | { error?: string; ok?: string } }) {
  if (state.error)
    return (
      <p className="acct-alert is-error" role="alert">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p className="acct-alert is-ok" role="status">
        <CheckCircle2 size={18} aria-hidden />
        {state.ok}
      </p>
    );
  return null;
}

export function Submit({
  pending,
  children,
  disabled,
}: {
  pending: boolean;
  children: string;
  disabled?: boolean;
}) {
  return (
    <button className="btn" type="submit" disabled={pending || disabled}>
      {pending ? "Please wait…" : children}
      <span className="btn-go" aria-hidden>
        <ArrowRight size={16} />
      </span>
    </button>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, act, pending] = useActionState(login, {});
  return (
    <form action={act} className="cms-form acct-form">
      <Status state={state} />
      <input type="hidden" name="next" value={next} />
      <div className="cms-form-grid is-single">
        <Field name="email" label="Email" type="email" value={state.values?.email} required auto="email" />
        <Field name="password" label="Password" type="password" required auto="current-password" />
      </div>
      <div className="cms-form-foot">
        <Submit pending={pending}>Sign in</Submit>
      </div>
      <p className="acct-switch">
        New here? <Link href={"/account/register/?next=" + encodeURIComponent(next)}>Create an account</Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, act, pending] = useActionState(register, {});
  const v = state.values || {};
  return (
    <form action={act} className="cms-form acct-form">
      <Status state={state} />
      <input type="hidden" name="next" value={next} />
      <div className="cms-form-grid">
        <Field name="name" label="Full name" value={v.name} required auto="name" wide />
        <Field name="email" label="Email" type="email" value={v.email} required auto="email" />
        <Field name="phone" label="Phone" type="tel" value={v.phone} auto="tel" />
        <Field name="password" label="Password" type="password" required auto="new-password" />
        <Field name="confirm" label="Confirm password" type="password" required auto="new-password" />
      </div>
      <div className="cms-form-foot">
        <Submit pending={pending}>Create account</Submit>
      </div>
      <p className="acct-switch">
        Already registered? <Link href={"/account/login/?next=" + encodeURIComponent(next)}>Sign in</Link>
      </p>
    </form>
  );
}

export function ProfileForm({ customer }: { customer: Customer }) {
  const [state, act, pending] = useActionState(updateProfile, {});
  const v = state.values || { name: customer.name, phone: customer.phone, address: customer.address };
  return (
    <form action={act} className="cms-form acct-form">
      <Status state={state} />
      <div className="cms-form-grid">
        <Field name="name" label="Full name" value={v.name} required auto="name" />
        <div className="cms-form-field">
          <label htmlFor="acct-email">Email</label>
          <input id="acct-email" value={customer.email} readOnly disabled />
        </div>
        <Field name="phone" label="Phone" type="tel" value={v.phone} auto="tel" />
        <Field name="address" label="Address" value={v.address} auto="street-address" />
      </div>
      <div className="cms-form-foot">
        <Submit pending={pending}>Save profile</Submit>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, act, pending] = useActionState(changePassword, {});
  return (
    <form action={act} className="cms-form acct-form" key={state.ok}>
      <Status state={state} />
      <div className="cms-form-grid is-single">
        <Field name="current" label="Current password" type="password" required auto="current-password" />
        <Field name="password" label="New password" type="password" required auto="new-password" />
        <Field name="confirm" label="Confirm new password" type="password" required auto="new-password" />
      </div>
      <div className="cms-form-foot">
        <Submit pending={pending}>Change password</Submit>
      </div>
    </form>
  );
}

export function CancelBooking({ number }: { number: string }) {
  const [state, act, pending] = useActionState(cancelBooking, {});
  return (
    <form
      action={act}
      className="acct-cancel"
      onSubmit={(e) => {
        if (!confirm("Cancel booking " + number + "?")) e.preventDefault();
      }}
    >
      <input type="hidden" name="number" value={number} />
      <Status state={state} />
      {!state.ok && (
        <button type="submit" className="acct-danger" disabled={pending}>
          {pending ? "Cancelling…" : "Cancel this booking"}
        </button>
      )}
    </form>
  );
}

export function LogoutButton() {
  return (
    <form action={logout}>
      <button type="submit" className="acct-nav-link">
        <LogOut size={18} aria-hidden />
        Logout
      </button>
    </form>
  );
}
