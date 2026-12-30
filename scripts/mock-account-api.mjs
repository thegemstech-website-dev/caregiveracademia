// A local stand-in for the planned Gems CMS customer and booking API, for
// development only. It keeps everything in memory and forgets it on restart.
// It follows the same rules the real CMS must follow (see README, "Customer
// accounts and bookings"): the role is always Customer, every booking is
// filtered by the logged-in customer, and any route a customer is not allowed
// to use answers 403.
//
//   node scripts/mock-account-api.mjs            (listens on port 4010)
//   ACCOUNT_API_URL=http://localhost:4010 npm run dev
import { createServer } from "node:http";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";

const port = Number(process.env.PORT) || 4010;
const seed = JSON.parse(readFileSync(new URL("./data/services.json", import.meta.url), "utf8"));

let nextId = 1;
const categories = seed.categories.map((c) => ({
  id: nextId++,
  slug: c.slug,
  name: c.name,
  nameNe: c.nameNe || null,
  order: c.order,
  services: c.services.map((s) => ({ ...s, id: nextId++, nameNe: s.nameNe || null })),
}));
const services = categories.flatMap((c) =>
  c.services.map((s) => ({ ...s, category: { id: c.id, slug: c.slug, name: c.name } })),
);

const customers = []; // { id, name, email, phone, address, hash, salt, active }
const sessions = new Map(); // token -> customer id
const bookings = []; // full records, internal notes included
const staff = [
  { id: 1, name: "Sita Gurung", licenceVerified: true },
  { id: 2, name: "Ram Thapa", licenceVerified: false },
];
let bookingCount = 0;

const hash = (password, salt) => scryptSync(password, salt, 32).toString("hex");
const send = (res, status, data) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(status < 400 ? { data } : { error: data }));
};
const body = (req) =>
  new Promise((resolve) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
/** The raw request body, for multipart uploads. */
const rawBody = (req) =>
  new Promise((resolve) => {
    const parts = [];
    req.on("data", (c) => parts.push(c));
    req.on("end", () => resolve(Buffer.concat(parts)));
  });
/** Scans kept in memory, served at /files/<random key> like the CMS's private links. */
const files = new Map();
/** What a file really is, from its first bytes (same rule as the CMS). */
const sniff = (b) => {
  if (b.length < 12) return null;
  if (b.subarray(0, 4).toString("latin1") === "%PDF") return { kind: "pdf", type: "application/pdf" };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { kind: "image", type: "image/jpeg" };
  if (b[0] === 0x89 && b.subarray(1, 4).toString("latin1") === "PNG") return { kind: "image", type: "image/png" };
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP")
    return { kind: "image", type: "image/webp" };
  return null;
};
const doc = (d) => (d ? { url: "http://localhost:4010/files/" + d.key, kind: d.kind } : null);
const text = (v, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const publicCustomer = (c) => ({ id: c.id, name: c.name, email: c.email, phone: c.phone, address: c.address, role: "CUSTOMER" });
/** What a customer may see of a booking: never internal notes or staff ids. */
const publicBooking = (b) => ({
  number: b.number,
  service: { slug: b.serviceSlug, name: b.serviceName },
  price: b.price,
  scheduleType: b.scheduleType,
  startDate: b.startDate,
  duration: b.duration,
  durationUnit: b.durationUnit,
  patient: b.patient,
  address: b.address,
  notes: b.notes,
  status: b.status,
  history: b.history,
  staffName: b.staffName,
  createdAt: b.createdAt,
  documents: (b.documents || []).map((d) => ({ id: d.id, name: d.name, url: doc(d.file).url, kind: d.file.kind, size: d.size, uploadedBy: d.uploadedBy, createdAt: d.createdAt })),
});
let nextDocumentId = 1;
const issue = (customer) => {
  const token = randomBytes(24).toString("hex");
  sessions.set(token, customer.id);
  return { token, customer: publicCustomer(customer) };
};
const who = (req) => {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  const id = sessions.get(token);
  return customers.find((c) => c.id === id && c.active);
};

// Admins sign in with their Gems CMS account. The stand-in asks the CMS who
// the token belongs to and only lets in users of this website.
const cmsApi = (process.env.CMS_API_URL || "https://api.thegemstech.com/api").replace(/\/$/, "");
const websiteId = Number(process.env.NEXT_PUBLIC_CMS_WEBSITE_ID || 29);
const admins = new Map(); // token -> { user, checked }
async function admin(req) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!token || sessions.has(token)) return null; // customer tokens are never admins
  const known = admins.get(token);
  if (known && Date.now() - known.checked < 60_000) return known.user;
  try {
    const r = await fetch(cmsApi + "/auth/me", { headers: { Authorization: "Bearer " + token } });
    if (!r.ok) return null;
    const j = await r.json();
    const user = j?.data?.user ?? j?.data ?? j?.user;
    const ok = (user?.websites || []).some((w) => Number(w.websiteId) === websiteId);
    if (!ok) return null;
    admins.set(token, { user, checked: Date.now() });
    return user;
  } catch {
    return null;
  }
}
/** Everything an admin sees, internal notes and customer contact included. */
const adminBooking = (b) => {
  const c = customers.find((x) => x.id === b.customerId);
  return {
    ...publicBooking(b),
    clinical: b.clinical,
    caregiver: b.caregiver || null,
    internalNotes: b.internalNotes,
    customer: c ? { id: c.id, name: c.name, email: c.email, phone: c.phone } : null,
  };
};
const statusFlow = ["PENDING", "CONFIRMED", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "REJECTED"];

const schedules = ["HOURLY", "DAYTIME", "NIGHT_TIME", "TWENTY_FOUR_HOUR", "LIVE_IN", "SHORT_TERM", "LONG_TERM", "RESPITE"];
const units = ["HOURS", "DAYS", "WEEKS", "MONTHS"];

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const path = url.pathname.replace(/\/$/, "");
  const m = (re) => path.match(re);
  try {
    const file = m(/^\/files\/([a-f0-9]{48})$/);
    if (file && req.method === "GET") {
      const f = files.get(file[1]);
      if (!f) return send(res, 404, "Not found.");
      res.writeHead(200, { "Content-Type": f.type, "Cache-Control": "private, no-store" });
      return res.end(f.buffer);
    }
    // Public
    if (req.method === "GET" && path === "/services") return send(res, 200, { categories });

    if (req.method === "POST" && path === "/customers/register") {
      const b = await body(req);
      const email = text(b.email, 200).toLowerCase();
      if (!text(b.name) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || text(b.password, 200).length < 8)
        return send(res, 422, "Name, a valid email and a password of 8 or more characters are required.");
      if (customers.some((c) => c.email === email)) return send(res, 409, "An account with this email already exists.");
      // Any "role" in the body is ignored: self-registration is always a Customer.
      const salt = randomBytes(16).toString("hex");
      const customer = {
        id: 1000 + customers.length + 1,
        name: text(b.name, 120),
        email,
        phone: text(b.phone, 40),
        address: "",
        salt,
        hash: hash(b.password, salt),
        active: true,
      };
      customers.push(customer);
      return send(res, 201, issue(customer));
    }

    if (req.method === "POST" && path === "/customers/login") {
      const b = await body(req);
      const c = customers.find((x) => x.email === text(b.email, 200).toLowerCase());
      const ok =
        c && c.active && timingSafeEqual(Buffer.from(hash(text(b.password, 200), c.salt), "hex"), Buffer.from(c.hash, "hex"));
      return ok ? send(res, 200, issue(c)) : send(res, 401, "Email or password is not correct.");
    }

    // Development helper only: move a booking along as an admin would.
    if (req.method === "POST" && m(/^\/__dev\/bookings\/([\w-]+)\/status$/)) {
      const b = await body(req);
      const booking = bookings.find((x) => x.number === m(/^\/__dev\/bookings\/([\w-]+)\/status$/)[1]);
      if (!booking) return send(res, 404, "No such booking.");
      if (b.staffId) {
        const person = staff.find((s) => s.id === b.staffId);
        if (!person) return send(res, 422, "No such staff member.");
        if (booking.clinical && !person.licenceVerified)
          return send(res, 422, "Clinical services need staff with a verified licence.");
        booking.staffId = person.id;
        booking.staffName = person.name;
      }
      if (b.status) {
        booking.status = b.status;
        booking.history.push({ status: b.status, at: new Date().toISOString() });
      }
      if (b.internalNote) booking.internalNotes.push({ text: b.internalNote, at: new Date().toISOString(), by: "dev" });
      return send(res, 200, publicBooking(booking));
    }

    // Admin routes: a CMS user of this website, never a customer.
    if (path.startsWith("/admin/")) {
      const user = await admin(req);
      if (!user) return send(res, 403, "Admins only.");
      if (path === "/admin/staff" && req.method === "GET") return send(res, 200, staff);
      if (path === "/admin/bookings" && req.method === "GET") {
        const q = text(url.searchParams.get("q") || "", 100).toLowerCase();
        const status = url.searchParams.get("status") || "";
        const list = bookings
          .map(adminBooking)
          .filter((b) => !status || b.status === status)
          .filter(
            (b) =>
              !q ||
              [b.number, b.service.name, b.patient.name, b.customer?.name, b.customer?.phone, b.address.city]
                .join(" ")
                .toLowerCase()
                .includes(q),
          )
          .reverse();
        return send(res, 200, list);
      }
      const hit = m(/^\/admin\/bookings\/([\w-]+)(\/[a-z]+)?$/);
      const booking = hit && bookings.find((x) => x.number === hit[1]);
      if (hit && !booking) return send(res, 404, "Booking not found.");
      if (hit && !hit[2] && req.method === "GET") return send(res, 200, adminBooking(booking));
      if (hit && req.method === "POST") {
        const b = await body(req);
        const by = user.name || user.email || "Admin";
        if (hit[2] === "/status") {
          if (!statusFlow.includes(b.status)) return send(res, 422, "Choose a valid status.");
          if (b.status === "ASSIGNED" && !booking.caregiver) return send(res, 422, "Assign a caregiver first.");
          booking.status = b.status;
          booking.history.push({ status: b.status, at: new Date().toISOString(), by });
          return send(res, 200, adminBooking(booking));
        }
        if (hit[2] === "/assign") {
          const c = b.caregiver || {};
          const name = text(c.name, 120);
          if (!name) return send(res, 422, "Choose a caregiver.");
          const person = c.staffId ? staff.find((x) => x.id === Number(c.staffId)) : null;
          const licensed = !!person?.licenceVerified;
          if (booking.clinical && !licensed)
            return send(res, 422, "Clinical services need staff with a verified licence.");
          booking.caregiver = {
            name,
            phone: text(c.phone, 40),
            cvUrl: /^https:\/\//.test(text(c.cvUrl, 500)) ? text(c.cvUrl, 500) : "",
            staffId: person?.id ?? null,
            licenceVerified: licensed,
          };
          booking.staffId = person?.id ?? null;
          booking.staffName = name;
          if (["PENDING", "CONFIRMED"].includes(booking.status)) {
            booking.status = "ASSIGNED";
            booking.history.push({ status: "ASSIGNED", at: new Date().toISOString(), by });
          }
          return send(res, 200, adminBooking(booking));
        }
        if (hit[2] === "/notes") {
          const note = text(b.note, 1000);
          if (!note) return send(res, 422, "Write a note.");
          booking.internalNotes.push({ text: note, at: new Date().toISOString(), by });
          return send(res, 200, adminBooking(booking));
        }
      }
      return send(res, 404, "Not found.");
    }

    // Everything below needs a signed-in customer.
    const me = who(req);
    if (!me) return send(res, 401, "Please sign in.");

    if (path === "/customers/me" && req.method === "GET") return send(res, 200, publicCustomer(me));
    if (path === "/customers/me" && req.method === "PUT") {
      const b = await body(req);
      if (!text(b.name)) return send(res, 422, "Name is required.");
      me.name = text(b.name, 120);
      me.phone = text(b.phone, 40);
      me.address = text(b.address, 300);
      return send(res, 200, publicCustomer(me));
    }
    if (path === "/customers/me/password" && req.method === "POST") {
      const b = await body(req);
      if (hash(text(b.currentPassword, 200), me.salt) !== me.hash) return send(res, 422, "Your current password is not correct.");
      if (text(b.newPassword, 200).length < 8) return send(res, 422, "The new password needs 8 or more characters.");
      me.salt = randomBytes(16).toString("hex");
      me.hash = hash(b.newPassword, me.salt);
      return send(res, 200, { ok: true });
    }

    // Bookings are always filtered by the signed-in customer, never by an id from the request.
    const own = bookings.filter((b) => b.customerId === me.id);
    if (path === "/customers/me/bookings" && req.method === "GET")
      return send(res, 200, own.slice().reverse().map(publicBooking));

    if (path === "/customers/me/bookings" && req.method === "POST") {
      const b = await body(req);
      const service = services.find((s) => s.slug === text(b.service, 120) && s.status === "PUBLISHED");
      const duration = Number(b.duration);
      const start = text(b.startDate, 10);
      const problems = [];
      if (!service) problems.push("Choose a service.");
      if (!schedules.includes(b.scheduleType)) problems.push("Choose a schedule type.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || new Date(start) < new Date(new Date().toDateString()))
        problems.push("Choose a start date from today on.");
      if (!Number.isInteger(duration) || duration < 1 || duration > 365) problems.push("Enter a duration from 1 to 365.");
      if (!units.includes(b.durationUnit)) problems.push("Choose a duration unit.");
      if (!text(b.patient?.name)) problems.push("Enter the patient's name.");
      if (!text(b.address?.line) || !text(b.address?.city)) problems.push("Enter the care address.");
      if (problems.length) return send(res, 422, problems.join(" "));
      bookingCount++;
      const booking = {
        number: "BK-" + new Date().getFullYear() + "-" + String(bookingCount).padStart(5, "0"),
        customerId: me.id,
        serviceSlug: service.slug,
        // Name and price are copied now, so later CMS edits never change this booking.
        serviceName: service.name,
        price: service.price,
        clinical: service.clinical,
        scheduleType: b.scheduleType,
        startDate: start,
        duration,
        durationUnit: b.durationUnit,
        patient: {
          name: text(b.patient.name, 120),
          age: text(String(b.patient.age ?? ""), 3),
          gender: text(b.patient.gender, 20),
          condition: text(b.patient.condition, 500),
        },
        address: {
          line: text(b.address.line, 200),
          city: text(b.address.city, 80),
          district: text(b.address.district, 80),
          phone: text(b.address.phone, 40),
        },
        notes: text(b.notes, 1000),
        status: "PENDING",
        history: [{ status: "PENDING", at: new Date().toISOString() }],
        staffId: null,
        staffName: null,
        internalNotes: [],
        createdAt: new Date().toISOString(),
      };
      bookings.push(booking);
      return send(res, 201, publicBooking(booking));
    }

    const one = m(/^\/customers\/me\/bookings\/([\w-]+)$/);
    if (one && req.method === "GET") {
      const booking = own.find((b) => b.number === one[1]);
      // Someone else's booking looks exactly like a missing one.
      return booking ? send(res, 200, publicBooking(booking)) : send(res, 404, "Booking not found.");
    }
    const cancel = m(/^\/customers\/me\/bookings\/([\w-]+)\/cancel$/);
    if (cancel && req.method === "POST") {
      const booking = own.find((b) => b.number === cancel[1]);
      if (!booking) return send(res, 404, "Booking not found.");
      if (booking.status !== "PENDING") return send(res, 409, "Only a pending booking can be cancelled.");
      booking.status = "CANCELLED";
      booking.history.push({ status: "CANCELLED", at: new Date().toISOString() });
      return send(res, 200, publicBooking(booking));
    }

    // Named documents for the person who needs care, on this customer's own booking.
    const docAdd = m(/^\/customers\/me\/bookings\/([\w-]+)\/documents$/);
    const docDel = m(/^\/customers\/me\/bookings\/([\w-]+)\/documents\/(\d+)$/);
    if ((docAdd && req.method === "POST") || (docDel && req.method === "DELETE")) {
      const booking = own.find((b) => b.number === (docAdd || docDel)[1]);
      if (!booking) return send(res, 404, "Booking not found");
      if (["COMPLETED", "CANCELLED", "REJECTED"].includes(booking.status))
        return send(res, 409, "This booking is closed, so its documents can no longer be changed.");
      booking.documents ||= [];
      if (docDel) {
        const d = booking.documents.find((x) => x.id === Number(docDel[2]));
        if (!d) return send(res, 404, "Document not found");
        booking.documents = booking.documents.filter((x) => x !== d);
        files.delete(d.file.key);
        return send(res, 200, null);
      }
      const raw = await rawBody(req);
      const form = await new Request("http://x", { method: "POST", headers: { "content-type": req.headers["content-type"] || "" }, body: raw })
        .formData()
        .catch(() => null);
      if (!form) return send(res, 400, "Send the document as a form upload.");
      const name = text(form.get("name"), 120);
      const f = form.get("file");
      if (!name) return send(res, 400, "Give the document a name.");
      if (!f || typeof f === "string" || !f.size) return send(res, 400, "Choose a file to upload.");
      const buffer = Buffer.from(await f.arrayBuffer());
      if (buffer.length > 10 * 1024 * 1024) return send(res, 400, "Each document must be 10 MB or smaller.");
      const found = sniff(buffer);
      if (!found) return send(res, 400, "The file must be a photo (JPG, PNG, WEBP, HEIC) or a PDF.");
      if (booking.documents.length >= 10) return send(res, 400, "A booking can hold up to 10 documents.");
      const key = randomBytes(24).toString("hex");
      files.set(key, { buffer, type: found.type });
      const d = { id: nextDocumentId++, name, file: { key, kind: found.kind }, size: buffer.length, uploadedBy: "Customer", createdAt: new Date().toISOString() };
      booking.documents.push(d);
      return send(res, 201, publicBooking(booking).documents.at(-1));
    }

    // Default deny: a customer may use nothing else (admin, staff, CMS routes).
    return send(res, 403, "Customers cannot use this.");
  } catch (error) {
    send(res, 500, String(error));
  }
}).listen(port, () => console.log("Mock account API on http://localhost:" + port));
