import { describe, expect, it } from 'vitest';
import { daysFromToday, followUpStatus } from './format';
import { upcomingFollowUps } from './pipeline';
import type { Application, Status } from './types';

const now = new Date('2026-12-14T15:00:00.000Z');
const day = (d: string) => `${d}T00:00:00.000Z`;

function app(company: string, status: Status, followUpAt?: string): Application {
  return { id: company, company, role: 'Engineer', status, followUpAt, createdAt: day('2026-12-01'), updatedAt: day('2026-12-01') };
}

describe('follow-up wording', () => {
  it('counts whole days from today', () => {
    expect(daysFromToday(day('2026-12-14'), now)).toBe(0);
    expect(daysFromToday(day('2026-12-09'), now)).toBe(-5);
    expect(daysFromToday(day('2026-12-21'), now)).toBe(7);
  });

  it('says overdue, today, tomorrow, in N days, or the date', () => {
    expect(followUpStatus(day('2026-12-09'), now)).toEqual({ label: '5 days overdue', tone: 'overdue' });
    expect(followUpStatus(day('2026-12-13'), now)).toEqual({ label: '1 day overdue', tone: 'overdue' });
    expect(followUpStatus(day('2026-12-14'), now)).toEqual({ label: 'Due today', tone: 'today' });
    expect(followUpStatus(day('2026-12-15'), now)).toEqual({ label: 'Due tomorrow', tone: 'soon' });
    expect(followUpStatus(day('2026-12-20'), now)).toEqual({ label: 'In 6 days', tone: 'soon' });
    expect(followUpStatus(day('2026-12-30'), now)).toEqual({ label: '30 Dec', tone: 'later' });
  });
});

describe('pipeline', () => {
  const apps = [
    app('Northwind Labs', 'interviewing', day('2026-12-09')),
    app('Bluecrest', 'applied', day('2026-12-16')),
    app('Kestrel', 'offer', day('2026-12-30')),
    app('Meridian', 'rejected', day('2026-12-01')),
    app('Orbit', 'saved'),
  ];

  it('lists open follow-ups due within a week, soonest first, skipping closed ones', () => {
    expect(upcomingFollowUps(apps, now).map((a) => a.company)).toEqual(['Northwind Labs', 'Bluecrest']);
  });
});
