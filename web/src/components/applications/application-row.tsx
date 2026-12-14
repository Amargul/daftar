// One application, as a table row (md and up) or a stacked block (below md).
// The company link covers the whole row with an absolutely positioned pseudo-element,
// so clicking anywhere on the row opens the detail page, and the link keeps the keyboard focus.
import Link from 'next/link';
import { MatchScore } from '@/components/ui/match-score';
import { StatusBadge } from '@/components/ui/status-badge';
import { formatDate, isOverdue } from '@/lib/format';
import type { Application } from '@/lib/types';

// Keeps the global focus ring: the outline stays on the link, so keyboard users see the row they are on.
const cover = "after:absolute after:inset-0 after:content-[''] rounded-badge";

// formatDate returns an em dash for an empty date, but DESIGN.md wants a plain hyphen.
const empty = <span className="text-text-muted">-</span>;

export function ApplicationRow({
  application,
  variant,
}: {
  application: Application;
  variant: 'table' | 'stack';
}) {
  const href = `/applications/${application.id}`;
  const overdue = isOverdue(application.followUpAt);
  const hasScore = application.analysis !== undefined;

  if (variant === 'stack') {
    return (
      <li className="relative flex flex-col gap-1.5 border-b border-border py-3">
        <div className="flex items-center justify-between gap-3">
          <Link href={href} className={`truncate text-[13px] font-semibold text-text ${cover}`}>
            {application.company}
          </Link>
          <StatusBadge status={application.status} />
        </div>
        <div className="flex items-baseline justify-between gap-3 text-[13px]">
          <span className="truncate text-text-muted">{application.role}</span>
          {application.appliedAt ? (
            <span className="num shrink-0 text-text-muted">Applied {formatDate(application.appliedAt)}</span>
          ) : null}
        </div>
        {hasScore ? (
          <p className="text-[13px] text-text-muted">
            Match <MatchScore score={application.analysis?.matchScore} size="sm" />
          </p>
        ) : null}
      </li>
    );
  }

  return (
    <tr className="relative h-10 border-b border-border transition-colors duration-150 ease-out hover:bg-surface-hover">
      <td className="truncate px-3 text-[13px] first:pl-0">
        <Link href={href} className={`block truncate font-semibold text-text ${cover}`}>
          {application.company}
        </Link>
      </td>
      <td className="truncate px-3 text-[13px] text-text">{application.role}</td>
      <td className="px-3">
        <StatusBadge status={application.status} />
      </td>
      <td className="truncate px-3 text-[13px] text-text">{application.location || empty}</td>
      <td className="num px-3 text-right text-[13px] text-text">
        {application.appliedAt ? formatDate(application.appliedAt) : empty}
      </td>
      <td className={`num px-3 text-right text-[13px] ${overdue ? 'text-danger' : 'text-text'}`}>
        {application.followUpAt ? (
          <>
            {overdue ? <span className="sr-only">Overdue, </span> : null}
            <span title={overdue ? 'Overdue' : undefined}>{formatDate(application.followUpAt)}</span>
          </>
        ) : (
          empty
        )}
      </td>
      <td className="px-3 text-right">
        <MatchScore score={application.analysis?.matchScore} size="sm" />
      </td>
    </tr>
  );
}
