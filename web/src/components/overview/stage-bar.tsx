// One line for the whole list. Each stage owns a segment with its label directly under it, and the
// segments grow by their share of the applications, so the label always sits under its own part of the bar.
// On narrow screens the stages wrap as whole units. The labels carry the numbers; the bar is decorative.
import { STATUSES, STATUS_LABELS, type Status } from '@/lib/types';

// Early stages are light and the offer is full emerald, so the eye lands on the closest decision.
const SHADES: Record<Status, string> = {
  saved: 'bg-anchor/25',
  applied: 'bg-anchor/45',
  interviewing: 'bg-anchor/70',
  offer: 'bg-anchor',
  rejected: 'bg-anchor/12',
  withdrawn: 'bg-anchor/12',
};

export function StageBar({ counts }: { counts: Record<Status, number> }) {
  return (
    <ul className="flex flex-wrap gap-x-px gap-y-5">
      {STATUSES.map((status) => {
        const count = counts[status];
        return (
          <li key={status} style={{ flexGrow: count }} className="shrink-0 basis-auto">
            {/* An empty stage keeps its place as a hairline, so the six stages always read in order. */}
            <span aria-hidden className={`block h-1.5 ${count > 0 ? SHADES[status] : 'border-b border-rule-strong'}`} />
            <span className="mt-3 block pr-6 text-[14px] whitespace-nowrap text-ink">
              {STATUS_LABELS[status]} <span className="font-semibold tnum">{count}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
