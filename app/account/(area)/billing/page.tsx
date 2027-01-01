import Link from "next/link";
import { BookOpen, CalendarClock, FileText, HeartHandshake, Printer, Receipt, Wallet } from "lucide-react";
import { myBilling } from "@/lib/account/session";
import { billStatus, npr, paymentMethods, studentStatus, type BillInvoice, type BillPayment } from "@/lib/account/types";

export const metadata = { title: "Billing" };

const date = (d: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
const units: Record<string, string> = { HOURS: "hour", DAYS: "day", WEEKS: "week", MONTHS: "month" };

function Status({ value }: { value: string }) {
  const s = billStatus(value);
  return <span className={"acct-status is-" + s.tone}>{s.label}</span>;
}

function Invoice({ inv }: { inv: BillInvoice }) {
  return (
    <article className={"bill-invoice" + (inv.status === "VOID" ? " is-void" : "")}>
      <header>
        <span className="bill-icon" aria-hidden>
          <FileText size={18} />
        </span>
        <div>
          <strong>Invoice {inv.number}</strong>
          <small>
            Issued {date(inv.issuedAt)}
            {inv.dueDate && inv.status !== "PAID" && inv.status !== "VOID" ? " · Due " + date(inv.dueDate) : ""}
          </small>
        </div>
        <Status value={inv.status} />
      </header>
      <table className="bill-lines">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Qty</th>
            <th scope="col">Rate</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {inv.items.map((it, i) => (
            <tr key={i}>
              <td>{it.description}</td>
              <td>{it.quantity}</td>
              <td>{npr(it.unitPrice)}</td>
              <td>{npr(it.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="bill-sums">
        <div>
          <dt>Total</dt>
          <dd>{npr(inv.total)}</dd>
        </div>
        <div>
          <dt>Paid</dt>
          <dd>{npr(inv.paid)}</dd>
        </div>
        <div className={inv.due > 0 ? "is-due" : ""}>
          <dt>Balance</dt>
          <dd>{npr(inv.due)}</dd>
        </div>
      </dl>
      {inv.notes && <p className="bill-note">{inv.notes}</p>}
      {inv.status !== "VOID" && (
        <Link href={"/account/billing/" + encodeURIComponent(inv.number) + "/"} className="bill-print">
          <Printer size={15} aria-hidden /> View and print
        </Link>
      )}
    </article>
  );
}

function Payments({ list }: { list: BillPayment[] }) {
  if (!list.length) return null;
  return (
    <ul className="bill-payments">
      {list.map((p) => (
        <li key={p.number}>
          <span className="bill-icon is-paid" aria-hidden>
            <Receipt size={16} />
          </span>
          <div>
            <strong>{npr(p.amount)}</strong>
            <small>
              Receipt {p.number} · {date(p.paidAt)} · {paymentMethods[p.method] || p.method}
              {p.reference ? " · Ref " + p.reference : ""}
              {p.invoice ? " · for " + p.invoice : ""}
            </small>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function Page() {
  const bill = await myBilling();
  if (!bill)
    return (
      <div className="acct-panel">
        <h1>Billing</h1>
        <p className="acct-empty">Billing is not available yet. Please ask our office about your account.</p>
      </div>
    );
  const { care, courses } = bill;
  const courseDue = courses.reduce((n, c) => n + Math.max(0, c.billing.balance ?? 0), 0);
  const coursePaid = courses.reduce((n, c) => n + c.billing.paid, 0);
  const totalDue = care.totals.due + courseDue;
  const totalPaid = care.totals.paid + coursePaid;
  const unbilled = care.bookings.filter((b) => !b.invoice && b.total != null);
  const hasCare = care.bookings.length > 0 || care.invoices.length > 0 || care.payments.length > 0;

  return (
    <div className="acct-panel">
      <div className="acct-head">
        <div>
          <h1>Billing</h1>
          <p className="acct-lede">What you have been billed and paid for care services and courses.</p>
        </div>
      </div>

      <div className="bill-summary">
        <div className={"bill-stat" + (totalDue > 0 ? " is-due" : " is-clear")}>
          <Wallet size={20} aria-hidden />
          <small>Balance to pay</small>
          <strong>{npr(totalDue)}</strong>
        </div>
        <div className="bill-stat">
          <Receipt size={20} aria-hidden />
          <small>Paid so far</small>
          <strong>{npr(totalPaid)}</strong>
        </div>
        <div className="bill-stat">
          <CalendarClock size={20} aria-hidden />
          <small>Care not billed yet</small>
          <strong>{npr(care.totals.unbilled.amount)}</strong>
        </div>
      </div>

      <section className="bill-section" aria-labelledby="bill-care">
        <h2 id="bill-care">
          <HeartHandshake size={19} aria-hidden /> Care services
          {hasCare && <Status value={care.totals.status} />}
        </h2>
        {!hasCare && (
          <p className="acct-empty">
            No care bills yet. <Link href="/account/book/">Book a service</Link>
          </p>
        )}
        {unbilled.length > 0 && (
          <div className="bill-unbilled">
            <h3>Bookings not billed yet</h3>
            <p>Our office will send an invoice for these. The amounts are estimates from the service price.</p>
            <ul>
              {unbilled.map((b) => (
                <li key={b.number}>
                  <Link href={"/account/bookings/" + encodeURIComponent(b.number) + "/"}>
                    <strong>{b.service}</strong>
                    <small>
                      {b.number} · {b.patient} · from {date(b.startDate)} · {b.duration}{" "}
                      {units[b.durationUnit] ?? b.durationUnit.toLowerCase()}
                      {b.duration === 1 ? "" : "s"}
                    </small>
                  </Link>
                  <span>{npr(b.total ?? 0)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {care.invoices.map((inv) => (
          <Invoice key={inv.number} inv={inv} />
        ))}
        {care.payments.length > 0 && (
          <>
            <h3 className="bill-h3">Payments</h3>
            <Payments list={care.payments} />
          </>
        )}
      </section>

      <section className="bill-section" aria-labelledby="bill-courses">
        <h2 id="bill-courses">
          <BookOpen size={19} aria-hidden /> Courses
        </h2>
        {!courses.length && (
          <p className="acct-empty">
            No course fees yet. <Link href="/account/apply/">Apply for a course</Link>
          </p>
        )}
        {courses.map((c) => {
          const s = studentStatus(c.status);
          return (
            <article key={c.number} className="bill-course">
              <header>
                <div>
                  <strong>{c.course.name}</strong>
                  <small>
                    {c.number} · <span>{s.label}</span>
                  </small>
                </div>
                <Status value={c.billing.status} />
              </header>
              {c.billing.fee != null ? (
                <dl className="bill-sums is-course">
                  <div>
                    <dt>Course fee</dt>
                    <dd>{npr(c.billing.fee)}</dd>
                  </div>
                  {c.billing.discount > 0 && (
                    <div>
                      <dt>Discount</dt>
                      <dd>− {npr(c.billing.discount)}</dd>
                    </div>
                  )}
                  {c.billing.invoiced > 0 && (
                    <div>
                      <dt>Other charges</dt>
                      <dd>{npr(c.billing.invoiced)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Paid</dt>
                    <dd>{npr(c.billing.paid)}</dd>
                  </div>
                  <div className={(c.billing.balance ?? 0) > 0 ? "is-due" : ""}>
                    <dt>Balance</dt>
                    <dd>{npr(Math.max(0, c.billing.balance ?? 0))}</dd>
                  </div>
                </dl>
              ) : (
                <p className="bill-note">Admissions will confirm the fee for your batch.</p>
              )}
              {c.invoices.map((inv) => (
                <Invoice key={inv.number} inv={inv} />
              ))}
              <Payments list={c.payments} />
            </article>
          );
        })}
      </section>
      <p className="fine">
        Questions about a bill? Call our office and quote the invoice or receipt number.
      </p>
    </div>
  );
}
