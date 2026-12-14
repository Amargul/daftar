// Rules for the overview: the question it answers, the register's views and groups.
// Pure functions, so the wording and the ordering are easy to test.
import { daysFromToday, followUpStatus, formatShortDate } from './format';
import { INTERVIEW_KIND_NAMES, interviewLabel, interviewPhrase, interviewTime, upcomingInterviews } from './interview';
import { isOpen, upcomingFollowUps } from './pipeline';
import { STATUSES, type Application, type Status } from './types';

export const VIEWS = ['all', 'active', 'closed'] as const;
export type View = (typeof VIEWS)[number];

/** An unknown or missing ?view= falls back to the full list, so a bad link still works. */
export function parseView(value: string | undefined): View {
  return VIEWS.find((view) => view === value) ?? 'all';
}

/** The register's address: /, /?view=active, /?q=northwind. Empty values are left out. */
export function registerHref(view: View, query = ''): string {
  const params = new URLSearchParams();
  if (view !== 'all') params.set('view', view);
  if (query.trim()) params.set('q', query.trim());
  const text = params.toString();
  return text ? `/?${text}` : '/';
}

export function inView(application: Application, view: View): boolean {
  if (view === 'active') return isOpen(application.status);
  if (view === 'closed') return !isOpen(application.status);
  return true;
}

/** Case-insensitive match on the company or the role. An empty query matches everything. */
export function matchesSearch(application: Application, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return `${application.company} ${application.role}`.toLowerCase().includes(needle);
}

export function viewCounts(applications: Application[]): Record<View, number> {
  const active = applications.filter((a) => isOpen(a.status)).length;
  return { all: applications.length, active, closed: applications.length - active };
}

export function stageCounts(applications: Application[]): Record<Status, number> {
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0])) as Record<Status, number>;
  for (const application of applications) counts[application.status] += 1;
  return counts;
}

/** The register's groups, nearest to a decision first. */
const REGISTER_GROUPS: { key: string; label: string; statuses: Status[] }[] = [
  { key: 'interviewing', label: 'Interviewing', statuses: ['interviewing'] },
  { key: 'offer', label: 'Offer', statuses: ['offer'] },
  { key: 'applied', label: 'Applied', statuses: ['applied'] },
  { key: 'saved', label: 'Saved', statuses: ['saved'] },
  { key: 'closed', label: 'Closed', statuses: ['rejected', 'withdrawn'] },
];

/** Groups in decision order. Empty groups are left out. */
export function groupRegister(applications: Application[]) {
  return REGISTER_GROUPS.map((group) => ({
    ...group,
    applications: applications.filter((a) => group.statuses.includes(a.status)),
  })).filter((group) => group.applications.length > 0);
}

/** A follow-up on an open application, with its day count (negative when overdue). */
export type DueItem = {
  application: Application;
  date: string; // ISO date-time
  days: number;
  label: string; // "5 days overdue", "Due today", "Due tomorrow", "In 3 days"
};

const MAX_ROWS = 3;

/** Open follow-ups overdue or due within 7 days, soonest first. */
export function dueItems(applications: Application[], now: Date = new Date()): DueItem[] {
  return upcomingFollowUps(applications, now).flatMap((application) => {
    const date = application.followUpAt;
    if (!date) return [];
    return [{ application, date, days: daysFromToday(date, now), label: followUpStatus(date, now).label }];
  });
}

/** One line in "Coming up": a follow-up in the next 7 days, or an interview today or in the next 7 days. */
export type ComingItem = {
  key: string;
  application: Application;
  kind: 'follow-up' | 'interview';
  days: number;
  at: string; // ISO date-time, for the order within a day
  label: string; // "In 3 days", "Interview tomorrow, 11:00"
};

export type ChaseSummary = {
  headline: string; // the question, set large
  context: string; // one sentence that explains the headline
  chase: DueItem[]; // overdue or due today, at most 3
  coming: ComingItem[]; // interviews and follow-ups in the next 7 days, at most 3
};

/** Interviews and later follow-ups in one list: soonest day first, and on the same day the interview first. */
function comingUp(followUps: DueItem[], applications: Application[], now: Date): ComingItem[] {
  const interviews: ComingItem[] = upcomingInterviews(applications, now).map(({ application, round, days }) => ({
    key: `interview-${application.id}-${round.scheduledAt}`,
    application,
    kind: 'interview',
    days,
    at: round.scheduledAt,
    label: interviewLabel(round.scheduledAt, now),
  }));
  const later: ComingItem[] = followUps.map((item) => ({
    key: `follow-up-${item.application.id}`,
    application: item.application,
    kind: 'follow-up',
    days: item.days,
    at: item.date,
    label: item.label,
  }));
  return [...interviews, ...later].sort(
    (a, b) => a.days - b.days || (a.kind === b.kind ? a.at.localeCompare(b.at) : a.kind === 'interview' ? -1 : 1),
  );
}

/** Builds the question the overview asks: who to chase today, or a calm line when nothing is due. */
export function chaseSummary(applications: Application[], now: Date = new Date()): ChaseSummary {
  const due = dueItems(applications, now);
  const dueNow = due.filter((item) => item.days <= 0);
  const coming = comingUp(
    due.filter((item) => item.days > 0),
    applications,
    now,
  ).slice(0, MAX_ROWS);
  const first = dueNow[0];

  // An interview today outranks any follow-up: it cannot be moved to tomorrow.
  const interviewToday = upcomingInterviews(applications, now).find((item) => item.days === 0);
  if (interviewToday) {
    const { application, round } = interviewToday;
    const also =
      dueNow.length === 0 ? '' : dueNow.length === 1 ? ' One follow-up is also due.' : ` ${dueNow.length} follow-ups are also due.`;
    return {
      headline: `Interview with ${application.company} today.`,
      context: `${INTERVIEW_KIND_NAMES[round.kind]} at ${interviewTime(round.scheduledAt)}.${also}`,
      chase: dueNow.slice(0, MAX_ROWS),
      coming,
    };
  }

  if (!first) {
    return {
      headline: 'Nothing to chase today.',
      context: nextUpSentence(coming, applications, now),
      chase: [],
      coming,
    };
  }

  // The list is sorted, so the first item is the most overdue one.
  const when = first.days < 0 ? `was due on ${formatShortDate(first.date)}` : 'is due today';
  const others = dueNow.length - 1;
  const more = others > 0 ? `, and ${others} more ${others === 1 ? 'is' : 'are'} due or overdue` : '';
  return {
    headline: `Chase ${first.application.company} today.`,
    context: `The follow-up ${when}${more}.`,
    chase: dueNow.slice(0, MAX_ROWS),
    coming,
  };
}

function nextUpSentence(coming: ComingItem[], applications: Application[], now: Date): string {
  const next = coming[0];
  if (next?.kind === 'interview') return `Next up is your ${next.application.company} interview ${interviewPhrase(next.at, now)}.`;
  if (next) return `Next up is ${next.application.company} on ${formatShortDate(next.at)}.`;
  const hasFollowUps = applications.some((a) => a.followUpAt && isOpen(a.status));
  return hasFollowUps ? 'No follow-ups are due this week.' : 'Set a follow-up date on an application to see it here.';
}

const todayFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC', // the same calendar day the follow-up maths uses
});

/** "Mon 14 Dec 2026". */
export function todayLabel(now: Date = new Date()): string {
  return todayFormat.format(now);
}
