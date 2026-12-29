import { PasswordForm } from "@/components/account/forms";
import { requireCustomer } from "@/lib/account/session";

export const metadata = { title: "Change Password" };

export default async function Page() {
  await requireCustomer("/account/password/");
  return (
    <div className="acct-panel">
      <h1>Change Password</h1>
      <p className="acct-lede">Use at least 8 characters. You stay signed in on this device.</p>
      <PasswordForm />
    </div>
  );
}
