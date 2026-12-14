import { MatchScore } from '@/components/ui/match-score';
import { formatDate } from '@/lib/format';
import type { Analysis, RequiredSkill } from '@/lib/types';
import { SkillRow } from './skill-row';

function SkillGroup({ title, skills }: { title: string; skills: RequiredSkill[] }) {
  return (
    <section className="mt-8">
      <h3 className="text-sm font-semibold text-text">{title}</h3>
      {skills.length > 0 ? (
        <ul className="mt-2">
          {skills.map((skill) => (
            <SkillRow key={skill.name} skill={skill} />
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-text-muted">None listed.</p>
      )}
    </section>
  );
}

/** The right-hand column: score first, then the summary and both skill lists. */
export function AnalysisResult({ analysis }: { analysis?: Analysis }) {
  if (!analysis) {
    return (
      <p className="max-w-[65ch] text-sm text-text-muted">
        Paste a job post to see your match. The check lists the skills the role asks for and
        whether you have each one.
      </p>
    );
  }

  const must = analysis.requiredSkills.filter((skill) => skill.importance === 'must');
  const nice = analysis.requiredSkills.filter((skill) => skill.importance === 'nice');

  return (
    <div>
      <p className="text-xs font-medium text-text-muted">Match score</p>
      <div className="mt-1">
        <MatchScore score={analysis.matchScore} size="lg" />
      </div>

      <p className="mt-4 max-w-[65ch] text-sm leading-normal text-text">{analysis.summary}</p>

      <SkillGroup title="Must-have skills" skills={must} />
      <SkillGroup title="Nice-to-have skills" skills={nice} />

      <p className="num mt-8 text-[13px] text-text-muted">
        Checked {formatDate(analysis.analyzedAt)} · {analysis.aiModel}
      </p>
    </div>
  );
}
