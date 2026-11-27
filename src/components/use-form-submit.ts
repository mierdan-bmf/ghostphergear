"use client";

import { startTransition } from "react";

/**
 * React 19 resets a <form action={...}> after every submission, which wipes what
 * the user typed when the server returns a validation error. Submitting through
 * onSubmit keeps the values; forms reset themselves only when they choose to.
 */
export function submitWith(action: (fd: FormData) => void, confirmMessage?: string) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}
