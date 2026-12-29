import Link from "next/link";
import { BookingWizard } from "@/components/account/booking-wizard";
import { getServices, requireCustomer } from "@/lib/account/session";

export const metadata = { title: "Book a Service" };
type Props = { searchParams: Promise<{ service?: string }> };

export default async function Page({ searchParams }: Props) {
  const { service } = await searchParams;
  const here = "/account/book/" + (service ? "?service=" + encodeURIComponent(service) : "");
  const [{ customer }, categories] = await Promise.all([requireCustomer(here), getServices()]);
  const known = categories.some((c) => c.services.some((s) => s.slug === service));
  return (
    <div className="acct-panel">
      <h1>Book a Service</h1>
      {categories.length ? (
        <BookingWizard
          categories={categories}
          initial={known ? service : undefined}
          defaults={{ name: customer.name, phone: customer.phone, address: customer.address }}
        />
      ) : (
        <div className="cms-empty">
          <p>Online booking opens soon. Until then, our team is happy to help you by phone.</p>
          <Link href="/contact/">Contact us</Link>
        </div>
      )}
    </div>
  );
}
