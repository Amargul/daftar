'use client';
// Sets or clears the follow-up date. Clearing submits an empty date, which the action turns into null.
import { useActionState, useId, useMemo, useRef } from 'react';
import { setFollowUpAction } from '@/app/actions';
import { Button, buttonClasses } from '@/components/ui/button';
import { FormError, inputClasses } from '@/components/ui/field';
import { toDateInput } from '@/lib/format';

export function FollowUpForm({ id, followUpAt }: { id: string; followUpAt?: string }) {
  const action = useMemo(() => setFollowUpAction.bind(null, id), [id]);
  const [state, formAction, pending] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  function clear() {
    if (dateRef.current) dateRef.current.value = '';
    formRef.current?.requestSubmit();
  }

  return (
    <form ref={formRef} action={formAction} className="mt-5 flex flex-col gap-4">
      <label htmlFor={inputId} className="text-[13px] font-semibold">
        Follow-up date
      </label>
      <input
        ref={dateRef}
        id={inputId}
        name="followUpAt"
        type="date"
        defaultValue={toDateInput(followUpAt)}
        className={`${inputClasses} tnum`}
      />
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <button type="submit" disabled={pending} aria-busy={pending} className={buttonClasses('outline')}>
          {pending ? 'Saving' : 'Set follow-up date'}
        </button>
        {followUpAt ? (
          <Button variant="text" disabled={pending} onClick={clear}>
            Clear date
          </Button>
        ) : null}
      </div>
      <FormError message={state.error} />
    </form>
  );
}
