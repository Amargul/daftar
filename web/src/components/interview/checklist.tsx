'use client';
// The prep checklist. A tick shows at once and saves in the background; a failed save unticks it
// again and says why.
import { useOptimistic, useState, useTransition } from 'react';
import { saveChecklistAction } from '@/app/actions';
import { FormError } from '@/components/ui/field';
import { CHECKLIST } from '@/lib/interview';
import type { ChecklistKey } from '@/lib/types';

export function Checklist({ applicationId, done }: { applicationId: string; done: ChecklistKey[] }) {
  const [shown, setShown] = useOptimistic(done, (_before, next: ChecklistKey[]) => next);
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const count = CHECKLIST.filter((item) => shown.includes(item.key)).length;

  function toggle(key: ChecklistKey, checked: boolean) {
    const next = checked ? [...shown, key] : shown.filter((k) => k !== key);
    setError(undefined);
    startTransition(async () => {
      setShown(next);
      const result = await saveChecklistAction(applicationId, next);
      if (result.error) setError(`Could not save the tick. ${result.error}`);
    });
  }

  return (
    <section aria-labelledby="checklist-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="checklist-title" className="font-serif text-[22px] leading-12 font-medium">
          Before the interview
        </h2>
        <p className="shrink-0 text-[14px] text-muted tnum">
          {count} of {CHECKLIST.length} done
        </p>
      </div>
      <ul className="mt-4 border-t border-rule">
        {CHECKLIST.map((item) => {
          const id = `check-${item.key}`;
          const checked = shown.includes(item.key);
          return (
            <li key={item.key} className="border-b border-rule">
              <label htmlFor={id} className="flex cursor-pointer items-start gap-3 py-3.5">
                <input
                  id={id}
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => toggle(item.key, event.target.checked)}
                  className="mt-0.5 size-5 shrink-0 cursor-pointer accent-(--anchor)"
                />
                <span className="min-w-0">
                  <span className={`block text-[15px] font-semibold ${checked ? 'text-muted' : 'text-ink'}`}>{item.label}</span>
                  <span className="mt-0.5 block text-[13px] text-muted">{item.hint}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <FormError message={error} />
    </section>
  );
}
