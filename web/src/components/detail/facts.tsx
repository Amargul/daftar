// The facts as ruled rows. The job post link opens in a new tab without sending this page's address.
import type { ReactNode } from 'react';
import { Chip } from '@/components/ui/chip';
import { CONTACT_LABELS } from '@/lib/email';
import Link from 'next/link';
import { formatDate, formatShortDate, type FollowUpTone } from '@/lib/format';
import { INTERVIEW_KIND_LABELS, interviewWhen, nextRound } from '@/lib/interview';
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

// The history shows the newest few emails; older ones are counted, not listed.
const HISTORY_SHOWN = 3;

/** The emails logged with "I sent it", newest first. */
function History({ application }: { application: Application }) {
  const contacts = [...(application.contacts ?? [])].reverse();
  if (contacts.length === 0) return <span className="text-muted">No emails logged yet</span>;
  const older = contacts.length - HISTORY_SHOWN;
  return (
    <ul className="flex flex-col gap-1">
      {contacts.slice(0, HISTORY_SHOWN).map((contact, index) => (
        <li key={`${contact.sentAt}-${index}`}>
          {CONTACT_LABELS[contact.kind]}, <span className="tnum">{formatShortDate(contact.sentAt)}</span>
        </li>
      ))}
      {older > 0 ? <li className="text-muted">and {older} earlier</li> : null}
    </ul>
  );
}

const linkClasses = 'font-medium text-anchor underline underline-offset-4 decoration-rule-strong hover:decoration-anchor';

/** The next interview and a way into the prep page. */
function Interview({ application, now }: { application: Application; now: Date }) {
  const next = nextRound(application, now);
  const href = `/applications/${application.id}/interview`;
  return (
    <span className="flex flex-col items-start gap-1">
      {next ? (
        <>
          <span className="tnum">{interviewWhen(next.scheduledAt, now)}</span>
          <span className="text-[14px] text-muted">
            {INTERVIEW_KIND_LABELS[next.kind]}
            {next.withWhom ? `, with ${next.withWhom}` : ''}
          </span>
        </>
      ) : (
        <span className="text-muted">None booked</span>
      )}
      <Link href={href} className={`mt-1 ${linkClasses}`}>
        {next ? 'Open interview prep' : 'Add an interview'}
      </Link>
    </span>
  );
}

export function Facts({
  application,
  followUp,
  now,
}: {
  application: Application;
  followUp: { label: string; tone: FollowUpTone } | null;
  now: Date;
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
        <Row label="Interview">
          <Interview application={application} now={now} />
        </Row>
        <Row label="Job post">
          {application.jobUrl ? (
            <a
              href={application.jobUrl}
              target="_blank"
              rel="noreferrer"
              className={linkClasses}
            >
              {linkLabel(application.jobUrl)}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            none
          )}
        </Row>
        <Row label="History">
          <History application={application} />
        </Row>
        <Row label="Notes">
          {application.notes ? <span className="whitespace-pre-line">{application.notes}</span> : none}
        </Row>
      </dl>
    </section>
  );
}
