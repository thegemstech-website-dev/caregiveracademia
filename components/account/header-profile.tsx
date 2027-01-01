"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CalendarPlus,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  Wallet,
  KeyRound,
  LogIn,
  LogOut,
  UserRound,
} from "lucide-react";
import { logout } from "@/app/account/actions";
import { useSite } from "@/components/site";

type Me = { name: string; email: string } | null;

const links = [
  { href: "/account/", label: "My Profile", icon: UserRound },
  { href: "/account/bookings/", label: "My Bookings", icon: ClipboardList },
  { href: "/account/book/", label: "Book a Service", icon: CalendarPlus },
  { href: "/account/courses/", label: "My Courses", icon: GraduationCap },
  { href: "/account/billing/", label: "Billing", icon: Wallet },
  { href: "/account/password/", label: "Change Password", icon: KeyRound },
];

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("") || "?";

/** Signed out: a "Sign in" pill. Signed in: the customer's avatar and menu. */
export function HeaderProfile({ mobile, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  const header = useSite().shared?.["header"];
  const [me, setMe] = useState<Me | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Re-check on every page change, so signing in or out shows straight away.
  useEffect(() => {
    let live = true;
    fetch("/api/account/me/", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Me) => live && setMe(d))
      .catch(() => live && setMe(null));
    return () => {
      live = false;
      setOpen(false);
    };
  }, [path]);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  // Wording from the CMS spot "Site details · Header": bullets 2-4.
  const [, signIn = "", signInHint = "", logoutLabel = ""] = header?.list ?? [];
  if (me === undefined) return <span className={mobile ? "hp-drawer hp-wait" : "hp hp-wait"} aria-hidden />;

  if (!me) {
    return (
      <Link
        href={"/account/login/?next=" + encodeURIComponent(path)}
        className={mobile ? "hp-drawer hp-signin" : "hp hp-signin"}
        onClick={onNavigate}
        title={signInHint}
      >
        <span className="hp-signin-icon" aria-hidden>
          <LogIn size={16} />
        </span>
        <span className="hp-signin-text">{signIn}</span>
      </Link>
    );
  }

  const menu = (
    <>
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="hp-item"
          aria-current={path === href || path + "/" === href ? "page" : undefined}
          onClick={() => {
            setOpen(false);
            onNavigate?.();
          }}
        >
          <Icon size={17} aria-hidden />
          {label}
        </Link>
      ))}
      <form action={logout}>
        <button type="submit" className="hp-item hp-logout">
          <LogOut size={17} aria-hidden />
          {logoutLabel}
        </button>
      </form>
    </>
  );

  if (mobile) {
    return (
      <div className="hp-drawer hp-card">
        <div className="hp-who">
          <span className="hp-avatar" aria-hidden>
            {initials(me.name)}
          </span>
          <span>
            <strong>{me.name}</strong>
            <small>{me.email}</small>
          </span>
        </div>
        <div className="hp-list">{menu}</div>
      </div>
    );
  }

  return (
    <div className="hp" ref={box}>
      <button
        type="button"
        className="hp-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={"Account menu for " + me.name}
        title={me.name}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="hp-avatar" aria-hidden>
          {initials(me.name)}
        </span>
        <span className="hp-name">{me.name.split(" ")[0]}</span>
        <ChevronDown size={15} className="hp-chev" aria-hidden />
      </button>
      {open && (
        <div className="hp-menu" role="menu">
          <div className="hp-who">
            <span className="hp-avatar" aria-hidden>
              {initials(me.name)}
            </span>
            <span>
              <strong>{me.name}</strong>
              <small>{me.email}</small>
            </span>
          </div>
          <div className="hp-list">{menu}</div>
        </div>
      )}
    </div>
  );
}
