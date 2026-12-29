import Link from "next/link";
import { ArrowRight, CalendarPlus, UserRound } from "lucide-react";
import { myBookings } from "@/lib/account/session";
import { priceText, scheduleLabel, statusLabel, statusTone } from "@/lib/account/types";

export const metadata = { title: "My Bookings" };

export default async function Page() {
  const bookings = await myBookings();
  return (
    <div className="acct-panel">
      <div className="acct-head">
        <div>
          <h1>My Bookings</h1>
          <p className="acct-lede">Every booking you have made, newest first.</p>
        </div>
        <Link href="/account/book/" className="btn">
          <CalendarPlus size={17} aria-hidden />
          Book a Service
        </Link>
      </div>
      {bookings.length ? (
        <ul className="acct-bookings">
          {bookings.map((b) => (
            <li key={b.number}>
              <Link href={"/account/bookings/" + encodeURIComponent(b.number) + "/"}>
                <div className="acct-booking-top">
                  <span className="acct-number">{b.number}</span>
                  <span className={"acct-status is-" + statusTone(b.status)}>{statusLabel(b.status)}</span>
                </div>
                <strong>{b.service.name}</strong>
                <span className="acct-meta">
                  {scheduleLabel(b.scheduleType)} · from {b.startDate} · {priceText(b.price)}
                </span>
                <span className="acct-staff">
                  <UserRound size={15} aria-hidden />
                  {b.staffName ? "Caregiver: " + b.staffName : "Caregiver not assigned yet"}
                </span>
                <ArrowRight className="acct-go" size={18} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="cms-empty">
          <p>You have no bookings yet.</p>
          <Link href="/account/book/">Book a Service</Link>
        </div>
      )}
    </div>
  );
}
