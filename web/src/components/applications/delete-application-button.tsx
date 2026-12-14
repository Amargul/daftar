'use client';
// Two-step delete: the first click asks for confirmation, nothing is removed until the second.
import { useState, useTransition } from 'react';
import { deleteApplicationAction } from '@/app/actions';

const base =
  'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control px-3 text-[13px] font-medium transition-colors duration-[120ms] ease-out disabled:cursor-not-allowed disabled:opacity-50';

export function DeleteApplicationButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function confirmDelete() {
    setError(null);
    startTransition(async () => {
      // On success the action redirects to the list, so this only returns on failure.
      const result = await deleteApplicationAction(id);
      if (result?.error) {
        setError(result.error);
        setConfirming(false);
      }
    });
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={`${base} text-danger hover:bg-danger-bg`}
      >
        Delete
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setConfirming(false)}
        disabled={isPending}
        className={`${base} text-text-muted hover:text-text`}
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={confirmDelete}
        disabled={isPending}
        className={`${base} bg-danger-bg text-danger hover:bg-[#fad9db]`}
      >
        {isPending ? 'Deleting…' : 'Delete for good?'}
      </button>
      {error ? (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
