'use client';
// The stage control. The filled segment slides from the old stage to the new one (transform only).
// The choice shows at once; if the save fails, the control goes back and the reason is shown.
import { useOptimistic, useState, useTransition, type CSSProperties } from 'react';
import { updateStatusAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/field';
import { formatShortDate } from '@/lib/format';
import { ACTIVE_STAGES, isOpen } from '@/lib/pipeline';
import { STATUS_LABELS, type Status } from '@/lib/types';

type Props = { id: string; status: Status; appliedAt?: string };

const stages = ACTIVE_STAGES as readonly Status[];

/** What each stage says about the search: done, the day it happened, current, or the next step. */
function caption(index: number, current: number, appliedAt?: string): string | null {
  if (current < 0 || index > current + 1) return null;
  if (index === current) return 'Current';
  if (index === current + 1) return 'Next step';
  return stages[index] === 'applied' && appliedAt ? formatShortDate(appliedAt) : 'Done';
}

export function StageControl({ id, status, appliedAt }: Props) {
  const [shown, setShown] = useOptimistic(status, (_before, next: Status) => next);
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();

  const current = stages.indexOf(shown);
  // The fill is 2 columns wide on phones (2 by 2 grid) and 4 on desktop, so it has two positions.
  const slot: CSSProperties = {
    '--mc': current % 2,
    '--mr': current >= 2 ? 1 : 0,
    '--dc': Math.max(current, 0),
  } as CSSProperties;

  function choose(next: Status) {
    if (next === shown) return;
    setError(undefined);
    startTransition(async () => {
      setShown(next);
      const result = await updateStatusAction(id, next);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div>
      {/* The buttons are positioned so they paint above the sliding fill, which is absolute. */}
      {/* Each segment has a right and bottom rule, the track a top and left rule, so the outer edge is drawn once. */}
      <div role="group" aria-label="Stage" className="relative grid auto-rows-fr grid-cols-2 border-t border-l border-rule-control sm:grid-cols-4">
        <span
          aria-hidden="true"
          style={slot}
          className={`pointer-events-none absolute top-0 left-0 h-1/2 w-1/2 bg-anchor transition-transform duration-[260ms] ease-out [transform:translate(calc(var(--mc)*100%),calc(var(--mr)*100%))] sm:h-full sm:w-1/4 sm:[transform:translate(calc(var(--dc)*100%),0)] ${current < 0 ? 'opacity-0' : ''}`}
        />
        {stages.map((stage, index) => {
          const isCurrent = index === current;
          const note = caption(index, current, appliedAt);
          return (
            <button
              key={stage}
              type="button"
              aria-pressed={isCurrent}
              data-current={isCurrent || undefined}
              onClick={() => choose(stage)}
              className={`relative flex min-h-14 flex-col items-start justify-center gap-1 border-r border-b border-rule-control px-4 py-3 text-left transition-colors duration-[260ms] ease-out data-[current]:focus-visible:outline-(--on-anchor) ${
                isCurrent ? 'text-on-anchor' : 'text-ink'
              }`}
            >
              <span className="text-[15px] leading-tight font-semibold">{STATUS_LABELS[stage]}</span>
              {note ? (
                <span className={`text-[13px] ${isCurrent ? 'text-on-anchor-muted' : 'text-muted'}`}>{note}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      {isOpen(shown) ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 text-[15px] text-muted">
          {/* On phones the sentence takes its own line, so the two choices stay together. */}
          <span className="basis-full sm:basis-auto">Close this application as</span>
          <Button variant="text" onClick={() => choose('rejected')}>
            Rejected
          </Button>
          <Button variant="text" onClick={() => choose('withdrawn')}>
            Withdrawn
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-[15px] text-muted">
          Closed as {STATUS_LABELS[shown].toLowerCase()}. Choose a stage above to reopen it.
        </p>
      )}

      <FormError message={error} />
    </div>
  );
}
