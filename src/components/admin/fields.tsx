import { cn } from "@/lib/utils";

type Base = { label: string; hint?: string; className?: string };

export function Text({ label, hint, className, ...rest }: Base & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("block", className)}>
      <span className="field-label">{label}</span>
      <input className="input !min-h-10 text-sm" {...rest} />
      {hint && <span className="mt-1 block text-xs text-ash">{hint}</span>}
    </label>
  );
}

export function Area({ label, hint, className, ...rest }: Base & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={cn("block", className)}>
      <span className="field-label">{label}</span>
      <textarea className="input text-sm" {...rest} />
      {hint && <span className="mt-1 block text-xs text-ash">{hint}</span>}
    </label>
  );
}

export function Select({ label, hint, className, children, ...rest }: Base & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className={cn("block", className)}>
      <span className="field-label">{label}</span>
      <select className="input !min-h-10 text-sm" {...rest}>
        {children}
      </select>
      {hint && <span className="mt-1 block text-xs text-ash">{hint}</span>}
    </label>
  );
}

export function Check({ label, className, ...rest }: { label: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("flex items-center gap-2 text-sm text-chrome", className)}>
      <input type="checkbox" className="h-4 w-4 accent-bone" {...rest} />
      {label}
    </label>
  );
}

export function PageTitle({ title, children, sub }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-steel pb-6">
      <div>
        <h1 className="display text-5xl md:text-6xl">{title}</h1>
        {sub && <p className="mt-2 text-sm text-ash">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ title, children, className, actions }: { title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={cn("panel p-5 md:p-6", className)}>
      {(title || actions) && (
        <div className="mb-5 flex items-center justify-between gap-4">
          {title && <h2 className="wide text-xs">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export const th = "py-3 pr-4 text-left font-mono text-[10px] font-normal uppercase tracking-[0.14em] text-ash";
export const td = "py-3 pr-4 align-top";
