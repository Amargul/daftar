import { describe, expect, it } from 'vitest';
import {
  addDaysToInput,
  composeEmail,
  emailAdvice,
  findBlanks,
  isFollowUpDue,
  mailtoHref,
  suggestEmail,
  workingDaysSince,
} from './email';
import type { Application, Status } from './types';

// Monday 14 Dec 2026, mid-morning local time.
const now = new Date(2026, 11, 14, 10, 0);
const day = (d: string) => `${d}T00:00:00.000Z`;

function app(status: Status, extra: Partial<Application> = {}): Application {
  return { id: 'x', company: 'TechSurge', role: 'Dev', status, createdAt: day('2026-12-01'), updatedAt: day('2026-12-01'), ...extra };
}

describe('suggestEmail', () => {
  it('suggests asking if the role is open for a saved post', () => {
    expect(suggestEmail(app('saved', { followUpAt: day('2026-12-01') }), now)).toBe('still_open');
  });

  it('suggests a follow-up when the date has come', () => {
    expect(suggestEmail(app('applied', { followUpAt: day('2026-12-14') }), now)).toBe('follow_up');
    expect(suggestEmail(app('interviewing', { followUpAt: day('2026-12-09') }), now)).toBe('follow_up');
  });

  it('suggests a thank-you while interviewing, and a reply otherwise', () => {
    expect(suggestEmail(app('interviewing', { followUpAt: day('2026-12-20') }), now)).toBe('thank_you');
    expect(suggestEmail(app('applied'), now)).toBe('reply');
    expect(suggestEmail(app('rejected', { followUpAt: day('2026-12-01') }), now)).toBe('reply');
  });

  it('never calls a closed application due', () => {
    expect(isFollowUpDue(app('withdrawn', { followUpAt: day('2026-12-01') }), now)).toBe(false);
  });
});

describe('emailAdvice', () => {
  it('warns when a follow-up is early', () => {
    expect(emailAdvice(app('applied', { appliedAt: day('2026-12-10') }), 'follow_up', now)).toBe(
      'It is early: you applied 2 working days ago. Most recruiters expect a follow-up after 5 to 7 working days.',
    );
    expect(emailAdvice(app('applied', { appliedAt: day('2026-12-01') }), 'follow_up', now)).toBeNull();
  });

  it('suggests stopping after two follow-ups', () => {
    const contacts = [
      { kind: 'follow_up' as const, sentAt: day('2026-12-05') },
      { kind: 'follow_up' as const, sentAt: day('2026-12-12') },
    ];
    expect(emailAdvice(app('applied', { contacts }), 'follow_up', now)).toContain('followed up twice');
  });

  it('times a thank-you note', () => {
    expect(emailAdvice(app('interviewing'), 'thank_you', now)).toContain('within a day');
    expect(emailAdvice(app('applied'), 'reply', now)).toBeNull();
  });
});

describe('workingDaysSince', () => {
  it('skips weekends', () => {
    expect(workingDaysSince(day('2026-12-11'), now)).toBe(1); // Fri to Mon
    expect(workingDaysSince(day('2026-12-03'), now)).toBe(7);
  });
});

describe('drafts', () => {
  it('finds each blank once', () => {
    expect(findBlanks('Salary [your expected salary]. [date]', 'Again [date]')).toEqual(['[your expected salary]', '[date]']);
    expect(findBlanks('No blanks here [x]')).toEqual([]);
  });

  it('adds the signature under the body', () => {
    expect(composeEmail('Hi Sana,\n\nThanks.\n', ' Best regards,\nAmar ')).toBe('Hi Sana,\n\nThanks.\n\nBest regards,\nAmar');
    expect(composeEmail('Hi Sana,', '  ')).toBe('Hi Sana,');
  });

  it('builds a mailto link and drops an address that is not one', () => {
    expect(mailtoHref('hr@example.com', 'Re: Salary', 'Hi & bye')).toBe('mailto:hr@example.com?subject=Re%3A%20Salary&body=Hi%20%26%20bye');
    expect(mailtoHref('not an address', 'S', 'B')).toBe('mailto:?subject=S&body=B');
  });

  it('moves a date input by days across a month end', () => {
    expect(addDaysToInput('2026-12-28', 7)).toBe('2027-01-04');
  });
});
