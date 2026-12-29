"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarPlus, ClipboardList, KeyRound, UserRound } from "lucide-react";
import { LogoutButton } from "./forms";

/** The only five things a customer can do. Nothing else of the CMS is reachable. */
const links = [
  { href: "/account/", label: "My Profile", icon: UserRound, exact: true },
  { href: "/account/bookings/", label: "My Bookings", icon: ClipboardList },
  { href: "/account/book/", label: "Book a Service", icon: CalendarPlus },
  { href: "/account/password/", label: "Change Password", icon: KeyRound },
];

export function AccountNav({ name }: { name: string }) {
  const path = usePathname();
  const at = path.endsWith("/") ? path : path + "/";
  const here = (href: string, exact?: boolean) => (exact ? at === href : at.startsWith(href));
  return (
    <nav className="acct-nav" aria-label="Your account">
      <div className="acct-hello">
        <span aria-hidden>{name.trim().charAt(0).toUpperCase() || "?"}</span>
        <div>
          <small>Signed in as</small>
          <strong>{name}</strong>
        </div>
      </div>
      <ul>
        {links.map(({ href, label, icon: Icon, exact }) => (
          <li key={href}>
            <Link href={href} className="acct-nav-link" aria-current={here(href, exact) ? "page" : undefined}>
              <Icon size={18} aria-hidden />
              {label}
            </Link>
          </li>
        ))}
        <li>
          <LogoutButton />
        </li>
      </ul>
    </nav>
  );
}
