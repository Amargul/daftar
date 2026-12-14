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

/** True when a follow-up date is before today (compared as UTC dates). */
export function isOverdue(followUpAt?: string | null, now: Date = new Date()): boolean {
  if (!followUpAt) return false;
  return followUpAt.slice(0, 10) < now.toISOString().slice(0, 10);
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
