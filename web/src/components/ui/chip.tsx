import type { ReactNode } from 'react';

// Small labelled marks. Each carries text, so colour is never the only signal.
// overdue  gold fill: a follow-up that needs you now
// score    gold fill: a strong match (85 and above)
// have     emerald fill: a skill you have
// gap      emerald outline: a skill the post asks for that you do not list
export type ChipVariant = 'overdue' | 'score' | 'have' | 'gap';

const variants: Record<ChipVariant, string> = {
  overdue: 'bg-accent text-anchor font-bold',
  score: 'bg-accent text-anchor font-bold tnum',
  have: 'bg-anchor text-on-anchor font-semibold',
  gap: 'border border-anchor text-anchor font-semibold',
};

export function Chip({ variant, children, className = '' }: { variant: ChipVariant; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 text-[13px] leading-none whitespace-nowrap ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}
