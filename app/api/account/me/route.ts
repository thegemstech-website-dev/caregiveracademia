import { currentCustomer } from "@/lib/account/session";

/**
 * Who is signed in, for the header's profile button. The token stays in the
 * httpOnly cookie; only the customer's name and email reach the browser.
 */
export async function GET() {
  const customer = await currentCustomer().catch(() => null);
  return Response.json(
    customer ? { name: customer.name, email: customer.email } : null,
    { headers: { "Cache-Control": "no-store" } },
  );
}
