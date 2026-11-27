"use client";

import { useActionState } from "react";
import { submitWith } from "./use-form-submit";
import { login } from "@/app/actions/auth";

/** Admin sign-in. Customers don't have accounts. */
export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form onSubmit={submitWith(action)} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="block">
        <span className="field-label">Email</span>
        <input name="email" type="email" className="input" autoComplete="email" required />
      </label>
      <label className="block">
        <span className="field-label">Password</span>
        <input name="password" type="password" className="input" autoComplete="current-password" required />
      </label>
      {state && !state.ok && (
        <p role="alert" className="field-error">
          {state.message}
        </p>
      )}
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
