import { SCORE_BAND_LABELS, scoreBand, type ScoreBand } from '@/lib/format';

const colors: Record<ScoreBand, string> = {
  strong: 'text-score-high',
  fair: 'text-score-mid',
  weak: 'text-score-low',
};

/**
 * The match score. The number comes first; colour only supports it.
 * size "sm" is for table cells, "lg" for the detail page.
 */
export function MatchScore({ score, size = 'sm' }: { score?: number | null; size?: 'sm' | 'lg' }) {
  if (score === undefined || score === null) {
    return <span className="text-text-muted">-</span>;
  }
  const band = scoreBand(score);
  if (size === 'sm') {
    return (
      <span className={`num text-[13px] ${colors[band]}`} title={`${SCORE_BAND_LABELS[band]}: ${score}/100`}>
        {score}
      </span>
    );
  }
  return (
    <div className="flex items-baseline gap-2">
      <span className={`num text-[56px] leading-none font-medium tracking-[-0.02em] ${colors[band]}`}>{score}</span>
      <span className="num text-base text-text-muted">/100</span>
      <span className="ml-2 text-sm font-medium text-text">{SCORE_BAND_LABELS[band]}</span>
    </div>
  );
}
