// Thin thorn ornament drawn to echo the line-work in the Ghostphergear prints.
// Use sparingly: section dividers, empty states, 404.
export function Sigil({ className = "", width = 220 }: { className?: string; width?: number }) {
  return (
    <svg viewBox="0 0 220 24" width={width} className={className} fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
      <path d="M0 12h86M134 12h86" />
      <path d="M86 12c6-1 10-5 13-10M86 12c6 1 10 5 13 10M134 12c-6-1-10-5-13-10M134 12c-6 1-10 5-13 10" />
      <path d="M110 1v22M104 12h12" />
      <path d="M110 5c-3 2-5 4-6 7 1 3 3 5 6 7 3-2 5-4 6-7-1-3-3-5-6-7Z" />
      <path d="M60 12l-6-5M60 12l-6 5M160 12l6-5M160 12l6 5" />
    </svg>
  );
}
