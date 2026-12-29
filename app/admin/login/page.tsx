import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Label } from "@/components/ui";
import { AdminLoginForm } from "@/components/admin/forms";
import { currentAdmin } from "@/lib/admin/session";

export const metadata = { title: "Admin sign in" };
type Props = { searchParams: Promise<{ next?: string; signedout?: string }> };

export default async function Page({ searchParams }: Props) {
  const { next = "/admin/bookings/", signedout } = await searchParams;
  if (await currentAdmin()) redirect("/admin/bookings/");
  return (
    <section className="acct-auth">
      <div className="wrap acct-auth-grid">
        <div className="acct-auth-side">
          <Label>Staff area</Label>
          <h2>Manage care bookings</h2>
          <ul>
            <li>
              <span aria-hidden>
                <ShieldCheck size={20} />
              </span>
              Sign in with the same email and password you use for the CMS.
            </li>
          </ul>
        </div>
        <div className="acct-auth-card">
          <h1>Admin sign in</h1>
          <p className="acct-lede">{signedout ? "You are signed out." : "Only CMS users of this website can sign in."}</p>
          <AdminLoginForm next={typeof next === "string" ? next : "/admin/bookings/"} />
        </div>
      </div>
    </section>
  );
}
