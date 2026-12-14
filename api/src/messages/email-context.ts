// Builds what the AI sees for one draft, from the stored application and the request.
// This is the privacy boundary: only the fields listed in EmailContext leave the server.
import type {
  ApplicationRow,
  ApplicationStatus,
} from '../applications/application.schema.js';
import type { EmailContext } from './email-writer.js';
import type { EmailKind } from './email-kinds.js';
import { redactContactDetails } from './redact.js';

export type DraftRequest = {
  kind: EmailKind;
  message?: string;
  recipientName?: string;
  points?: string;
};

const STAGE_LABELS: Record<ApplicationStatus, string> = {
  saved: 'Saved (not applied yet)',
  applied: 'Applied',
  interviewing: 'Interviewing',
  offer: 'Offer',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};

// Stored dates are calendar days at midnight UTC, so they are read in UTC to keep the same day.
const DAY = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const MS_PER_DAY = 86_400_000;
const MAX_SKILLS_SHOWN = 6;

function utcDay(date: Date): number {
  return Math.floor(date.getTime() / MS_PER_DAY);
}

/** Monday to Friday days after `from`, up to and including `to`. 0 when `to` is not later. */
export function workingDaysBetween(from: Date, to: Date): number {
  let count = 0;
  for (let day = utcDay(from) + 1; day <= utcDay(to); day++) {
    // 1 Jan 1970 (day 0) was a Thursday, so (day + 4) % 7 gives 0 for Sunday and 6 for Saturday.
    const weekday = (day + 4) % 7;
    if (weekday !== 0 && weekday !== 6) count++;
  }
  return count;
}

export function buildEmailContext(
  row: ApplicationRow,
  request: DraftRequest,
  now: Date,
): EmailContext {
  const skills = row.analysis?.requiredSkills ?? [];
  const has = (importance: 'must' | 'nice') =>
    skills
      .filter((skill) => skill.importance === importance && skill.matchedWith)
      .map((skill) => skill.name);

  return {
    kind: request.kind,
    company: row.company,
    role: row.role,
    stage: STAGE_LABELS[row.status],
    appliedOn: row.appliedAt ? DAY.format(row.appliedAt) : null,
    workingDaysSinceApplied: row.appliedAt
      ? workingDaysBetween(row.appliedAt, now)
      : null,
    roleSummary: row.analysis?.summary ?? null,
    candidateHas: [...has('must'), ...has('nice')].slice(0, MAX_SKILLS_SHOWN),
    recipientName: request.recipientName ?? null,
    followUpsSent: (row.contacts ?? []).filter(
      (contact) => contact.kind === 'follow_up',
    ).length,
    today: DAY.format(now),
    points: request.points ? redactContactDetails(request.points) : null,
    theirMessage: request.message
      ? redactContactDetails(request.message)
      : null,
  };
}
