import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, UserRound } from "lucide-react";
import { CancelBooking } from "@/components/account/forms";
import { BookingDocuments } from "@/components/account/booking-documents";
import { myBooking } from "@/lib/account/session";
import {
  documentsOpen,
  priceText,
  scheduleLabel,
  statusLabel,
  statusTone,
  unitLabel,
} from "@/lib/account/types";

export const metadata = { title: "Booking" };
type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ new?: string; docs?: string }> };

export default async function Page({ params, searchParams }: Props) {
  const [{ number }, { new: fresh, docs: failedDocs }] = await Promise.all([params, searchParams]);
  // Only the signed-in customer's own booking comes back; anything else is "not found".
  const b = await myBooking(decodeURIComponent(number));
  if (!b) notFound();
  return (
    <div className="acct-panel">
      <Link href="/account/bookings/" className="acct-back">
        <ArrowLeft size={16} aria-hidden /> My Bookings
      </Link>
      {fresh && (
        <p className="acct-alert is-ok" role="status">
          <CheckCircle2 size={18} aria-hidden />
          Thank you. Your booking is received and pending confirmation. You can add or check the
          patient&apos;s documents below.
        </p>
      )}
      {failedDocs && /^\d+$/.test(failedDocs) && (
        <p className="acct-alert is-error" role="alert">
          {failedDocs === "1" ? "One document" : failedDocs + " documents"} could not be uploaded. Please add{" "}
          {failedDocs === "1" ? "it" : "them"} again under Patient documents.
        </p>
      )}
      <div className="acct-head">
        <div>
          <span className="acct-number">{b.number}</span>
          <h1>{b.service.name}</h1>
        </div>
        <span className={"acct-status is-" + statusTone(b.status)}>{statusLabel(b.status)}</span>
      </div>
      <dl className="acct-summary">
        <div>
          <dt>Price</dt>
          <dd>{priceText(b.price)}</dd>
        </div>
        <div>
          <dt>Schedule</dt>
          <dd>{scheduleLabel(b.scheduleType)}</dd>
        </div>
        <div>
          <dt>Starts</dt>
          <dd>
            {b.startDate} · {b.duration} {unitLabel(b.durationUnit).toLowerCase()}
          </dd>
        </div>
        <div>
          <dt>Caregiver</dt>
          <dd>
            <span className="acct-staff">
              <UserRound size={15} aria-hidden /> {b.staffName || "Not assigned yet"}
            </span>
          </dd>
        </div>
        <div>
          <dt>Patient</dt>
          <dd>
            {[b.patient.name, b.patient.age, b.patient.gender].filter(Boolean).join(", ")}
            {b.patient.condition && <small>{b.patient.condition}</small>}
          </dd>
        </div>
        <div>
          <dt>Address</dt>
          <dd>
            {[b.address.line, b.address.city, b.address.district].filter(Boolean).join(", ")}
            {b.address.phone && <small>{b.address.phone}</small>}
          </dd>
        </div>
        {b.notes && (
          <div>
            <dt>Your notes</dt>
            <dd>{b.notes}</dd>
          </div>
        )}
      </dl>
      {b.documents && (
        <BookingDocuments number={b.number} documents={b.documents} open={documentsOpen(b.status)} />
      )}
      <h2 className="acct-sub">History</h2>
      <ol className="acct-history">
        {b.history.map((h, i) => (
          <li key={i} className={"is-" + statusTone(h.status)}>
            <strong>{statusLabel(h.status)}</strong>
            <time dateTime={h.at}>{new Date(h.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</time>
          </li>
        ))}
      </ol>
      {b.status === "PENDING" && <CancelBooking number={b.number} />}
    </div>
  );
}
