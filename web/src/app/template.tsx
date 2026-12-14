import type { ReactNode } from 'react';

// A template re-mounts on every navigation, so each page enters with the same short
// fade and rise (220ms, ease-out). Reduced motion keeps only the fade (globals.css).
export default function Template({ children }: { children: ReactNode }) {
  return <div className="animate-[page-in_220ms_var(--ease-out)_both]">{children}</div>;
}
