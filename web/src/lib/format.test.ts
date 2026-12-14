import { describe, expect, it } from 'vitest';
import { formatDate, isOverdue, scoreBand, toDateInput } from './format';

describe('formatDate', () => {
  it('shows a date-only value on the same day, whatever the local time zone', () => {
    expect(formatDate('2026-12-11T00:00:00.000Z')).toBe('11 Dec 2026');
  });

  it('shows "-" for a missing or broken date', () => {
    expect(formatDate(undefined)).toBe('-');
    expect(formatDate('not a date')).toBe('-');
  });
});

describe('toDateInput', () => {
  it('gives the yyyy-mm-dd value a date input needs', () => {
    expect(toDateInput('2026-12-11T00:00:00.000Z')).toBe('2026-12-11');
    expect(toDateInput(undefined)).toBe('');
  });
});

describe('isOverdue', () => {
  const now = new Date('2026-12-11T09:00:00.000Z');

  it('is true only for a follow-up date before today', () => {
    expect(isOverdue('2026-12-10T00:00:00.000Z', now)).toBe(true);
    expect(isOverdue('2026-12-11T00:00:00.000Z', now)).toBe(false);
    expect(isOverdue('2026-12-12T00:00:00.000Z', now)).toBe(false);
    expect(isOverdue(undefined, now)).toBe(false);
  });
});

describe('scoreBand', () => {
  it('groups scores at 70 and 40', () => {
    expect(scoreBand(100)).toBe('strong');
    expect(scoreBand(70)).toBe('strong');
    expect(scoreBand(69)).toBe('fair');
    expect(scoreBand(40)).toBe('fair');
    expect(scoreBand(39)).toBe('weak');
    expect(scoreBand(0)).toBe('weak');
  });
});
