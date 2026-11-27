"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[70svh] flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow">Error</p>
      <h1 className="display mt-4 text-7xl">Something broke</h1>
      <p className="mt-4 max-w-sm text-chrome">That&apos;s on us. Try again, and if it keeps happening, contact us.</p>
      <button className="btn btn-primary mt-8" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
