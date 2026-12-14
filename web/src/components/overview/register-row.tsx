// One application in the register. The whole row is a link.
// Wide screens (1024px and up) show one table row. Below that, the company sits on top with the match
// score beside it, and the other values form a grid of labelled pairs: two across on phones, four on tablets.
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Chip } from '@/components/ui/chip';
import { followUpStatus, formatShortDate } from '@/lib/format';
import { STATUS_LABELS, type Application } from '@/lib/types';

/** The register's column widths on wide screens, shared with the heading row in RegisterList. */
export const REGISTER_COLUMNS =
  'lg:grid-cols-[minmax(0,4fr)_minmax(0,2fr)_minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,2fr)_minmax(6.5rem,1fr)]';

// A match this high earns the gold chip. Gold is kept rare, so lower scores stay plain numbers.
const GOLD_MATCH = 85;
// Only the first six rows enter with a stagger (24ms apart); the rest appear together.
const STAGGER_LIMIT = 5;

export function RegisterRow({ application, index, now }: { application: Application; index: number; now: Date }) {
  const style = { '--i': Math.min(index, STAGGER_LIMIT) } as CSSProperties;
  const score = application.analysis?.matchScore;

  return (
    <li className="border-b border-rule last:border-b-0">
      <Link
        href={`/applications/${application.id}`}
        style={style}
        className={`group grid animate-[row-in_280ms_var(--ease-out)_both] grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-4 py-4 transition-colors duration-150 ease-out [animation-delay:calc(var(--i)*24ms)] hover:bg-tint lg:items-center lg:gap-y-0 lg:px-3 lg:py-3.5 ${REGISTER_COLUMNS}`}
      >
        <div className="min-w-0">
          <p className="font-serif text-[22px] leading-tight wrap-break-word text-ink underline-offset-4 group-hover:underline">
            {application.company}
          </p>
          <p className="mt-0.5 text-[14px] text-muted">{application.role}</p>
        </div>

        {/* Below 1024px this wrapper is the grid of labelled pairs; on wide screens it dissolves so
            each value becomes a column of the row. */}
        <div className="col-span-2 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 lg:contents">
          <Cell label="Stage">{STATUS_LABELS[application.status]}</Cell>

          <Cell label="Location">{application.location || <Muted>Not set</Muted>}</Cell>

          <Cell label="Applied">
            <span className="tnum">{application.appliedAt ? formatShortDate(application.appliedAt) : <Muted>Not yet</Muted>}</span>
          </Cell>

          <Cell label="Follow-up">
            <FollowUp application={application} now={now} />
          </Cell>
        </div>

        <Cell label="Match" className="col-start-2 row-start-1 text-right whitespace-nowrap lg:col-start-6">
          {score === undefined ? (
            <Muted>Not checked</Muted>
          ) : score >= GOLD_MATCH ? (
            <Chip variant="score">{score}</Chip>
          ) : (
            <span className="font-semibold tnum">{score}</span>
          )}
        </Cell>
      </Link>
    </li>
  );
}

function Cell({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={`min-w-0 text-[15px] ${className}`}>
      {/* The column headings above the list do this job on wide screens. */}
      <span className="block text-[13px] text-muted lg:hidden">{label}</span>
      {children}
    </div>
  );
}

function FollowUp({ application, now }: { application: Application; now: Date }) {
  if (!application.followUpAt) return <Muted>None set</Muted>;
  const { label, tone } = followUpStatus(application.followUpAt, now);
  if (tone !== 'overdue') return <span className="tnum">{label}</span>;
  return (
    <>
      <Chip variant="overdue">{label}</Chip>
      <span className="mt-1.5 block text-[13px] text-muted tnum">Due {formatShortDate(application.followUpAt)}</span>
    </>
  );
}

function Muted({ children }: { children: ReactNode }) {
  return <span className="text-muted">{children}</span>;
}
