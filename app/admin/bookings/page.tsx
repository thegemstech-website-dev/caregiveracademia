import Link from "next/link";
import { ArrowRight, Search, UserRound } from "lucide-react";
import { AdminLogout } from "@/components/admin/forms";
import { allBookings, requireAdmin } from "@/lib/admin/session";
import { priceText, scheduleLabel, statuses, statusLabel, statusTone } from "@/lib/account/types";

export const metadata = { title: "Bookings" };
type Props = { searchParams: Promise<{ q?: string; status?: string }> };

export default async function Page({ searchParams }: Props) {
  const admin = await requireAdmin();
  const { q = "", status = "" } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 100) : "";
  const filter = typeof status === "string" && status in statuses ? status : "";
  const bookings = await allBookings(query, filter);
  return (
    <section className="wrap section adm-page">
      <div className="acct-head">
        <div>
          <h1>Bookings</h1>
          <p className="acct-lede">
            Signed in as {admin.name || admin.email}. {bookings.length} booking{bookings.length === 1 ? "" : "s"}
            {filter ? " · " + statusLabel(filter) : ""}.
          </p>
        </div>
        <AdminLogout />
      </div>
      <form className="adm-filter" role="search">
        <label className="adm-search">
          <Search size={17} aria-hidden />
          <span className="sr-only">Search</span>
          <input name="q" defaultValue={query} placeholder="Booking number, service, patient, customer, phone, city" />
        </label>
        <select name="status" defaultValue={filter} aria-label="Status">
          <option value="">All statuses</option>
          {Object.entries(statuses).map(([value, s]) => (
            <option key={value} value={value}>
              {s.label}
            </option>
          ))}
        </select>
        <button className="btn" type="submit">
          Filter
        </button>
      </form>
      {bookings.length ? (
        <ul className="acct-bookings">
          {bookings.map((b) => (
            <li key={b.number}>
              <Link href={"/admin/bookings/" + encodeURIComponent(b.number) + "/"}>
                <div className="acct-booking-top">
                  <span className="acct-number">{b.number}</span>
                  <span className={"acct-status is-" + statusTone(b.status)}>{statusLabel(b.status)}</span>
                </div>
                <strong>{b.service.name}</strong>
                <span className="acct-meta">
                  {b.customer?.name || "—"} · {b.patient.name} · {b.address.city} · {scheduleLabel(b.scheduleType)} ·
                  from {b.startDate} · {priceText(b.price)}
                </span>
                <span className="acct-staff">
                  <UserRound size={15} aria-hidden />
                  {b.staffName ? "Caregiver: " + b.staffName : "No caregiver yet"}
                </span>
                <ArrowRight className="acct-go" size={18} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="cms-empty">
          <p>{query || filter ? "No bookings match." : "No bookings yet."}</p>
          {(query || filter) && <Link href="/admin/bookings/">Clear filters</Link>}
        </div>
      )}
    </section>
  );
}
