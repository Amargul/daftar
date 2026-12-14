// The facts as ruled rows. The job post link opens in a new tab without sending this page's address.
import type { ReactNode } from 'react';
import { Chip } from '@/components/ui/chip';
import { formatDate, type FollowUpTone } from '@/lib/format';
import type { Application } from '@/lib/types';

/** "jobs.example.com/careers/123" shows as "jobs.example.com": the full link is in the href. */
function linkLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-4 border-b border-rule py-4">
      <dt className="text-[14px] text-muted">{label}</dt>
      <dd className="min-w-0 text-[15px] break-words">{children}</dd>
    </div>
  );
}

const none = <span className="text-muted">Not set</span>;

export function Facts({
  application,
  followUp,
}: {
  application: Application;
  followUp: { label: string; tone: FollowUpTone } | null;
}) {
  return (
    <section aria-labelledby="facts-title">
      <h2 id="facts-title" className="font-serif text-[22px] leading-12 font-medium">
        Facts
      </h2>
      <dl className="mt-4 border-t border-rule">
        <Row label="Location">{application.location || none}</Row>
        <Row label="Applied">
          <span className="tnum">{application.appliedAt ? formatDate(application.appliedAt) : 'Not set'}</span>
        </Row>
        <Row label="Follow-up">
          {application.followUpAt ? (
            <span className="flex flex-col items-start gap-2">
              <span className="tnum">{formatDate(application.followUpAt)}</span>
              {followUp?.tone === 'overdue' ? <Chip variant="overdue">{followUp.label}</Chip> : null}
            </span>
          ) : (
            none
          )}
        </Row>
        <Row label="Job post">
          {application.jobUrl ? (
            <a
              href={application.jobUrl}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-anchor underline underline-offset-4 decoration-rule-strong hover:decoration-anchor"
            >
              {linkLabel(application.jobUrl)}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            none
          )}
        </Row>
        <Row label="Notes">
          {application.notes ? <span className="whitespace-pre-line">{application.notes}</span> : none}
        </Row>
      </dl>
    </section>
  );
}
