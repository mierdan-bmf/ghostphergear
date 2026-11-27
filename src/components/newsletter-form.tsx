"use client";

import { useActionState, useEffect } from "react";
import { subscribeNewsletter } from "@/app/actions/public";
import { IconArrow } from "./icons";
import { track } from "./analytics";

export function NewsletterForm({ source = "footer", large = false }: { source?: string; large?: boolean }) {
  const [state, action, pending] = useActionState(subscribeNewsletter, null);
  useEffect(() => {
    if (state?.ok) track("newsletter_signup", { source });
  }, [state, source]);
  return (
    <form action={action} className="w-full">
      <input type="hidden" name="source" value={source} />
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className={`flex border-b ${large ? "border-bone" : "border-concrete"} focus-within:border-bone`}>
        <label htmlFor={`nl-${source}`} className="sr-only">
          Email address
        </label>
        <input
          id={`nl-${source}`}
          name="email"
          type="email"
          required
          placeholder="you@email.com"
          className={`w-full bg-transparent py-3 text-bone placeholder:text-ash focus:outline-none ${large ? "text-lg" : "text-sm"}`}
        />
        <button type="submit" disabled={pending} className="px-2 text-chrome hover:text-bone disabled:opacity-50" aria-label="Subscribe">
          {pending ? <span className="eyebrow">…</span> : <IconArrow />}
        </button>
      </div>
      {state && (
        <p role="status" className={`mt-2 text-sm ${state.ok ? "text-ok" : "text-oxblood-hi"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
