import type { Booking } from "../account/types";

export type StaffMember = {
  id: number;
  name: string;
  licenceVerified: boolean;
  phone?: string;
  cvUrl?: string;
};
export type Caregiver = {
  key: string;
  staffId: number | null;
  name: string;
  phone: string;
  cvUrl: string;
  licenceVerified: boolean;
  source: "Staff" | "CV";
  note?: string;
};
export type AdminBooking = Booking & {
  clinical: boolean;
  caregiver: { name: string; phone: string; cvUrl: string; licenceVerified: boolean } | null;
  internalNotes: { text: string; at: string; by: string }[];
  customer: { id: number; name: string; email: string; phone: string } | null;
};

/** A wa.me link to the family with the booking and the caregiver's CV. */
export function whatsappShare(b: AdminBooking, startText: string) {
  const raw = (b.address.phone || b.customer?.phone || "").replace(/\D/g, "");
  const phone = raw.length === 10 && raw.startsWith("9") ? "977" + raw : raw;
  const c = b.caregiver;
  const lines = [
    `Namaste ${b.customer?.name || b.patient.name},`,
    `Your booking ${b.number} for ${b.service.name} starts on ${startText}.`,
    c ? `Your caregiver: ${c.name}${c.licenceVerified ? " (licence verified)" : ""}.` : "",
    c?.cvUrl ? `Caregiver CV: ${c.cvUrl}` : "",
    "Reply here if you have any questions.",
  ].filter(Boolean);
  const text = encodeURIComponent(lines.join("\n"));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}
