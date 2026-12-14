// Interview prep rules, kept as pure functions so they are easy to test.
import { daysFromToday } from './format';
import { isOpen } from './pipeline';
import type { Application, ChecklistKey, InterviewKind, InterviewQuestion, InterviewRound } from './types';

export const INTERVIEW_KIND_LABELS: Record<InterviewKind, string> = {
  hr: 'HR call',
  technical: 'Technical',
  final: 'Final round',
  other: 'Other',
};

/** How the kind reads inside a sentence: "Technical interview at 11:00." */
export const INTERVIEW_KIND_NAMES: Record<InterviewKind, string> = {
  hr: 'HR call',
  technical: 'Technical interview',
  final: 'Final round',
  other: 'Interview',
};

export const QUESTION_CATEGORY_LABELS: Record<InterviewQuestion['category'], string> = {
  technical: 'Technical',
  behavioural: 'Behavioural',
  role: 'About the role',
  company: 'About the company',
};

/** The prep checklist, in the order a careful candidate does it. */
export const CHECKLIST: ReadonlyArray<{ key: ChecklistKey; label: string; hint: string }> = [
  { key: 'research-company', label: 'Read their website and recent news', hint: 'What they sell, who uses it, anything new this year.' },
  { key: 'find-interviewer', label: 'Look up who is interviewing you', hint: 'Their role and background on LinkedIn.' },
  { key: 'prepare-stories', label: 'Prepare three stories', hint: 'Situation, Task, Action, Result, with a real number where you can.' },
  { key: 'review-gaps', label: 'Brush up on the gaps', hint: 'The skills the post asks for that you do not list yet.' },
  { key: 'questions-ready', label: 'Have your questions ready', hint: 'Three questions to ask at the end.' },
  { key: 'test-setup', label: 'Test camera, microphone and internet', hint: 'Join the call link five minutes early.' },
  { key: 'cv-open', label: 'Keep your CV and this page open', hint: 'So you can glance at your stories and questions.' },
];

/** "2026-12-17T11:00" from a datetime-local input becomes "2026-12-17T11:00:00Z" (wall-clock time kept as UTC). */
export function wallClockToIso(value: string): string | null {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00Z` : null;
}

/** The value for a datetime-local input: "2026-12-17T11:00". */
export function isoToWallClock(iso: string): string {
  return iso.slice(0, 16);
}

const whenFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });

/** "11:00" (24-hour), read from the stored wall-clock time. */
export function interviewTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

/** "Today, 11:00", "Tomorrow, 11:00", or "Thu 17 Dec, 11:00". */
export function interviewWhen(iso: string, now: Date = new Date()): string {
  const days = daysFromToday(iso, now);
  const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : whenFormat.format(new Date(iso));
  return `${day}, ${interviewTime(iso)}`;
}

/** "today at 11:00", "tomorrow at 11:00" or "on Thu 17 Dec at 11:00", for sentences. */
export function interviewPhrase(iso: string, now: Date = new Date()): string {
  const days = daysFromToday(iso, now);
  const day = days === 0 ? 'today' : days === 1 ? 'tomorrow' : `on ${whenFormat.format(new Date(iso))}`;
  return `${day} at ${interviewTime(iso)}`;
}

/** "Interview today, 11:00" or "Interview Thu 17 Dec, 11:00", for short lists. */
export function interviewLabel(iso: string, now: Date = new Date()): string {
  const when = interviewWhen(iso, now);
  const days = daysFromToday(iso, now);
  return `Interview ${days === 0 || days === 1 ? when.charAt(0).toLowerCase() + when.slice(1) : when}`;
}

/**
 * An answer plan as steps. The AI often writes "1. Explain ... 2. Mention ..." on one line;
 * that becomes ["Explain ...", "Mention ..."]. A plan without numbers stays one step.
 */
export function outlineSteps(outline: string): string[] {
  const text = outline.trim();
  if (!/^1[.)]\s/.test(text)) return [text];
  return text
    .split(/\s*(?:^|\s)\d{1,2}[.)]\s+/)
    .map((step) => step.trim())
    .filter(Boolean);
}

/** Rounds sorted by time. */
export function sortRounds(rounds: InterviewRound[] = []): InterviewRound[] {
  return [...rounds].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

/** The next round today or later, if any. */
export function nextRound(application: Application, now: Date = new Date()): InterviewRound | undefined {
  return sortRounds(application.interviews).find((round) => daysFromToday(round.scheduledAt, now) >= 0);
}

/** Open applications with an interview today or within 7 days, soonest first. */
export function upcomingInterviews(applications: Application[], now: Date = new Date()) {
  return applications
    .filter((a) => isOpen(a.status))
    .flatMap((application) =>
      (application.interviews ?? [])
        .filter((round) => {
          const days = daysFromToday(round.scheduledAt, now);
          return days >= 0 && days <= 7;
        })
        .map((round) => ({ application, round, days: daysFromToday(round.scheduledAt, now) })),
    )
    .sort((a, b) => a.round.scheduledAt.localeCompare(b.round.scheduledAt));
}

