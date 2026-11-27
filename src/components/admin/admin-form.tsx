"use client";

import { useActionState, useEffect, useRef } from "react";
import type { AdminState } from "@/app/admin/actions";
import { cn } from "@/lib/utils";
import { submitWith } from "../use-form-submit";

type Props = {
  action: (state: AdminState, fd: FormData) => Promise<AdminState>;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
  resetOnSuccess?: boolean;
  buttonClass?: string;
  confirm?: string;
};

export function AdminForm({ action, children, submitLabel = "Save", className, resetOnSuccess, buttonClass = "btn btn-primary btn-sm", confirm }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={submitWith(formAction, confirm)}
    >
      {children}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button className={buttonClass} disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </button>
        {state && (
          <p role="status" className={cn("text-sm", state.ok ? "text-ok" : "text-oxblood-hi")}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}

export function ConfirmButton({ children, message, className = "btn btn-danger btn-sm" }: { children: React.ReactNode; message: string; className?: string }) {
  return (
    <button className={className} onClick={(e) => !window.confirm(message) && e.preventDefault()}>
      {children}
    </button>
  );
}
