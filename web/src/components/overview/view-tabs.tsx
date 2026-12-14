// All, Active and Closed as links, so each tab works without JavaScript. The search term is kept when switching.
import Link from 'next/link';
import { registerHref, type View } from '@/lib/overview';

const TABS: { view: View; label: string }[] = [
  { view: 'all', label: 'All' },
  { view: 'active', label: 'Active' },
  { view: 'closed', label: 'Closed' },
];

export function ViewTabs({ view, counts, query }: { view: View; counts: Record<View, number>; query: string }) {
  return (
    <nav aria-label="Show applications" className="flex gap-6 overflow-x-auto border-b border-rule-strong">
      {TABS.map((tab) => {
        const current = tab.view === view;
        return (
          <Link
            key={tab.view}
            href={registerHref(tab.view, query)}
            aria-current={current ? 'page' : undefined}
            className={`relative flex min-h-11 shrink-0 items-center gap-1.5 text-[15px] whitespace-nowrap ${
              current
                ? 'font-semibold text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-anchor'
                : 'text-muted hover:text-ink'
            }`}
          >
            {tab.label} <span className="tnum">{counts[tab.view]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
