// Turns the text in the "Your skills" box into the list the API expects.
// The API allows 1 to 100 skills, each up to 60 characters.

export const MAX_SKILLS = 100;
export const MAX_SKILL_LENGTH = 60;

/** Splits on commas and new lines, trims, drops empty and repeated items (ignoring case). */
export function parseSkills(text: string): string[] {
  const seen = new Set<string>();
  const skills: string[] = [];
  for (const raw of text.split(/[,\n]/)) {
    const skill = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_SKILL_LENGTH).trim();
    const key = skill.toLowerCase();
    if (!skill || seen.has(key)) continue;
    seen.add(key);
    skills.push(skill);
    if (skills.length === MAX_SKILLS) break;
  }
  return skills;
}
