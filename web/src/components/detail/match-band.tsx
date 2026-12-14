// The emerald match block: the score, the verdict, the points arithmetic and the skill lists.
// The band is the one bold element on the page, so it is the only place the score is gold.
import { formatDate, SCORE_BAND_LABELS, scoreBand } from '@/lib/format';
import { pointsSentence, summarisePoints } from '@/lib/match-points';
import type { Analysis, RequiredSkill } from '@/lib/types';
import { MatchNumeral } from './match-numeral';

/** After a new check the chips and the arithmetic appear in turn; saved results show at once. */
const CHIP_STEP_MS = 30;
const ARITHMETIC_DELAY_MS = 600;

export function MatchBand({ analysis, fresh }: { analysis: Analysis; fresh: boolean }) {
  const score = analysis.matchScore;
  const skills = analysis.requiredSkills;
  const arithmetic = pointsSentence(summarisePoints(skills), score);

  return (
    <div className="bg-anchor px-6 py-8 text-on-anchor md:px-10 md:py-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:gap-12">
        <MatchNumeral value={score} animate={fresh} />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-on-anchor-muted">{SCORE_BAND_LABELS[scoreBand(score)]}</p>
          <p className="mt-2 font-serif text-[24px] leading-snug text-balance md:text-[26px]">{analysis.summary}</p>
          {arithmetic ? (
            <p
              className={`mt-4 text-[14px] text-on-anchor-muted ${fresh ? 'animate-[chip-in_200ms_var(--ease-out)_both]' : ''}`}
              style={fresh ? { animationDelay: `${ARITHMETIC_DELAY_MS}ms` } : undefined}
            >
              {arithmetic}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-10">
        <SkillList title="Must have" skills={skills.filter((s) => s.importance === 'must')} fresh={fresh} />
        <SkillList title="Nice to have" skills={skills.filter((s) => s.importance === 'nice')} fresh={fresh} />
      </div>

      <div className="mt-8 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-on-anchor-rule pt-4 text-[13px] text-on-anchor-muted">
        <span>Checked {formatDate(analysis.analyzedAt)}</span>
        <span>Model {analysis.aiModel}</span>
      </div>
    </div>
  );
}

function SkillList({ title, skills, fresh }: { title: string; skills: RequiredSkill[]; fresh: boolean }) {
  if (skills.length === 0) return null;
  return (
    <div>
      <h3 className="text-[14px] font-semibold text-on-anchor-muted">{title}</h3>
      <ul className="mt-3">
        {skills.map((skill, index) => {
          const matched = Boolean(skill.matchedWith);
          // "via" appears only when the post and the user's own wording differ.
          const via =
            matched && skill.matchedWith?.toLowerCase() !== skill.name.toLowerCase() ? skill.matchedWith : null;
          return (
            <li key={skill.name} className="flex items-start justify-between gap-4 border-t border-on-anchor-rule py-3 last:border-b">
              <span className="min-w-0 break-words">
                <span className="text-[15px]">{skill.name}</span>
                {via ? <span className="block text-[13px] text-on-anchor-muted">Via {via}</span> : null}
              </span>
              <SkillChip matched={matched} className={fresh ? 'animate-[chip-in_200ms_var(--ease-out)_both]' : ''} delay={fresh ? index * CHIP_STEP_MS : 0} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Have is filled parchment, Gap is outlined: the two states differ by shape, not only by text. */
function SkillChip({ matched, className, delay }: { matched: boolean; className: string; delay: number }) {
  return (
    <span
      className={`shrink-0 px-2.5 py-1 text-[13px] leading-none font-semibold whitespace-nowrap ${
        matched ? 'bg-base text-anchor' : 'border border-on-anchor-muted text-on-anchor'
      } ${className}`}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {matched ? 'Have' : 'Gap'}
    </span>
  );
}
