import { Types } from 'mongoose';
import type { ApplicationRow } from '../applications/application.schema.js';
import { buildEmailContext, workingDaysBetween } from './email-context.js';

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

function row(overrides: Partial<ApplicationRow> = {}): ApplicationRow {
  return {
    _id: new Types.ObjectId(),
    company: 'TechSurge',
    role: 'Front End Developer',
    status: 'applied',
    appliedAt: day('2026-12-03'),
    notes: 'Salary in mind: private, never send this',
    createdAt: day('2026-12-03'),
    updatedAt: day('2026-12-03'),
    ...overrides,
  };
}

describe('workingDaysBetween', () => {
  it('counts Monday to Friday only', () => {
    // Thu 3 Dec to Mon 14 Dec 2026: Fri 4, Mon 7 to Fri 11, Mon 14.
    expect(workingDaysBetween(day('2026-12-03'), day('2026-12-14'))).toBe(7);
    expect(workingDaysBetween(day('2026-12-11'), day('2026-12-13'))).toBe(0); // Fri to Sun
    expect(workingDaysBetween(day('2026-12-14'), day('2026-12-14'))).toBe(0);
    expect(workingDaysBetween(day('2026-12-14'), day('2026-12-01'))).toBe(0);
  });
});

describe('buildEmailContext', () => {
  const now = new Date('2026-12-14T10:00:00.000Z');

  it('sends the application facts the email needs', () => {
    const context = buildEmailContext(row(), { kind: 'follow_up' }, now);
    expect(context).toMatchObject({
      kind: 'follow_up',
      company: 'TechSurge',
      role: 'Front End Developer',
      stage: 'Applied',
      appliedOn: '3 Dec 2026',
      workingDaysSinceApplied: 7,
      today: '14 Dec 2026',
      candidateHas: [],
      followUpsSent: 0,
      points: null,
      theirMessage: null,
      recipientName: null,
    });
  });

  it('never sends the notes', () => {
    const context = buildEmailContext(row(), { kind: 'follow_up' }, now);
    expect(JSON.stringify(context)).not.toContain('Salary in mind');
  });

  it('lists matched must-haves before nice-to-haves and skips gaps', () => {
    const analysis = {
      summary: 'A React role.',
      matchScore: 80,
      analyzedAt: now,
      aiModel: 'test',
      requiredSkills: [
        { name: 'Docker', importance: 'nice' as const, matchedWith: 'Docker' },
        { name: 'React', importance: 'must' as const, matchedWith: 'React' },
        { name: 'Redux', importance: 'must' as const, matchedWith: null },
      ],
    };
    const context = buildEmailContext(
      row({ analysis }),
      { kind: 'still_open' },
      now,
    );
    expect(context.candidateHas).toEqual(['React', 'Docker']);
    expect(context.roleSummary).toBe('A React role.');
  });

  it('counts earlier follow-ups only', () => {
    const contacts = [
      { kind: 'follow_up' as const, sentAt: day('2026-12-08') },
      { kind: 'reply' as const, sentAt: day('2026-12-09') },
      { kind: 'follow_up' as const, sentAt: day('2026-12-12') },
    ];
    expect(
      buildEmailContext(row({ contacts }), { kind: 'follow_up' }, now)
        .followUpsSent,
    ).toBe(2);
  });

  it('removes contact details from the pasted message and the points', () => {
    const context = buildEmailContext(
      row(),
      {
        kind: 'reply',
        message:
          'Please share your expected salary. Sana, hr@techsurge.example.com, +92 300 1234567',
        points: 'Reach me on 0300-7654321',
        recipientName: 'Sana',
      },
      now,
    );
    expect(context.theirMessage).toBe(
      'Please share your expected salary. Sana, [email], [phone]',
    );
    expect(context.points).toBe('Reach me on [phone]');
    expect(context.recipientName).toBe('Sana');
  });
});
