import type { ReactNode } from "react";
import { HeartHandshake, ShieldCheck, CalendarCheck2 } from "lucide-react";
import { Label } from "@/components/ui";

/** Sign-in and registration share one warm, two-column frame. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <section className="acct-auth">
      <div className="wrap acct-auth-grid">
        <div className="acct-auth-side">
          <Label>Care at home</Label>
          <h2>Book trusted care in a few steps</h2>
          <ul>
            <li>
              <span aria-hidden>
                <CalendarCheck2 size={20} />
              </span>
              Choose a service, a schedule and a start date.
            </li>
            <li>
              <span aria-hidden>
                <HeartHandshake size={20} />
              </span>
              Our team confirms and assigns a caregiver.
            </li>
            <li>
              <span aria-hidden>
                <ShieldCheck size={20} />
              </span>
              Follow every booking from your own account.
            </li>
          </ul>
        </div>
        <div className="acct-auth-card">{children}</div>
      </div>
    </section>
  );
}
