// Filter tabs for the list. They are plain links, so the filter works without
// JavaScript and survives a refresh (the status is in the URL).
import Link from 'next/link';
import { STATUSES, STATUS_LABELS, type Status } from '@/lib/types';

export type TabCounts = Record<'all' | Status, number>;

export function StatusTabs({
  active,
  counts,
  className = '',
}: {
  active?: Status;
  counts: TabCounts;
  className?: string;
}) {
  const tabs: { key: 'all' | Status; label: string; href: string }[] = [
    { key: 'all', label: 'All', href: '/' },
    ...STATUSES.map((status) => ({ key: status, label: STATUS_LABELS[status], href: `/?status=${status}` })),
  ];

  return (
    <nav aria-label="Filter by status" className={`flex h-10 items-end gap-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}>
      {tabs.map((tab) => {
        const selected = tab.key === 'all' ? !active : tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={selected ? 'page' : undefined}
            // The underline is a 2px bottom border, so the colour can transition with no layout change.
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 border-b-2 text-[13px] transition-colors duration-150 ease-out ${
              selected
                ? 'border-accent font-semibold text-text'
                : 'border-transparent font-medium text-text-muted hover:text-text'
            }`}
          >
            {tab.label}
            <span className="num text-xs text-text-muted">{counts[tab.key]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
