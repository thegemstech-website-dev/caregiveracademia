import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/account/forms";
import { currentCustomer } from "@/lib/account/session";

export const metadata = { title: "Create an account" };
type Props = { searchParams: Promise<{ next?: string }> };

export default async function Page({ searchParams }: Props) {
  const { next = "/account/" } = await searchParams;
  if (await currentCustomer()) redirect("/account/");
  return (
    <>
      <h1>Create an account</h1>
      <p className="acct-lede">It takes a minute. You can then book care and follow every booking.</p>
      <RegisterForm next={typeof next === "string" ? next : "/account/"} />
    </>
  );
}
