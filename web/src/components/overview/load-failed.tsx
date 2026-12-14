import type { ReactNode } from 'react';

// Shown when the list cannot load. Emerald text under a hairline, never red: the palette has no error colour.
export function LoadFailed({ message, children }: { message: string; children: ReactNode }) {
  return (
    <section className="max-w-[52ch] border-t border-anchor pt-8">
      <h1 className="font-serif text-[40px] leading-tight text-ink">The list did not load.</h1>
      <p className="mt-4 text-[16px] leading-relaxed text-pretty text-ink">{message}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}
