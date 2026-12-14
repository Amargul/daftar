// The points behind a match score, shown as the arithmetic line on the detail page.
// The API scores a must-have as 2 points and a nice-to-have as 1, then scales the total to 0-100.
// Pure functions, so they are easy to test.
import type { RequiredSkill } from './types';

export const MUST_POINTS = 2;
export const NICE_POINTS = 1;

export type PointsGroup = { met: number; total: number; points: number; maxPoints: number };
export type PointsSummary = { must: PointsGroup; nice: PointsGroup; points: number; maxPoints: number };

function group(skills: RequiredSkill[], importance: RequiredSkill['importance'], weight: number): PointsGroup {
  const list = skills.filter((skill) => skill.importance === importance);
  const met = list.filter((skill) => Boolean(skill.matchedWith)).length;
  return { met, total: list.length, points: met * weight, maxPoints: list.length * weight };
}

export function summarisePoints(skills: RequiredSkill[]): PointsSummary {
  const must = group(skills, 'must', MUST_POINTS);
  const nice = group(skills, 'nice', NICE_POINTS);
  return { must, nice, points: must.points + nice.points, maxPoints: must.maxPoints + nice.maxPoints };
}

const points = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`;

/** "Must-haves: 6 of 6 met, 12 points. Nice to have: 1 of 3 met, 1 point. 13 of 15 points, scaled to 87." */
export function pointsSentence(summary: PointsSummary, score: number): string | null {
  if (summary.maxPoints === 0) return null;
  const parts: string[] = [];
  if (summary.must.total > 0) {
    parts.push(`Must-haves: ${summary.must.met} of ${summary.must.total} met, ${points(summary.must.points)}.`);
  }
  if (summary.nice.total > 0) {
    parts.push(`Nice to have: ${summary.nice.met} of ${summary.nice.total} met, ${points(summary.nice.points)}.`);
  }
  parts.push(`${summary.points} of ${summary.maxPoints} ${summary.maxPoints === 1 ? 'point' : 'points'}, scaled to ${score}.`);
  return parts.join(' ');
}
