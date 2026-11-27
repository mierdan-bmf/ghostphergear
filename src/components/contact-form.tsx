"use client";

import { submitWith } from "./use-form-submit";
import { useActionState } from "react";
import { sendContactMessage } from "@/app/actions/public";

const SUBJECTS = ["Order question", "Sizing", "Shipping", "Returns and exchanges", "Wholesale and collaborations", "Something else"];

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessage, null);
  if (state?.ok)
    return (
      <div className="border border-steel p-8">
        <p className="wide text-sm">Message sent</p>
        <p className="mt-3 text-sm text-chrome">{state.message}</p>
      </div>
    );
  const e = state?.errors ?? {};
  return (
    <form onSubmit={submitWith(action)} className="grid gap-5 sm:grid-cols-2">
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <F label="Name" error={e.name}>
        <input name="name" className="input" autoComplete="name" required aria-invalid={!!e.name} />
      </F>
      <F label="Email" error={e.email}>
        <input name="email" type="email" className="input" autoComplete="email" required aria-invalid={!!e.email} />
      </F>
      <F label="Phone (optional)">
        <input name="phone" type="tel" className="input" autoComplete="tel" />
      </F>
      <F label="Order number (optional)">
        <input name="orderNumber" className="input uppercase" placeholder="GPG-XXXXXX" />
      </F>
      <F label="Subject" error={e.subject} className="sm:col-span-2">
        <select name="subject" className="input" required defaultValue="">
          <option value="" disabled>
            Choose…
          </option>
          {SUBJECTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </F>
      <F label="Message" error={e.message} className="sm:col-span-2">
        <textarea name="message" className="input" required minLength={10} maxLength={4000} aria-invalid={!!e.message} />
      </F>
      {state && !state.ok && <p className="field-error sm:col-span-2">{state.message}</p>}
      <div className="sm:col-span-2">
        <button className="btn btn-primary" disabled={pending}>
          {pending ? "Sending…" : "Send message"}
        </button>
      </div>
    </form>
  );
}

function F({ label, error, children, className }: { label: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="field-error block">{error}</span>}
    </label>
  );
}
