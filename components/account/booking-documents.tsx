"use client";
import { useActionState, useState } from "react";
import { ExternalLink, FileText, ImageIcon, Paperclip, Trash2 } from "lucide-react";
import { addDocument, removeDocument, type FormState } from "@/app/account/actions";
import {
  MAX_BOOKING_DOCUMENTS,
  MAX_DOCUMENT_MB,
  documentTypes,
  type BookingDocument,
} from "@/lib/account/types";
import { Status, Submit } from "./forms";

const okType = /\.(pdf|jpe?g|png|webp|heic)$/i;
const size = (bytes: number) =>
  bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + " MB" : Math.max(1, Math.round(bytes / 1024)) + " KB";

/** Named documents for the person who needs care, on one booking. */
export function BookingDocuments({
  number,
  documents,
  open,
}: {
  number: string;
  documents: BookingDocument[];
  open: boolean;
}) {
  const room = documents.length < MAX_BOOKING_DOCUMENTS;
  return (
    <section className="bdocs is-page" aria-labelledby="bdocs-page-title">
      <div className="bdocs-head">
        <span className="bdocs-icon" aria-hidden>
          <Paperclip size={18} />
        </span>
        <div>
          <h2 id="bdocs-page-title">Patient documents</h2>
          <p>
            Medical reports, prescriptions or other papers for the person who needs care. Only you and our
            care team can see them.
          </p>
        </div>
        <span className="pdocs-count">
          {documents.length} {documents.length === 1 ? "document" : "documents"}
        </span>
      </div>
      {documents.length > 0 ? (
        <ul className="bdocs-saved">
          {documents.map((d) => (
            <SavedDocument key={d.id} number={number} doc={d} open={open} />
          ))}
        </ul>
      ) : (
        <p className="bdocs-empty">No documents yet.</p>
      )}
      {open && room && <AddDocument number={number} key={documents.length} />}
    </section>
  );
}

function SavedDocument({ number, doc, open }: { number: string; doc: BookingDocument; open: boolean }) {
  const [state, act, pending] = useActionState<FormState, FormData>(removeDocument, {});
  const Icon = doc.kind === "pdf" ? FileText : ImageIcon;
  return (
    <li className="bdoc-saved">
      <span className="bdoc-saved-icon" aria-hidden>
        <Icon size={18} />
      </span>
      <div>
        <strong>{doc.name}</strong>
        <small>
          {doc.kind === "pdf" ? "PDF" : "Photo"}
          {doc.size ? " · " + size(doc.size) : ""} ·{" "}
          {new Date(doc.createdAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}
        </small>
        {state.error && <Status state={state} />}
      </div>
      <a href={doc.url} target="_blank" rel="noopener noreferrer" className="bdoc-view">
        View <ExternalLink size={14} aria-hidden />
      </a>
      {open && (
        <form
          action={act}
          onSubmit={(e) => {
            if (!confirm(`Remove "${doc.name}"?`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="number" value={number} />
          <input type="hidden" name="id" value={doc.id} />
          <button type="submit" className="bdoc-remove" aria-label={"Remove " + doc.name} disabled={pending}>
            <Trash2 size={16} aria-hidden />
          </button>
        </form>
      )}
    </li>
  );
}

function AddDocument({ number }: { number: string }) {
  const [state, act, pending] = useActionState<FormState, FormData>(addDocument, {});
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState("");
  return (
    <form action={act} className="cms-form bdoc-add">
      <input type="hidden" name="number" value={number} />
      <Status state={problem ? { error: problem } : state.ok ? {} : state} />
      <div className="bdoc-row">
        <div className="cms-form-field">
          <label htmlFor="bdoc-add-name">Document name</label>
          <input
            id="bdoc-add-name"
            name="name"
            required
            maxLength={120}
            defaultValue={state.values?.name}
            placeholder="Medical report"
          />
        </div>
        <label className="bdoc-file">
          <input
            type="file"
            name="file"
            required
            accept={documentTypes}
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setProblem("");
              if (f && !okType.test(f.name)) {
                setProblem("Choose a photo (JPG, PNG, WEBP, HEIC) or a PDF.");
                e.target.value = "";
                return setFile(null);
              }
              if (f && f.size > MAX_DOCUMENT_MB * 1024 * 1024) {
                setProblem(`Each document must be ${MAX_DOCUMENT_MB} MB or smaller.`);
                e.target.value = "";
                return setFile(null);
              }
              setFile(f);
            }}
          />
          {file ? <FileText size={18} aria-hidden /> : <Paperclip size={18} aria-hidden />}
          <span className="bdoc-file-name">{file ? file.name : "Choose file"}</span>
          <small>{file ? size(file.size) + " · Change" : `Photo or PDF, up to ${MAX_DOCUMENT_MB} MB`}</small>
        </label>
        <Submit pending={pending}>Upload</Submit>
      </div>
    </form>
  );
}
