import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  GraduationCap,
  HeartHandshake,
  Home,
  MessageCircle,
  CircleHelp,
  Wallet,
} from "lucide-react";
import { Label, Sweep } from "@/components/ui";

const places = [
  { href: "/courses", icon: GraduationCap, title: "Courses", text: "Compare our six programmes" },
  { href: "/fees", icon: Wallet, title: "Fees", text: "See the published course fees" },
  { href: "/admissions", icon: ClipboardCheck, title: "Admissions", text: "Three simple steps to apply" },
  { href: "/faq", icon: CircleHelp, title: "FAQs", text: "Answers to common questions" },
];

export default function Missing() {
  return (
    <section className="missing">
      <div className="wrap missing-grid">
        <div>
          <Label>Error 404</Label>
          <h1>
            We couldn’t find that <Sweep>page</Sweep>
          </h1>
          <p className="missing-lede">
            The link may be old, or the page may have moved. Let’s get you back on track.
          </p>
          <div className="missing-actions">
            <Link href="/" className="btn">
              <Home size={18} aria-hidden />
              Back to home
            </Link>
            <Link href="/contact" className="course-ask">
              <MessageCircle size={17} aria-hidden />
              Contact Butwal
            </Link>
          </div>
        </div>
        <div className="missing-art" aria-hidden>
          <span className="missing-digit">4</span>
          <span className="missing-zero">
            <HeartHandshake size={64} strokeWidth={1.5} />
          </span>
          <span className="missing-digit">4</span>
        </div>
      </div>
      <div className="wrap missing-places">
        <p className="missing-places-title">Popular places</p>
        <ul>
          {places.map(({ href, icon: Icon, title, text }) => (
            <li key={href}>
              <Link href={href}>
                <span className="missing-icon" aria-hidden>
                  <Icon size={22} />
                </span>
                <span>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </span>
                <ArrowRight size={18} className="missing-go" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
