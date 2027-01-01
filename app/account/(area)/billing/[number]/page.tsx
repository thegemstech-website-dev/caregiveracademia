import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentCustomer, myBilling } from "@/lib/account/session";
import { getSiteData } from "@/lib/content";
import { billStatus, npr, paymentMethods } from "@/lib/account/types";
import { PrintButton } from "@/components/account/print-button";

export const metadata = { title: "Invoice" };
type Props = { params: Promise<{ number: string }> };

const date = (d: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";

export default async function Page({ params }: Props) {
  const { number } = await params;
  const wanted = decodeURIComponent(number);
  const [bill, me, site] = await Promise.all([myBilling(), currentCustomer(), getSiteData()]);
  // Only invoices in this account's own billing can be opened.
  const found = bill
    ? [...bill.care.invoices.map((i) => ({ i, course: "" })), ...bill.courses.flatMap((c) => c.invoices.map((i) => ({ i, course: c.course.name })))].find(
        (x) => x.i.number === wanted && x.i.status !== "VOID",
      )
    : undefined;
  if (!found) notFound();
  const { i: inv, course } = found;
  const org = bill!.organisation.name || site.branch.name;
  const logo = bill!.organisation.logoUrl || site.branch.logo;
  const s = billStatus(inv.status);
  return (
    <div className="acct-panel bill-paper-wrap">
      <div className="bill-tools">
        <Link href="/account/billing/" className="acct-back">
          <ArrowLeft size={16} aria-hidden /> Billing
        </Link>
        <PrintButton />
      </div>
      <article className="bill-paper">
        <header className="bill-paper-head">
          <div>
            {logo && <img src={logo} alt="" className="bill-logo" />}
            <strong>{org}</strong>
            <small>{[site.branch.address, site.branch.admissions].filter(Boolean).join(" · ")}</small>
          </div>
          <div className="bill-paper-title">
            <h1>Invoice</h1>
            <span>{inv.number}</span>
            <span className={"acct-status is-" + s.tone}>{s.label}</span>
          </div>
        </header>
        <div className="bill-paper-meta">
          <div>
            <small>Billed to</small>
            <strong>{me?.name}</strong>
            <span>{[me?.phone, me?.email].filter(Boolean).join(" · ")}</span>
            {course && <span>Course: {course}</span>}
          </div>
          <div>
            <small>Issued</small>
            <strong>{date(inv.issuedAt)}</strong>
            {inv.dueDate && (
              <>
                <small>Due</small>
                <strong>{date(inv.dueDate)}</strong>
              </>
            )}
          </div>
        </div>
        <table className="bill-lines is-paper">
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Qty</th>
              <th scope="col">Rate</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {inv.items.map((it, k) => (
              <tr key={k}>
                <td>{it.description}</td>
                <td>{it.quantity}</td>
                <td>{npr(it.unitPrice)}</td>
                <td>{npr(it.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="bill-sums is-paper">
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
        {inv.payments.length > 0 && (
          <>
            <h2 className="bill-h3">Payments received</h2>
            <table className="bill-lines is-paper">
              <thead>
                <tr>
                  <th scope="col">Receipt</th>
                  <th scope="col">Date</th>
                  <th scope="col">Method</th>
                  <th scope="col">Amount</th>
                </tr>
              </thead>
              <tbody>
                {inv.payments.map((p) => (
                  <tr key={p.number}>
                    <td>{p.number}</td>
                    <td>{date(p.paidAt)}</td>
                    <td>
                      {paymentMethods[p.method] || p.method}
                      {p.reference ? " · " + p.reference : ""}
                    </td>
                    <td>{npr(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        {inv.notes && <p className="bill-note">{inv.notes}</p>}
      </article>
    </div>
  );
}
