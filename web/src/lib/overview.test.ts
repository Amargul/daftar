import { describe, expect, it } from 'vitest';
import { chaseSummary, groupRegister, matchesSearch, parseView, registerHref, stageCounts, viewCounts, inView } from './overview';
import type { Application, Status } from './types';

const now = new Date('2026-12-14T15:00:00.000Z');
const day = (d: string) => `${d}T00:00:00.000Z`;

function app(company: string, status: Status, followUpAt?: string, role = 'Engineer'): Application {
  return { id: company, company, role, status, followUpAt, createdAt: day('2026-12-01'), updatedAt: day('2026-12-01') };
}

describe('view and search', () => {
  it('falls back to all for unknown views', () => {
    expect(parseView('active')).toBe('active');
    expect(parseView('nope')).toBe('all');
    expect(parseView(undefined)).toBe('all');
  });

  it('builds the register address and leaves out empty parts', () => {
    expect(registerHref('all')).toBe('/');
    expect(registerHref('active', '  ')).toBe('/?view=active');
    expect(registerHref('closed', ' north ')).toBe('/?view=closed&q=north');
  });

  it('splits open and closed applications', () => {
    const apps = [app('A', 'saved'), app('B', 'rejected'), app('C', 'offer')];
    expect(viewCounts(apps)).toEqual({ all: 3, active: 2, closed: 1 });
    expect(inView(apps[1], 'closed')).toBe(true);
    expect(inView(apps[1], 'active')).toBe(false);
  });

  it('matches the company or the role, ignoring case', () => {
    const northwind = app('Northwind Labs', 'applied', undefined, 'React Developer');
    expect(matchesSearch(northwind, 'northwind')).toBe(true);
    expect(matchesSearch(northwind, 'REACT')).toBe(true);
    expect(matchesSearch(northwind, 'kestrel')).toBe(false);
    expect(matchesSearch(northwind, '  ')).toBe(true);
  });
});

describe('register groups', () => {
  it('orders groups by decision and folds rejected and withdrawn into Closed', () => {
    const apps = [app('S', 'saved'), app('W', 'withdrawn'), app('I', 'interviewing'), app('R', 'rejected'), app('O', 'offer')];
    const groups = groupRegister(apps);
    expect(groups.map((g) => g.label)).toEqual(['Interviewing', 'Offer', 'Saved', 'Closed']);
    expect(groups[3].applications.map((a) => a.company)).toEqual(['W', 'R']);
  });

  it('counts each stage', () => {
    const counts = stageCounts([app('A', 'saved'), app('B', 'saved'), app('C', 'offer')]);
    expect(counts).toEqual({ saved: 2, applied: 0, interviewing: 0, offer: 1, rejected: 0, withdrawn: 0 });
  });
});

describe('chase summary', () => {
  it('asks who to chase when a follow-up is overdue', () => {
    const apps = [app('Northwind Labs', 'interviewing', day('2026-12-09')), app('Bluecrest', 'applied', day('2026-12-14'))];
    const summary = chaseSummary(apps, now);
    expect(summary.headline).toBe('Chase Northwind Labs today.');
    expect(summary.context).toBe('The follow-up was due on 9 Dec, and 1 more is due or overdue.');
    expect(summary.chase.map((item) => item.application.company)).toEqual(['Northwind Labs', 'Bluecrest']);
    expect(summary.chase[0].label).toBe('5 days overdue');
  });

  it('uses the due-today wording when nothing is overdue', () => {
    const summary = chaseSummary([app('Bluecrest', 'applied', day('2026-12-14'))], now);
    expect(summary.headline).toBe('Chase Bluecrest today.');
    expect(summary.context).toBe('The follow-up is due today.');
  });

  it('stays calm when nothing is due, and names the next follow-up', () => {
    const summary = chaseSummary([app('Kestrel', 'offer', day('2026-12-16'))], now);
    expect(summary.headline).toBe('Nothing to chase today.');
    expect(summary.context).toBe('Next up is Kestrel on 16 Dec.');
    expect(summary.chase).toEqual([]);
    expect(summary.coming).toHaveLength(1);
  });

  it('says when nothing is due this week, or when no follow-up dates exist', () => {
    expect(chaseSummary([app('Orbit', 'saved', day('2026-12-30'))], now).context).toBe('No follow-ups are due this week.');
    expect(chaseSummary([app('Orbit', 'saved')], now).context).toBe('Set a follow-up date on an application to see it here.');
  });

  it('keeps at most three chase rows and three coming rows, and ignores closed applications', () => {
    const apps = [
      app('A', 'applied', day('2026-12-10')),
      app('B', 'applied', day('2026-12-11')),
      app('C', 'applied', day('2026-12-12')),
      app('D', 'applied', day('2026-12-13')),
      app('E', 'applied', day('2026-12-14')),
      app('F', 'applied', day('2026-12-15')),
      app('G', 'applied', day('2026-12-16')),
      app('H', 'applied', day('2026-12-17')),
      app('X', 'rejected', day('2026-12-09')),
    ];
    const summary = chaseSummary(apps, now);
    expect(summary.chase).toHaveLength(3);
    expect(summary.coming.map((item) => item.application.company)).toEqual(['F', 'G', 'H']);
    expect(summary.context).toBe('The follow-up was due on 10 Dec, and 4 more are due or overdue.');
  });

  it('puts an interview today in the headline, ahead of any follow-up', () => {
    const interviewing = {
      ...app('Northwind Labs', 'interviewing'),
      interviews: [{ scheduledAt: '2026-12-14T11:00:00.000Z', kind: 'technical' as const, withWhom: 'Sana' }],
    };
    const summary = chaseSummary([interviewing, app('Bluecrest', 'applied', day('2026-12-12'))], now);
    expect(summary.headline).toBe('Interview with Northwind Labs today.');
    expect(summary.context).toBe('Technical interview at 11:00. One follow-up is also due.');
    expect(summary.chase.map((item) => item.application.company)).toEqual(['Bluecrest']);
    expect(summary.coming[0]).toMatchObject({ kind: 'interview', label: 'Interview today, 11:00' });
  });

  it('lists interviews in coming up, before a follow-up on the same day, and names the next one', () => {
    const apps = [
      app('Kestrel', 'applied', day('2026-12-16')),
      { ...app('Orbit', 'interviewing'), interviews: [{ scheduledAt: '2026-12-16T09:30:00.000Z', kind: 'hr' as const }] },
      // A closed application's interview is not shown.
      { ...app('Gone', 'withdrawn'), interviews: [{ scheduledAt: '2026-12-15T10:00:00.000Z', kind: 'final' as const }] },
    ];
    const summary = chaseSummary(apps, now);
    expect(summary.headline).toBe('Nothing to chase today.');
    expect(summary.context).toBe('Next up is your Orbit interview on Wed 16 Dec at 09:30.');
    expect(summary.coming.map((item) => item.label)).toEqual(['Interview Wed 16 Dec, 09:30', 'In 2 days']);
  });
});
