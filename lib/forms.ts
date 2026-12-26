/**
 * Forms built in the CMS Form Builder. The fields, their order, labels,
 * options and the button text all come from the CMS; nothing is fixed here.
 */
export type FormOption = { label: string; value: string };
export type FormField = {
  id: string;
  type:
    | "text"
    | "email"
    | "textarea"
    | "number"
    | "date"
    | "select"
    | "radio"
    | "checkbox"
    | "image"
    | "file";
  label: string;
  placeholder: string;
  required: boolean;
  options: FormOption[];
  image?: { url: string; alt: string };
  /** For a file field: the types the CMS allows, such as ".pdf,application/pdf". */
  accept?: string;
};
export type CmsForm = {
  id: number;
  slug: string;
  name: string;
  fields: FormField[];
  submitText: string;
  success: string;
};

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const types = new Set(["text", "email", "textarea", "number", "date", "select", "radio", "checkbox", "image", "file"]);

/** Reads a form from the CMS. */
export function readForm(raw: unknown): CmsForm | null {
  if (!raw || typeof raw !== "object") return null;
  const f = raw as Raw;
  const slug = str(f.slug);
  if (!slug || f.isActive === false) return null;
  const settings = (f.settings || {}) as Raw;
  const fields = (Array.isArray(f.fields) ? f.fields : [])
    .filter((x): x is Raw => !!x && typeof x === "object")
    .map((x, i) => ({ x, i, order: Number(x.order ?? i) }))
    .sort((a, b) => a.order - b.order || a.i - b.i)
    .map(({ x, i }): FormField | null => {
      const type = str(x.type).toLowerCase();
      if (!types.has(type)) return null;
      const options = (Array.isArray(x.options) ? x.options : [])
        .map((o) =>
          typeof o === "string"
            ? { label: o, value: o }
            : { label: str((o as Raw)?.label) || str((o as Raw)?.value), value: str((o as Raw)?.value) || str((o as Raw)?.label) },
        )
        .filter((o) => o.label);
      const url = str(x.imageUrl);
      return {
        id: str(x.id) || "field-" + i,
        type: type as FormField["type"],
        label: str(x.label),
        placeholder: str(x.placeholder),
        required: x.required === true,
        options,
        ...(type === "image" && url && /^https?:\/\//.test(url) && { image: { url, alt: str(x.alt) } }),
        ...(type === "file" && { accept: str(x.accept).trim() }),
      };
    })
    .filter((x): x is FormField => !!x && (x.type !== "image" || !!x.image));
  if (!fields.length) return null;
  return {
    id: Number(f.id) || 0,
    slug,
    name: str(f.name),
    fields,
    submitText: str(settings.submitButtonText) || "Send",
    success: str(settings.successMessage) || "Thank you. We have your message.",
  };
}
