/**
 * Customer accounts and bookings: shared names and shapes. Plain data, so both
 * server and browser code can use them. The API contract is in the README,
 * under "Customer accounts and bookings".
 */
export const scheduleTypes = [
  { value: "HOURLY", label: "Hourly", hint: "A few hours of help at a time" },
  { value: "DAYTIME", label: "Daytime", hint: "Care during the day" },
  { value: "NIGHT_TIME", label: "Night-time", hint: "Care through the night" },
  { value: "TWENTY_FOUR_HOUR", label: "24-Hour", hint: "Round-the-clock care in shifts" },
  { value: "LIVE_IN", label: "Live-in", hint: "A caregiver who stays at home" },
  { value: "SHORT_TERM", label: "Short-term", hint: "Days or a few weeks" },
  { value: "LONG_TERM", label: "Long-term", hint: "Ongoing care over months" },
  { value: "RESPITE", label: "Respite", hint: "A break for the family carer" },
] as const;
export type ScheduleType = (typeof scheduleTypes)[number]["value"];

export const durationUnits = [
  { value: "HOURS", label: "Hours" },
  { value: "DAYS", label: "Days" },
  { value: "WEEKS", label: "Weeks" },
  { value: "MONTHS", label: "Months" },
] as const;
export type DurationUnit = (typeof durationUnits)[number]["value"];

export const statuses = {
  PENDING: { label: "Pending", tone: "wait" },
  CONFIRMED: { label: "Confirmed", tone: "ok" },
  ASSIGNED: { label: "Assigned", tone: "ok" },
  IN_PROGRESS: { label: "In progress", tone: "go" },
  COMPLETED: { label: "Completed", tone: "done" },
  CANCELLED: { label: "Cancelled", tone: "off" },
  REJECTED: { label: "Rejected", tone: "off" },
} as const;
export type BookingStatus = keyof typeof statuses;
export const statusLabel = (s: string) => statuses[s as BookingStatus]?.label || s;
export const statusTone = (s: string) => statuses[s as BookingStatus]?.tone || "wait";
export const scheduleLabel = (s: string) => scheduleTypes.find((t) => t.value === s)?.label || s;
export const unitLabel = (u: string) => durationUnits.find((t) => t.value === u)?.label || u;

export type Service = {
  id: number;
  slug: string;
  name: string;
  nameNe: string | null;
  description: string;
  image: string;
  /** Null means "Price on request". */
  price: number | null;
  qualification: string;
  clinical: boolean;
  order: number;
  /** SEO title and description set on the post in the CMS, if any. */
  seoTitle?: string;
  seoDesc?: string;
  updatedAt?: string;
};
export type ServiceCategory = {
  id: number;
  slug: string;
  name: string;
  nameNe: string | null;
  order: number;
  services: Service[];
};
export const priceText = (price: number | null | undefined) =>
  price == null ? "Price on request" : "NPR " + price.toLocaleString("en-IN");

export type Customer = {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
};
/** A named document (photo or PDF) for the person who needs care. */
export type BookingDocument = {
  id: number;
  name: string;
  url: string;
  kind: "image" | "pdf";
  size: number;
  uploadedBy: string;
  createdAt: string;
};
export const MAX_BOOKING_DOCUMENTS = 10;

export type Booking = {
  number: string;
  service: { slug: string; name: string };
  price: number | null;
  scheduleType: string;
  startDate: string;
  duration: number;
  durationUnit: string;
  patient: { name: string; age: string; gender: string; condition: string };
  address: { line: string; city: string; district: string; phone: string };
  notes: string;
  status: string;
  history: { status: string; at: string; by?: string }[];
  staffName: string | null;
  createdAt: string;
  /** Named documents for the person who needs care. Older CMS versions leave this out. */
  documents?: BookingDocument[];
};

/** Documents can be changed until the booking is closed. */
export const documentsOpen = (status: string) => !["COMPLETED", "CANCELLED", "REJECTED"].includes(status);
export const MAX_DOCUMENT_MB = 10;
export const documentTypes = ".pdf,.jpg,.jpeg,.png,.webp,.heic,application/pdf,image/jpeg,image/png,image/webp,image/heic";

/** A course application: the account applies, admissions accepts it, and the student enrols. */
export type CourseApplication = {
  id: number;
  number: string;
  course: { slug: string; name: string; hours: number | string | null };
  batch: string | null;
  preferredStart: string | null;
  appliedAt: string;
  enrolledAt: string | null;
  status: StudentStatus;
  certificate: string | null;
};

export const studentStatuses = {
  APPLIED: { label: "Applied", tone: "wait", note: "Admissions will call you to confirm your place." },
  ENROLLED: { label: "Enrolled", tone: "ok", note: "You have a place on this course." },
  COMPLETED: { label: "Completed", tone: "done", note: "Well done. You finished this course." },
  WITHDRAWN: { label: "Withdrawn", tone: "off", note: "This application is closed." },
} as const;
export type StudentStatus = keyof typeof studentStatuses;
export const studentStatus = (s: string) =>
  studentStatuses[s as StudentStatus] || { label: s, tone: "wait", note: "" };

/** Today's date in Nepal (YYYY-MM-DD), the same in the browser and on the server. */
export const todayInNepal = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu", year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(),
  );
