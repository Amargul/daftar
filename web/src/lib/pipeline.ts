// The stage order and the follow-up list for the whole search.
// Pure functions, so they are easy to test.
import { daysFromToday } from './format';
import type { Application, Status } from './types';

/** The stages in the order an application moves through them. */
export const ACTIVE_STAGES = ['saved', 'applied', 'interviewing', 'offer'] as const satisfies readonly Status[];

/** Applications that still need something from you or from them. */
export function isOpen(status: Status): boolean {
  return status !== 'rejected' && status !== 'withdrawn';
}

/** Follow-ups that are overdue or due within the next 7 days, soonest first (open applications only). */
export function upcomingFollowUps(applications: Application[], now: Date = new Date()): Application[] {
  return applications
    .filter((a) => a.followUpAt && isOpen(a.status) && daysFromToday(a.followUpAt, now) <= 7)
    .sort((a, b) => (a.followUpAt ?? '').localeCompare(b.followUpAt ?? ''));
}
