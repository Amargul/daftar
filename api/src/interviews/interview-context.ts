// Builds what the AI sees to prepare questions. This is the privacy boundary: notes, contact details
// and the person's own stories never leave the server here.
import type { ApplicationRow } from '../applications/application.schema.js';
import type { PrepContext } from './interview-coach.js';
import type { InterviewKind } from './interview-kinds.js';

/** The next interview from now, or the most recent one when all are in the past. */
export function nextInterview(row: ApplicationRow, now: Date) {
  const rounds = [...(row.interviews ?? [])].sort(
    (a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime(),
  );
  // Interview times are wall-clock times stored as UTC (see InterviewRound), so compare with UTC wall clock.
  const wallNow = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    now.getHours(),
    now.getMinutes(),
  );
  return (
    rounds.find((round) => round.scheduledAt.getTime() >= wallNow) ??
    rounds.at(-1)
  );
}

export function buildPrepContext(
  row: ApplicationRow,
  kind: InterviewKind | undefined,
  now: Date,
): PrepContext {
  const skills = row.analysis?.requiredSkills ?? [];
  const pick = (importance: 'must' | 'nice') =>
    skills
      .filter((s) => s.importance === importance)
      .map((s) => ({ skill: s.name, has: Boolean(s.matchedWith) }));
  return {
    kind: kind ?? nextInterview(row, now)?.kind ?? 'technical',
    company: row.company,
    role: row.role,
    roleSummary: row.analysis?.summary ?? null,
    mustHave: pick('must'),
    niceToHave: pick('nice'),
  };
}
