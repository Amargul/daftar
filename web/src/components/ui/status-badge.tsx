import { STATUS_LABELS, type Status } from '@/lib/types';

// Full class names written out, so Tailwind can find them in the code.
const colors: Record<Status, string> = {
  saved: 'bg-status-saved-bg text-status-saved-fg',
  applied: 'bg-status-applied-bg text-status-applied-fg',
  interviewing: 'bg-status-interviewing-bg text-status-interviewing-fg',
  offer: 'bg-status-offer-bg text-status-offer-fg',
  rejected: 'bg-status-rejected-bg text-status-rejected-fg',
  withdrawn: 'bg-status-withdrawn-bg text-status-withdrawn-fg',
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`inline-flex h-5 items-center rounded-badge px-2 text-xs font-medium whitespace-nowrap ${colors[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
