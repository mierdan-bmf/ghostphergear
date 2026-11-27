export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="mt-8 border-t border-steel">
      {items.map((f) => (
        <details key={f.q} className="group border-b border-steel">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5">
            <span className="font-semibold">{f.q}</span>
            <span className="font-mono text-ash transition group-open:rotate-45">+</span>
          </summary>
          <p className="max-w-3xl pb-6 text-sm leading-relaxed text-chrome">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
