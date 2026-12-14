import type { ReactNode } from 'react';

// Form fields on parchment: a 1px emerald-mix edge (--rule-control, 3.4:1 against the page), no grey fill.
// Focus darkens the edge to emerald and adds the global focus ring.
const controlClasses =
  'w-full rounded-none border border-rule-control bg-base px-3 font-sans text-[15px] text-ink placeholder:text-muted transition-[border-color] duration-150 ease-out hover:border-muted focus-visible:border-anchor disabled:opacity-55';

export const inputClasses = `${controlClasses} min-h-11`;
export const textareaClasses = `${controlClasses} py-3 leading-relaxed`;

/** A label above its control, with optional helper text below. */
export function Field({
  label,
  htmlFor,
  hint,
  optional,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="flex items-baseline justify-between text-[13px] font-semibold text-ink">
        {label}
        {optional ? <span className="font-normal text-muted">Optional</span> : null}
      </label>
      {children}
      {hint ? <p className="text-[13px] text-muted">{hint}</p> : null}
    </div>
  );
}

/** A plain-language message: what went wrong and what is kept. Emerald, never red (3-colour rule). */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="border-t-2 border-anchor pt-3 text-[15px] text-ink">
      {message}
    </p>
  );
}
