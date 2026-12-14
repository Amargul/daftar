// Small display helpers. Pure functions, so they are easy to test.

// Dates are shown in UTC: a date picked as "2026-12-11" is stored as midnight UTC,
// and showing it in local time could move it to the day before.
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "11 Dec 2026", or "-" when there is no date. */
export function formatDate(iso?: string | null): string {
  if (!iso) return '-';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '-' : dateFormat.format(date);
}

/** The value for an <input type="date">: "2026-12-11", or "" when empty. */
export function toDateInput(iso?: string | null): string {
  return iso ? iso.slice(0, 10) : '';
}

/** "11 Dec": the short form for tight columns (the year is in the tooltip). */
const shortDateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function formatShortDate(iso?: string | null): string {
  if (!iso) return '-';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '-' : shortDateFormat.format(date);
}

/** Whole days from today to a date (negative when the date has passed), comparing UTC dates. */
export function daysFromToday(iso: string, now: Date = new Date()): number {
  const day = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((day - today) / 86_400_000);
}

export type FollowUpTone = 'overdue' | 'today' | 'soon' | 'later';

/** How a follow-up date reads in the UI: "5 days overdue", "Due today", "Due tomorrow", "In 6 days". */
export function followUpStatus(followUpAt: string, now: Date = new Date()): { label: string; tone: FollowUpTone } {
  const days = daysFromToday(followUpAt, now);
  if (days < 0) {
    const late = -days;
    return { label: late === 1 ? '1 day overdue' : `${late} days overdue`, tone: 'overdue' };
  }
  if (days === 0) return { label: 'Due today', tone: 'today' };
  if (days === 1) return { label: 'Due tomorrow', tone: 'soon' };
  if (days <= 7) return { label: `In ${days} days`, tone: 'soon' };
  return { label: formatShortDate(followUpAt), tone: 'later' };
}

export type ScoreBand = 'strong' | 'fair' | 'weak';

/** Groups a 0-100 match score so the UI can add a word and a colour next to the number. */
export function scoreBand(score: number): ScoreBand {
  if (score >= 70) return 'strong';
  if (score >= 40) return 'fair';
  return 'weak';
}

export const SCORE_BAND_LABELS: Record<ScoreBand, string> = {
  strong: 'Strong match',
  fair: 'Partial match',
  weak: 'Weak match',
};
