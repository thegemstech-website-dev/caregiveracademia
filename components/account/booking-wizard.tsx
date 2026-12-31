"use client";
import { useActionState, useState } from "react";
import { ArrowLeft, ArrowRight, Check, FileText, Paperclip, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { createBooking, type FormState } from "@/app/account/actions";
import { SearchSelect } from "@/components/cms-form";
import {
  documentTypes,
  MAX_BOOKING_DOCUMENTS,
  MAX_DOCUMENT_MB,
  durationUnits,
  priceText,
  scheduleTypes,
  todayInNepal,
  scheduleLabel,
  unitLabel,
  type ServiceCategory,
} from "@/lib/account/types";

const steps = ["Service", "Schedule", "Dates", "Patient & address", "Notes", "Confirm"];
type Values = Record<string, string>;
type Doc = { key: number; name: string; file?: File };
const okType = /\.(pdf|jpe?g|png|webp|heic)$/i;
// Everything is sent with the booking in one request; keep it under the server's limit.
const MAX_TOTAL_MB = 20;
const size = (bytes: number) =>
  bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + " MB" : Math.max(1, Math.round(bytes / 1024)) + " KB";

export function BookingWizard({
  categories,
  initial,
  defaults,
}: {
  categories: ServiceCategory[];
  initial?: string;
  defaults: { name: string; phone: string; address: string };
}) {
  const [state, act, pending] = useActionState<FormState, FormData>(createBooking, {});
  const today = todayInNepal();
  const [step, setStep] = useState(0);
  const [v, setV] = useState<Values>(() => ({
    service: initial || "",
    scheduleType: "",
    startDate: today,
    duration: "1",
    durationUnit: "DAYS",
    patientName: "",
    patientAge: "",
    patientGender: "",
    condition: "",
    addressLine: defaults.address,
    city: "",
    district: "",
    contactPhone: defaults.phone,
    notes: "",
    ...state.values,
  }));
  const [problem, setProblem] = useState("");
  const [docs, setDocs] = useState<Doc[]>([{ key: 1, name: "" }]);
  const editDoc = (key: number, change: Partial<Doc>) =>
    setDocs((list) => list.map((d) => (d.key === key ? { ...d, ...change } : d)));
  const pickFile = (key: number, file: File | undefined) => {
    setProblem("");
    if (!file) return editDoc(key, { file: undefined });
    if (!okType.test(file.name)) return setProblem("Choose a photo (JPG, PNG, WEBP, HEIC) or a PDF.");
    if (file.size > MAX_DOCUMENT_MB * 1024 * 1024)
      return setProblem(`Each document must be ${MAX_DOCUMENT_MB} MB or smaller.`);
    const name = docs.find((d) => d.key === key)?.name;
    editDoc(key, { file, ...(!name && { name: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") }) });
  };
  const ready = docs.filter((d) => d.file);
  const set = (name: string) => (e: { target: { value: string } }) =>
    setV((old) => ({ ...old, [name]: e.target.value }));

  // The React Compiler memoizes these; no manual useMemo needed.
  const options = categories.flatMap((c) =>
    c.services.map((s) => ({ value: s.slug, label: s.name + " · " + c.name })),
  );
  const found = categories
    .map((c) => ({ c, s: c.services.find((x) => x.slug === v.service) }))
    .find((x) => x.s);
  const service = found?.s ? { ...found.s, category: found.c.name } : null;

  /** Each step checks its own fields before moving on. The server checks again. */
  const check = (at: number) => {
    if (at === 0 && !service) return "Choose a service.";
    if (at === 1 && !v.scheduleType) return "Choose a schedule type.";
    if (at === 2) {
      if (!v.startDate || v.startDate < today) return "Choose a start date from today on.";
      const d = Number(v.duration);
      if (!Number.isInteger(d) || d < 1 || d > 365) return "Enter a duration from 1 to 365.";
    }
    if (at === 3) {
      if (!v.patientName.trim()) return "Enter the patient's name.";
      if (!v.addressLine.trim() || !v.city.trim()) return "Enter the address and city where care is needed.";
      if (docs.some((d) => d.file && !d.name.trim())) return "Give each document a name.";
      if (docs.some((d) => !d.file && d.name.trim())) return "Choose a file for each named document, or remove it.";
      const total = ready.reduce((n, d) => n + (d.file?.size ?? 0), 0);
      if (total > MAX_TOTAL_MB * 1024 * 1024)
        return `Documents can add up to ${MAX_TOTAL_MB} MB here. Add the rest on the booking page after you confirm.`;
    }
    return "";
  };
  const go = (to: number) => {
    if (to > step) {
      for (let i = step; i < to; i++) {
        const p = check(i);
        if (p) return setProblem(p);
      }
    }
    setProblem("");
    setStep(to);
  };
  const error = problem || (step === 5 ? state.error : "");

  return (
    <form
      action={(form) => {
        for (const d of ready) {
          form.append("docName", d.name.trim());
          form.append("docFile", d.file!, d.file!.name);
        }
        return act(form);
      }}
      className="cms-form acct-form acct-wizard"
      noValidate
    >
      {Object.entries(v).map(([k, value]) => (
        <input key={k} type="hidden" name={k} value={value} />
      ))}
      <ol className="acct-steps" aria-label="Booking steps">
        {steps.map((s, i) => (
          <li key={s} className={i === step ? "is-on" : i < step ? "is-done" : ""}>
            <button type="button" onClick={() => go(i)} aria-current={i === step ? "step" : undefined}>
              <span>{i < step ? <Check size={14} aria-hidden /> : i + 1}</span>
              {s}
            </button>
          </li>
        ))}
      </ol>

      {error && (
        <p className="acct-alert is-error" role="alert">
          {error}
        </p>
      )}

      <div className="acct-step" key={step}>
        {step === 0 && (
          <>
            <h2>Which service do you need?</h2>
            <div className="cms-form-field">
              <label htmlFor="acct-service">Service</label>
              <SearchSelect
                id="acct-service"
                options={options}
                value={v.service}
                change={(value) => setV((o) => ({ ...o, service: value }))}
                placeholder="Search services…"
              />
            </div>
            {service && (
              <div className="acct-pick">
                <strong>{service.name}</strong>
                <span>{service.category}</span>
                <span className="acct-price">{priceText(service.price)}</span>
                {service.clinical && (
                  <span className="acct-clinical">
                    <ShieldCheck size={15} aria-hidden /> Given by licensed staff
                  </span>
                )}
              </div>
            )}
          </>
        )}

        {step === 1 && (
          <>
            <h2>What kind of schedule?</h2>
            <div className="acct-choices" role="radiogroup" aria-label="Schedule type">
              {scheduleTypes.map((t) => (
                <label key={t.value} className={v.scheduleType === t.value ? "is-on" : ""}>
                  <input
                    type="radio"
                    name="scheduleChoice"
                    value={t.value}
                    checked={v.scheduleType === t.value}
                    onChange={() =>
                      setV((o) => ({
                        ...o,
                        scheduleType: t.value,
                        durationUnit: t.value === "HOURLY" ? "HOURS" : o.durationUnit === "HOURS" ? "DAYS" : o.durationUnit,
                      }))
                    }
                  />
                  <strong>{t.label}</strong>
                  <small>{t.hint}</small>
                </label>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2>When should care start, and for how long?</h2>
            <div className="cms-form-grid">
              <div className="cms-form-field is-wide">
                <label htmlFor="acct-start">Start date</label>
                <input id="acct-start" type="date" min={today} value={v.startDate} onChange={set("startDate")} />
              </div>
              <div className="cms-form-field">
                <label htmlFor="acct-duration">Duration</label>
                <input id="acct-duration" type="number" min={1} max={365} value={v.duration} onChange={set("duration")} />
              </div>
              <div className="cms-form-field">
                <label htmlFor="acct-unit">Unit</label>
                <select id="acct-unit" value={v.durationUnit} onChange={set("durationUnit")} className="acct-select">
                  {durationUnits.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2>Who is the care for, and where?</h2>
            <div className="cms-form-grid">
              <div className="cms-form-field is-wide">
                <label htmlFor="acct-pname">Patient&apos;s full name</label>
                <input id="acct-pname" value={v.patientName} onChange={set("patientName")} />
              </div>
              <div className="cms-form-field">
                <label htmlFor="acct-page">
                  Age <span className="cms-form-optional">optional</span>
                </label>
                <input id="acct-page" inputMode="numeric" value={v.patientAge} onChange={set("patientAge")} />
              </div>
              <div className="cms-form-field">
                <label htmlFor="acct-pgender">
                  Gender <span className="cms-form-optional">optional</span>
                </label>
                <select id="acct-pgender" value={v.patientGender} onChange={set("patientGender")} className="acct-select">
                  <option value="">Prefer not to say</option>
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="cms-form-field is-wide">
                <label htmlFor="acct-cond">
                  Health condition or needs <span className="cms-form-optional">optional</span>
                </label>
                <textarea id="acct-cond" rows={3} value={v.condition} onChange={set("condition")} />
              </div>
              <div className="cms-form-field is-wide">
                <label htmlFor="acct-line">Address (tole, street, house)</label>
                <input id="acct-line" value={v.addressLine} onChange={set("addressLine")} autoComplete="street-address" />
              </div>
              <div className="cms-form-field">
                <label htmlFor="acct-city">City</label>
                <input id="acct-city" value={v.city} onChange={set("city")} autoComplete="address-level2" />
              </div>
              <div className="cms-form-field">
                <label htmlFor="acct-district">
                  District <span className="cms-form-optional">optional</span>
                </label>
                <input id="acct-district" value={v.district} onChange={set("district")} />
              </div>
              <div className="cms-form-field is-wide">
                <label htmlFor="acct-phone">
                  Contact phone at the address <span className="cms-form-optional">optional</span>
                </label>
                <input id="acct-phone" type="tel" value={v.contactPhone} onChange={set("contactPhone")} />
              </div>
            </div>

            <section className="bdocs" aria-labelledby="bdocs-title">
              <div className="bdocs-head">
                <span className="bdocs-icon" aria-hidden>
                  <Paperclip size={18} />
                </span>
                <div>
                  <h3 id="bdocs-title">
                    Patient documents <span className="cms-form-optional">optional</span>
                  </h3>
                  <p>
                    Add any papers that help us care well, such as a medical report, prescription or ID. Give
                    each one a name. Photos or PDF, up to {MAX_DOCUMENT_MB} MB each.
                  </p>
                </div>
              </div>
              <ul className="bdocs-list">
                {docs.map((d, i) => (
                  <li key={d.key} className={"bdoc-row" + (d.file ? " has-file" : "")}>
                    <div className="cms-form-field">
                      <label htmlFor={"bdoc-name-" + d.key}>Document name</label>
                      <input
                        id={"bdoc-name-" + d.key}
                        value={d.name}
                        maxLength={120}
                        placeholder={["Medical report", "Prescription", "Citizenship card"][i % 3]}
                        onChange={(e) => editDoc(d.key, { name: e.target.value })}
                      />
                    </div>
                    <label className="bdoc-file">
                      <input
                        type="file"
                        accept={documentTypes}
                        className="sr-only"
                        onChange={(e) => {
                          pickFile(d.key, e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                      {d.file ? (
                        <>
                          <FileText size={18} aria-hidden />
                          <span className="bdoc-file-name">{d.file.name}</span>
                          <small>{size(d.file.size)} · Change</small>
                        </>
                      ) : (
                        <>
                          <Paperclip size={18} aria-hidden />
                          <span className="bdoc-file-name">Choose file</span>
                          <small>Photo or PDF</small>
                        </>
                      )}
                    </label>
                    <button
                      type="button"
                      className="bdoc-remove"
                      aria-label={"Remove " + (d.name || "document " + (i + 1))}
                      onClick={() =>
                        setDocs((list) =>
                          list.length > 1 ? list.filter((x) => x.key !== d.key) : [{ key: d.key + 1, name: "" }],
                        )
                      }
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              {docs.length < MAX_BOOKING_DOCUMENTS && (
                <button
                  type="button"
                  className="bdocs-add"
                  onClick={() => setDocs((list) => [...list, { key: Math.max(...list.map((x) => x.key)) + 1, name: "" }])}
                >
                  <Plus size={16} aria-hidden /> Add another document
                </button>
              )}
            </section>
          </>
        )}

        {step === 4 && (
          <>
            <h2>Anything else we should know?</h2>
            <div className="cms-form-field">
              <label htmlFor="acct-notes">
                Notes <span className="cms-form-optional">optional</span>
              </label>
              <textarea
                id="acct-notes"
                rows={5}
                value={v.notes}
                onChange={set("notes")}
                placeholder="Routines, language, access to the home, preferred times…"
              />
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <h2>Check and confirm</h2>
            <dl className="acct-summary">
              <div>
                <dt>Service</dt>
                <dd>
                  {service?.name}
                  <small>{priceText(service?.price)}</small>
                </dd>
              </div>
              <div>
                <dt>Schedule</dt>
                <dd>{scheduleLabel(v.scheduleType)}</dd>
              </div>
              <div>
                <dt>Starts</dt>
                <dd>
                  {v.startDate} · {v.duration} {unitLabel(v.durationUnit).toLowerCase()}
                </dd>
              </div>
              <div>
                <dt>Patient</dt>
                <dd>
                  {v.patientName}
                  {v.patientAge && ", " + v.patientAge}
                  {v.patientGender && ", " + v.patientGender}
                </dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{[v.addressLine, v.city, v.district].filter(Boolean).join(", ")}</dd>
              </div>
              {v.notes && (
                <div>
                  <dt>Notes</dt>
                  <dd>{v.notes}</dd>
                </div>
              )}
              {ready.length > 0 && (
                <div>
                  <dt>Documents</dt>
                  <dd>{ready.map((d) => d.name.trim()).join(", ")}</dd>
                </div>
              )}
            </dl>
            <p className="fine">
              Your booking starts as Pending. Our team will confirm it and let you know who will care for
              you. You can cancel it while it is pending.
            </p>
          </>
        )}
      </div>

      <div className="acct-wizard-foot">
        {step > 0 ? (
          <button type="button" className="course-ask" onClick={() => go(step - 1)}>
            <ArrowLeft size={16} aria-hidden /> Back
          </button>
        ) : (
          <span />
        )}
        {step < 5 ? (
          <button type="button" className="btn" onClick={() => go(step + 1)}>
            Continue
            <span className="btn-go" aria-hidden>
              <ArrowRight size={16} />
            </span>
          </button>
        ) : (
          <button type="submit" className="btn" disabled={pending}>
            {pending ? "Booking…" : "Confirm booking"}
            <span className="btn-go" aria-hidden>
              <Check size={16} />
            </span>
          </button>
        )}
      </div>
    </form>
  );
}
