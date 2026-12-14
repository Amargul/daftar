// The emerald band: who to chase today (numbered, overdue first) and what comes up this week
// (interviews and follow-ups; an interview row opens its prep page).
// Rows are whole links, so the whole line is one target on touch screens.
import Link from 'next/link';
import { Chip } from '@/components/ui/chip';
import { formatShortDate } from '@/lib/format';
import type { ComingItem, DueItem } from '@/lib/overview';
import { STATUS_LABELS } from '@/lib/types';

export function ChaseToday({ chase, coming }: { chase: DueItem[]; coming: ComingItem[] }) {
  return (
    <section aria-labelledby="chase-heading" className="on-anchor mt-12 bg-anchor text-on-anchor">
      <div className="mx-auto grid w-full max-w-300 gap-12 px-5 py-12 md:px-8 lg:grid-cols-12 lg:gap-x-12">
        <div className="lg:col-span-8">
          <h2 id="chase-heading" className="font-serif text-[32px] leading-tight">
            Chase today
          </h2>
          {chase.length === 0 ? (
            <p className="mt-6 border-t border-on-anchor-rule pt-6 text-[15px] text-on-anchor-muted">
              Nothing is due today or overdue.
            </p>
          ) : (
            <ol className="mt-6 border-t border-on-anchor-rule">
              {chase.map((item, i) => (
                <ChaseRow key={item.application.id} item={item} number={i + 1} />
              ))}
            </ol>
          )}
        </div>

        <div className="lg:col-span-4">
          {/* Same line box as "Chase today" (32px at 1.25 = 40px), so both lists start on one line. */}
          <h3 className="font-serif text-[24px] leading-10">Coming up</h3>
          {coming.length === 0 ? (
            <p className="mt-6 border-t border-on-anchor-rule pt-6 text-[15px] text-on-anchor-muted">
              Nothing else is due this week.
            </p>
          ) : (
            <ul className="mt-6 border-b border-on-anchor-rule">
              {coming.map((item) => (
                <li key={item.key} className="border-t border-on-anchor-rule">
                  <Link
                    href={
                      item.kind === 'interview'
                        ? `/applications/${item.application.id}/interview`
                        : `/applications/${item.application.id}`
                    }
                    className="flex items-baseline justify-between gap-4 py-4 hover:underline underline-offset-4"
                  >
                    <span className="font-serif text-[20px] leading-tight">{item.application.company}</span>
                    <span className={`shrink-0 text-right text-[14px] tnum ${item.kind === 'interview' ? 'text-on-anchor' : 'text-on-anchor-muted'}`}>
                      {item.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function ChaseRow({ item, number }: { item: DueItem; number: number }) {
  const { application } = item;
  const overdue = item.days < 0;
  return (
    <li className="border-b border-on-anchor-rule">
      <Link
        href={`/applications/${application.id}`}
        className="group grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 py-5 md:grid-cols-[32px_minmax(0,1fr)_auto] md:items-center"
      >
        {/* Sits on the company name's line, not the middle of the row. */}
        <span className="self-start pt-2 text-[14px] text-on-anchor-muted tnum">{number}</span>
        <div className="col-start-2 min-w-0">
          <p className="font-serif text-[24px] leading-tight group-hover:underline underline-offset-4">{application.company}</p>
          <p className="mt-1 text-[14px] text-on-anchor-muted">
            {application.role}, {STATUS_LABELS[application.status].toLowerCase()}.
          </p>
        </div>
        <div className="col-start-2 mt-3 md:col-start-3 md:row-start-1 md:mt-0 md:text-right">
          {overdue ? (
            <>
              <Chip variant="overdue">{item.label}</Chip>
              <span className="mt-1.5 block text-[14px] text-on-anchor-muted tnum">Due {formatShortDate(item.date)}</span>
            </>
          ) : (
            <span className="text-[15px]">{item.label}</span>
          )}
        </div>
      </Link>
    </li>
  );
}
