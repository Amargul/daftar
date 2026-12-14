import { describe, expect, it } from 'vitest';
import { pointsSentence, summarisePoints } from './match-points';
import type { RequiredSkill } from './types';

const skill = (importance: RequiredSkill['importance'], matchedWith: string | null): RequiredSkill => ({
  name: 'Skill',
  importance,
  matchedWith,
});

describe('summarisePoints', () => {
  it('weights must-haves at 2 points and nice-to-haves at 1', () => {
    const summary = summarisePoints([
      skill('must', 'React'),
      skill('must', null),
      skill('nice', 'AWS'),
      skill('nice', null),
      skill('nice', null),
    ]);
    expect(summary.must).toEqual({ met: 1, total: 2, points: 2, maxPoints: 4 });
    expect(summary.nice).toEqual({ met: 1, total: 3, points: 1, maxPoints: 3 });
    expect(summary.points).toBe(3);
    expect(summary.maxPoints).toBe(7);
  });
});

describe('pointsSentence', () => {
  it('prints both groups and the scaled score', () => {
    const summary = summarisePoints([
      skill('must', 'a'),
      skill('must', 'b'),
      skill('nice', 'c'),
      skill('nice', null),
      skill('nice', null),
    ]);
    expect(pointsSentence(summary, 60)).toBe(
      'Must-haves: 2 of 2 met, 4 points. Nice to have: 1 of 3 met, 1 point. 5 of 7 points, scaled to 60.',
    );
  });

  it('uses the singular for one point and skips empty groups', () => {
    const summary = summarisePoints([skill('nice', 'c')]);
    expect(pointsSentence(summary, 100)).toBe(
      'Nice to have: 1 of 1 met, 1 point. 1 of 1 point, scaled to 100.',
    );
  });

  it('returns null when there is nothing to count', () => {
    expect(pointsSentence(summarisePoints([]), 0)).toBeNull();
  });
});
