import type { ReactNode } from 'react';
import { Logo } from '@/components/brand/logo';

/** The top of every page: the logo on the left, page-specific actions on the right. */
export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="mx-auto w-full max-w-300 px-5 md:px-8">
      <div className="flex min-h-[72px] items-center justify-between gap-5 border-b border-rule-strong py-4">
        <Logo />
        {children ? <div className="flex items-center gap-4">{children}</div> : null}
      </div>
    </header>
  );
}
