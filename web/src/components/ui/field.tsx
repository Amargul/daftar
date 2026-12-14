import type { ReactNode } from 'react';

/** Classes for <input>, <select> and <textarea>: a 1px field border with 3:1 contrast. */
export const controlClasses =
  'w-full rounded-control border border-border-strong bg-surface px-2.5 text-sm text-text placeholder:text-text-muted transition-colors duration-[120ms] hover:border-text focus-visible:border-accent';

export const inputClasses = `${controlClasses} h-8`;
export const textareaClasses = `${controlClasses} py-2 leading-relaxed`;

/** A label above its control, with optional helper text below. */
export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-xs font-medium text-text">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}

/** An error message in the danger colour, announced to screen readers. */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-[13px] text-danger">
      {message}
    </p>
  );
}
