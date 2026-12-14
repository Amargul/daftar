import { describe, expect, it } from 'vitest';
import { MAX_SKILL_LENGTH, MAX_SKILLS, parseSkills } from './skills';

describe('parseSkills', () => {
  it('splits on commas and new lines and trims each skill', () => {
    expect(parseSkills('React,  TypeScript\nNode.js \n')).toEqual(['React', 'TypeScript', 'Node.js']);
  });

  it('drops empty items and repeats (ignoring case), keeping the first spelling', () => {
    expect(parseSkills('React, , react, REACT, Next.js')).toEqual(['React', 'Next.js']);
  });

  it('collapses inner spaces and cuts very long skills', () => {
    expect(parseSkills('REST    APIs')).toEqual(['REST APIs']);
    expect(parseSkills('x'.repeat(80))[0]).toHaveLength(MAX_SKILL_LENGTH);
  });

  it('keeps at most 100 skills', () => {
    const many = Array.from({ length: 150 }, (_, i) => `Skill ${i}`).join(',');
    expect(parseSkills(many)).toHaveLength(MAX_SKILLS);
  });
});
