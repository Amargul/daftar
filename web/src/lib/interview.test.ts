import { describe, expect, it } from 'vitest';
import { interviewLabel, interviewPhrase, interviewWhen, isoToWallClock, nextRound, outlineSteps, upcomingInterviews, wallClockToIso } from './interview';
import { parseStories } from './stories-storage';
import type { Application, Status } from './types';

const now = new Date('2026-12-14T08:00:00.000Z');
function app(status: Status, interviews: Application['interviews']): Application {
  return { id: status, company: 'TechSurge', role: 'Dev', status, interviews, createdAt: now.toISOString(), updatedAt: now.toISOString() };
}

describe('interview times', () => {
  it('keeps the typed wall-clock time', () => {
    expect(wallClockToIso('2026-12-17T11:00')).toBe('2026-12-17T11:00:00Z');
    expect(wallClockToIso('17 Dec')).toBeNull();
    expect(isoToWallClock('2026-12-17T11:00:00.000Z')).toBe('2026-12-17T11:00');
  });

  it('reads as today, tomorrow or a short date with the time', () => {
    expect(interviewWhen('2026-12-14T15:30:00.000Z', now)).toBe('Today, 15:30');
    expect(interviewWhen('2026-12-15T09:00:00.000Z', now)).toBe('Tomorrow, 09:00');
    expect(interviewWhen('2026-12-17T11:00:00.000Z', now)).toBe('Thu 17 Dec, 11:00');
  });
});

describe('rounds', () => {
  const rounds = [
    { scheduledAt: '2026-12-20T11:00:00.000Z', kind: 'final' as const },
    { scheduledAt: '2026-12-10T11:00:00.000Z', kind: 'hr' as const },
    { scheduledAt: '2026-12-16T11:00:00.000Z', kind: 'technical' as const },
  ];

  it('finds the next round from today', () => {
    expect(nextRound(app('interviewing', rounds), now)?.kind).toBe('technical');
    expect(nextRound(app('interviewing', [rounds[1]]), now)).toBeUndefined();
  });

  it('lists rounds within a week for open applications only, soonest first', () => {
    const list = upcomingInterviews([app('interviewing', rounds), app('rejected', rounds)], now);
    expect(list.map((i) => i.round.kind)).toEqual(['technical', 'final']);
  });
});

describe('stories', () => {
  it('always gives three slots and survives bad saved data', () => {
    expect(parseStories(null)).toHaveLength(3);
    expect(parseStories('not json')[0].title).toBe('');
    expect(parseStories(JSON.stringify([{ title: 'Checkout bug' }]))[0]).toMatchObject({ title: 'Checkout bug', result: '' });
  });
});

describe('wording', () => {
  it('reads naturally inside a sentence and in a short list', () => {
    expect(interviewPhrase('2026-12-14T15:30:00.000Z', now)).toBe('today at 15:30');
    expect(interviewPhrase('2026-12-17T11:00:00.000Z', now)).toBe('on Thu 17 Dec at 11:00');
    expect(interviewLabel('2026-12-15T09:00:00.000Z', now)).toBe('Interview tomorrow, 09:00');
    expect(interviewLabel('2026-12-17T11:00:00.000Z', now)).toBe('Interview Thu 17 Dec, 11:00');
  });

  it('splits a numbered answer plan into steps, and keeps a plain one whole', () => {
    expect(outlineSteps('1. Explain the trade-off. 2. Mention ISR for 10 pages. 3) Describe [your cache].')).toEqual([
      'Explain the trade-off.',
      'Mention ISR for 10 pages.',
      'Describe [your cache].',
    ]);
    expect(outlineSteps('Start with the result, then explain how you got there.')).toEqual([
      'Start with the result, then explain how you got there.',
    ]);
  });
});
