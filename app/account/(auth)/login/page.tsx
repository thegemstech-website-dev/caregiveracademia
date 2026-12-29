import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account/forms";
import { currentCustomer } from "@/lib/account/session";

export const metadata = { title: "Sign in" };
type Props = { searchParams: Promise<{ next?: string; signedout?: string }> };

export default async function Page({ searchParams }: Props) {
  const { next = "/account/", signedout } = await searchParams;
  if (await currentCustomer()) redirect("/account/");
  return (
    <>
      <h1>Sign in</h1>
      <p className="acct-lede">
        {signedout ? "You are signed out. See you soon." : "Welcome back. Sign in to book care and follow your bookings."}
      </p>
      <LoginForm next={typeof next === "string" ? next : "/account/"} />
    </>
  );
}
