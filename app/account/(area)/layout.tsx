import type { ReactNode } from "react";
import { AccountNav } from "@/components/account/nav";
import { currentCustomer } from "@/lib/account/session";

/**
 * The account frame. Every page inside checks the customer itself with
 * requireCustomer() and sends anyone else to sign in, keeping where they were
 * going; proxy.ts does a first check before any of this runs.
 */
export default async function AreaLayout({ children }: { children: ReactNode }) {
  const customer = await currentCustomer();
  if (!customer) return children;
  return (
    <section className="acct-area">
      <div className="wrap acct-area-grid">
        <AccountNav name={customer.name} />
        <div className="acct-main">{children}</div>
      </div>
    </section>
  );
}
