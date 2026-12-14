'use client';
// Deleting takes two steps: the text link opens a confirmation, and only its button deletes.
// A failed delete keeps the confirmation open with the reason, so nothing is lost silently.
import { useState, useTransition } from 'react';
import { deleteApplicationAction } from '@/app/actions';
import { Button, buttonClasses } from '@/components/ui/button';
import { FormError } from '@/components/ui/field';

export function DeleteControl({ id, company }: { id: string; company: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function remove() {
    setError(undefined);
    startTransition(async () => {
      // On success the action redirects to the overview, so this only continues when it fails.
      const result = await deleteApplicationAction(id);
      if (result?.error) setError(result.error);
    });
  }

  if (!confirming) {
    return (
      <Button variant="text" onClick={() => setConfirming(true)}>
        Delete this application
      </Button>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4 border-t border-rule-strong pt-4">
      <p className="text-[15px]">This removes {company}, its notes and its match result. It cannot be undone.</p>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <button type="button" onClick={remove} disabled={pending} aria-busy={pending} className={buttonClasses('outline')}>
          {pending ? 'Deleting' : 'Yes, delete it'}
        </button>
        <Button variant="text" disabled={pending} onClick={() => setConfirming(false)}>
          Keep it
        </Button>
      </div>
      <FormError message={error} />
    </div>
  );
}
