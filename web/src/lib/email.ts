// The email writer's product rules, kept as pure functions so they are easy to test:
// which email to suggest, the advice to show, the blanks left to fill, and the final text.
import { daysFromToday } from './format';
import { isOpen } from './pipeline';
import type { Application, EmailKind } from './types';

export const EMAIL_OPTIONS: ReadonlyArray<{ kind: EmailKind; label: string; hint: string }> = [
  { kind: 'follow_up', label: 'Follow up', hint: 'No news since you applied or interviewed.' },
  { kind: 'thank_you', label: 'Thank you', hint: 'Within a day of an interview.' },
  { kind: 'still_open', label: 'Ask if the role is open', hint: 'The job post looks old.' },
  { kind: 'introduce', label: 'Introduce yourself', hint: 'No open post at this company.' },
  { kind: 'reply', label: 'Reply to a message', hint: 'Paste what they wrote.' },
];

/** How a logged email reads in the application's history. */
export const CONTACT_LABELS: Record<EmailKind, string> = {
  follow_up: 'Followed up',
  thank_you: 'Sent a thank-you note',
  still_open: 'Asked if the role is open',
  introduce: 'Introduced yourself',
  reply: 'Replied',
};

/** Examples for the "What to include" box, so people know what helps. */
export const POINTS_EXAMPLES: Record<EmailKind, string> = {
  follow_up: 'For example: I can start in January.',
  thank_you: 'For example: we discussed the checkout redesign.',
  still_open: 'For example: I have built two Shopify apps.',
  introduce: 'Who you are and why this company.',
  reply: 'Your answers, for example: expected salary 250,000, notice period one month.',
};

/** The follow-up date has come (today or earlier) on an application that is still open. */
export function isFollowUpDue(application: Application, now: Date = new Date()): boolean {
  return Boolean(
    application.followUpAt &&
      isOpen(application.status) &&
      application.status !== 'saved' &&
      daysFromToday(application.followUpAt, now) <= 0,
  );
}

/** The email most likely needed right now. */
export function suggestEmail(application: Application, now: Date = new Date()): EmailKind {
  if (application.status === 'saved') return 'still_open';
  if (isFollowUpDue(application, now)) return 'follow_up';
  if (application.status === 'interviewing') return 'thank_you';
  return 'reply';
}

const MS_PER_DAY = 86_400_000;

/** Monday to Friday days after `fromIso`, up to and including today. */
export function workingDaysSince(fromIso: string, now: Date = new Date()): number {
  const from = Math.floor(new Date(fromIso).getTime() / MS_PER_DAY);
  const to = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / MS_PER_DAY);
  let count = 0;
  for (let day = from + 1; day <= to; day++) {
    // Day 0 (1 Jan 1970) was a Thursday, so (day + 4) % 7 is 0 on Sunday and 6 on Saturday.
    const weekday = (day + 4) % 7;
    if (weekday !== 0 && weekday !== 6) count++;
  }
  return count;
}

/** Advice from the research on follow-ups, shown above the form. Null when there is nothing to say. */
export function emailAdvice(application: Application, kind: EmailKind, now: Date = new Date()): string | null {
  if (kind === 'thank_you') return 'Send it within a day of the interview, while they still remember you.';
  if (kind !== 'follow_up') return null;

  const followUps = (application.contacts ?? []).filter((contact) => contact.kind === 'follow_up').length;
  if (followUps >= 2) return 'You have followed up twice. If they stay silent, it may be time to move on.';
  if (!application.appliedAt) return null;
  const days = workingDaysSince(application.appliedAt, now);
  if (days >= 5) return null;
  const when = days === 0 ? 'today' : `${days} working day${days === 1 ? '' : 's'} ago`;
  return `It is early: you applied ${when}. Most recruiters expect a follow-up after 5 to 7 working days.`;
}

/** The blanks still to fill, such as "[your expected salary]", without repeats. */
export function findBlanks(...texts: string[]): string[] {
  const found = texts.join('\n').match(/\[[^\]\n]{2,60}\]/g) ?? [];
  return [...new Set(found)];
}

/** The email as it will be sent: the body, then the signature when there is one. */
export function composeEmail(body: string, signature: string): string {
  const sign = signature.trim();
  return sign ? `${body.trim()}\n\n${sign}` : body.trim();
}

const EMAIL_ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A mailto: link that opens the person's email app with the draft filled in. */
export function mailtoHref(to: string, subject: string, text: string): string {
  const address = EMAIL_ADDRESS.test(to.trim()) ? to.trim() : '';
  return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Today as a date input value (yyyy-mm-dd), in the person's own time zone. */
export function todayInput(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** A date input value moved by whole days. */
export function addDaysToInput(value: string, days: number): string {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
