import { ProfileForm } from "@/components/account/forms";
import { requireCustomer } from "@/lib/account/session";

export const metadata = { title: "My Profile" };

export default async function Page() {
  const { customer } = await requireCustomer("/account/");
  return (
    <div className="acct-panel">
      <h1>My Profile</h1>
      <p className="acct-lede">Keep your details up to date so our team can reach you about your bookings.</p>
      <ProfileForm customer={customer} />
    </div>
  );
}
