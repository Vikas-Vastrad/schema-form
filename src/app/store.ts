import { Auth } from "./auth";
import { Injectable, signal, inject } from "@angular/core";
import { ActivatedRoute } from "@angular/router";

export const kinds = [
  "text",
  "email",
  "number",
  "textarea",
  "select",
  "radio",
  "checkbox",
  "date",
  "multiselect",
  "toggle",
  "password",
  "file",
] as const;
export type Kind = (typeof kinds)[number];
export interface Field {
  id: string;
  kind: Kind;
  label: string;
  hint: string;
  required: boolean;
  choices: string;
  source: string;
  match: string;
  min: number | null;
  max: number | null;
}
export interface Schema {
  id: string;
  title: string;
  fields: Field[];
  published: boolean;
}
export interface Entry {
  form: string;
  date: string;
  answers: { label: string; value: string }[];
}
export const uid = () => crypto.randomUUID();
export function field(
  kind: Kind,
  label: string = kind[0].toUpperCase() + kind.slice(1),
): Field {
  return {
    id: uid(),
    kind,
    label,
    hint: "",
    required: false,
    choices: "Option A, Option B",
    source: "",
    match: "",
    min: null,
    max: null,
  };
}
export function options(f: Field) {
  return [
    ...new Set(
      f.choices
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
}
export function validate(s: Schema) {
  if (!s.title.trim() || !s.fields.length)
    return "Enter a title and add a field.";
  const seen = new Map<string, Field>();
  for (const f of s.fields) {
    if (
      !kinds.includes(f.kind) ||
      !f.label.trim() ||
      !/^[-a-zA-Z0-9_]+$/.test(f.id) ||
      seen.has(f.id) ||
      f.id in Object.prototype
    )
      return "Check field names, types and IDs.";
    if (
      ["select", "radio", "multiselect"].includes(f.kind) &&
      !options(f).length
    )
      return "Add at least one option.";
    if (f.source) {
      const parent = seen.get(f.source);
      if (
        !parent ||
        !["radio", "select"].includes(parent.kind) ||
        !options(parent).includes(f.match)
      )
        return "Choose a valid earlier dropdown or radio answer for " + f.label;
    }
    if (f.min !== null && f.max !== null && f.min > f.max)
      return "Minimum exceeds maximum for " + f.label;
    seen.set(f.id, f);
  }
  return "";
}
export function download(name: string, body: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "application/json" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
@Injectable({ providedIn: "root" })
export class Store {
  private owner = inject(Auth).user()!.id;
  private key =
    this.owner === "legacy" ? "formforge.v1" : "formforge.v1." + this.owner;
  private initial = this.read();
  forms = signal<Schema[]>(this.initial.forms);
  entries = signal<Entry[]>(this.initial.entries);
  private read() {
    const status = field("select", "Employment status");
    status.choices = "Fresher, Employed";
    const company = {
      ...field("text", "Company name"),
      source: status.id,
      match: "Employed",
      required: true,
    };
    try {
      const raw = localStorage.getItem(this.key);
      if (raw) return JSON.parse(raw);
    } catch {
      alert("Browser storage unavailable. Export your work before closing.");
    }
    return {
      forms: [
        {
          id: uid(),
          title: "Job application",
          published: false,
          fields: [
            field("text", "Full name"),
            { ...field("email"), required: true },
            status,
            company,
          ],
        },
      ],
      entries: [],
    };
  }
  commit(forms: Schema[], entries = this.entries()) {
    try {
      localStorage.setItem(this.key, JSON.stringify({ forms, entries }));
    } catch {
      alert("Save failed. Check browser storage space and permissions.");
      return false;
    }
    this.forms.set(forms);
    this.entries.set(entries);
    return true;
  }
  save(s: Schema) {
    return this.commit([s, ...this.forms().filter((f) => f.id !== s.id)]);
  }
}
export function current() {
  const id = inject(ActivatedRoute).snapshot.paramMap.get("id");
  return inject(Store)
    .forms()
    .find((s) => s.id === id);
}
