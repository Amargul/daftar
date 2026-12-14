import { Types } from 'mongoose';
import type { ApplicationRow } from '../applications/application.schema.js';
import { buildPrepContext, nextInterview } from './interview-context.js';

const at = (iso: string) => new Date(iso);
function row(extra: Partial<ApplicationRow> = {}): ApplicationRow {
  return {
    _id: new Types.ObjectId(),
    company: 'TechSurge',
    role: 'Front End Developer',
    status: 'interviewing',
    notes: 'Private salary note',
    createdAt: at('2026-12-01T00:00:00Z'),
    updatedAt: at('2026-12-01T00:00:00Z'),
    ...extra,
  };
}
// 14 Dec 2026, 10:00 on the local wall clock.
const now = new Date(2026, 11, 14, 10, 0);

describe('nextInterview', () => {
  it('picks the next round from now, or the latest one when all are past', () => {
    const interviews = [
      { scheduledAt: at('2026-12-10T11:00:00Z'), kind: 'hr' as const },
      { scheduledAt: at('2026-12-17T11:00:00Z'), kind: 'technical' as const },
      { scheduledAt: at('2026-12-20T15:00:00Z'), kind: 'final' as const },
    ];
    expect(nextInterview(row({ interviews }), now)?.kind).toBe('technical');
    expect(nextInterview(row({ interviews: [interviews[0]] }), now)?.kind).toBe(
      'hr',
    );
    expect(nextInterview(row(), now)).toBeUndefined();
  });
});

describe('buildPrepContext', () => {
  it('uses the next interview type and splits skills by importance', () => {
    const analysis = {
      summary: 'A React role.',
      matchScore: 70,
      analyzedAt: now,
      aiModel: 'test',
      requiredSkills: [
        { name: 'React', importance: 'must' as const, matchedWith: 'React' },
        { name: 'Redux', importance: 'must' as const, matchedWith: null },
        { name: 'Docker', importance: 'nice' as const, matchedWith: null },
      ],
    };
    const context = buildPrepContext(
      row({
        analysis,
        interviews: [{ scheduledAt: at('2026-12-17T11:00:00Z'), kind: 'hr' }],
      }),
      undefined,
      now,
    );
    expect(context).toEqual({
      kind: 'hr',
      company: 'TechSurge',
      role: 'Front End Developer',
      roleSummary: 'A React role.',
      mustHave: [
        { skill: 'React', has: true },
        { skill: 'Redux', has: false },
      ],
      niceToHave: [{ skill: 'Docker', has: false }],
    });
  });

  it('lets the request choose the type, defaults to technical, and never sends the notes', () => {
    expect(buildPrepContext(row(), 'final', now).kind).toBe('final');
    expect(buildPrepContext(row(), undefined, now).kind).toBe('technical');
    expect(
      JSON.stringify(buildPrepContext(row(), undefined, now)),
    ).not.toContain('Private salary note');
  });
});
