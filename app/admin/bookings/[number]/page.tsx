import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import { AssignForm, NoteForm, StatusForm, WhatsAppShare } from "@/components/admin/forms";
import { caregivers, oneBooking } from "@/lib/admin/session";
import { whatsappShare } from "@/lib/admin/types";
import { priceText, scheduleLabel, statusLabel, statusTone, unitLabel } from "@/lib/account/types";

export const metadata = { title: "Booking" };
type Props = { params: Promise<{ number: string }> };
const when = (at: string) => new Date(at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export default async function Page({ params }: Props) {
  const number = decodeURIComponent((await params).number);
  const [b, people] = await Promise.all([oneBooking(number), caregivers()]);
  if (!b) notFound();
  const start = new Date(b.startDate).toLocaleDateString("en-GB", { dateStyle: "long" });
  return (
    <section className="wrap section adm-page">
      <Link href="/admin/bookings/" className="acct-back">
        <ArrowLeft size={16} aria-hidden /> All bookings
      </Link>
      <div className="acct-head">
        <div>
          <span className="acct-number">{b.number}</span>
          <h1>{b.service.name}</h1>
          {b.clinical && (
            <span className="adm-clinical">
              <ShieldCheck size={14} aria-hidden /> Clinical
            </span>
          )}
        </div>
        <span className={"acct-status is-" + statusTone(b.status)}>{statusLabel(b.status)}</span>
      </div>
      <div className="adm-grid">
        <div className="adm-main">
          <dl className="acct-summary">
            <div>
              <dt>Customer</dt>
              <dd>
                {b.customer?.name || "—"}
                {b.customer && (
                  <small>
                    <Mail size={13} aria-hidden /> {b.customer.email} · <Phone size={13} aria-hidden />{" "}
                    {b.customer.phone || "—"}
                  </small>
                )}
              </dd>
            </div>
            <div>
              <dt>Price at booking</dt>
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
                <dt>Customer notes</dt>
                <dd>{b.notes}</dd>
              </div>
            )}
          </dl>
          <h2 className="acct-sub">History</h2>
          <ol className="acct-history">
            {b.history.map((h, i) => (
              <li key={i} className={"is-" + statusTone(h.status)}>
                <strong>{statusLabel(h.status)}</strong>
                <time dateTime={h.at}>
                  {when(h.at)}
                  {h.by ? " · " + h.by : ""}
                </time>
              </li>
            ))}
          </ol>
          <h2 className="acct-sub">Internal notes</h2>
          {b.internalNotes.length ? (
            <ul className="adm-notes">
              {b.internalNotes.map((n, i) => (
                <li key={i}>
                  <p>{n.text}</p>
                  <small>
                    {n.by} · {when(n.at)}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="acct-lede">No notes yet. Customers never see these.</p>
          )}
          <NoteForm number={b.number} />
        </div>
        <aside className="adm-side">
          <div className="adm-card">
            <h2>Status</h2>
            <StatusForm number={b.number} current={b.status} />
          </div>
          <div className="adm-card">
            <h2>Caregiver</h2>
            {b.caregiver ? (
              <p className="adm-current">
                <UserRound size={16} aria-hidden /> {b.caregiver.name}
                {b.caregiver.licenceVerified && <span className="adm-tag">Licence verified</span>}
                {b.caregiver.cvUrl && (
                  <a href={b.caregiver.cvUrl} target="_blank" rel="noreferrer">
                    <FileText size={14} aria-hidden /> CV
                  </a>
                )}
              </p>
            ) : (
              <p className="acct-lede">Not assigned yet.</p>
            )}
            <AssignForm number={b.number} clinical={b.clinical} people={people} current={b.caregiver?.name} />
          </div>
          <div className="adm-card is-wa">
            <h2>Share with the family</h2>
            <p className="acct-lede">
              Opens WhatsApp to {b.address.phone || b.customer?.phone || "a contact you choose"} with the booking
              details{b.caregiver ? ", the caregiver's name" : ""}
              {b.caregiver?.cvUrl ? " and a link to their CV" : ""}.
            </p>
            <WhatsAppShare href={whatsappShare(b, start)} ready={!!b.caregiver} />
          </div>
        </aside>
      </div>
    </section>
  );
}
