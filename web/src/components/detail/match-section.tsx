'use client';
// The match section. It owns the check's result: a new check replaces the band and counts up,
// a failed check shows the reason and keeps the last saved result on screen.
import { useActionState, useMemo, useState } from 'react';
import { analyzeApplicationAction } from '@/app/actions';
import { MatchBand } from '@/components/detail/match-band';
import { MatchCheckForm } from '@/components/detail/match-check-form';
import type { Analysis } from '@/lib/types';

export function MatchSection({
  applicationId,
  initial,
  jobDescription,
}: {
  applicationId: string;
  initial?: Analysis;
  jobDescription?: string;
}) {
  const action = useMemo(() => analyzeApplicationAction.bind(null, applicationId), [applicationId]);
  const [state, formAction] = useActionState(action, {});

  // A failed check returns no analysis, so the last good one is kept here, not read from the action state.
  const [shown, setShown] = useState(initial);
  const [fresh, setFresh] = useState(false);
  if (state.analysis && state.analysis !== shown) {
    setShown(state.analysis);
    setFresh(true);
  }

  return (
    <section aria-labelledby="match-title">
      {/* Same 48px line box as the Facts heading beside it, so the two columns start on one line. */}
      <h2 id="match-title" className="font-serif text-[32px] leading-12 font-medium">
        How well you fit
      </h2>

      {state.error ? (
        <div role="alert" className="mt-5 border-t-2 border-anchor pt-3 text-[15px]">
          <p>The check did not finish. Your last result is still saved.</p>
          <p className="mt-1 text-muted">{state.error}</p>
        </div>
      ) : null}

      <div className="mt-6">
        {shown ? (
          <MatchBand key={shown.analyzedAt} analysis={shown} fresh={fresh} />
        ) : (
          <div className="border-t border-rule-strong pt-6">
            <p className="font-serif text-[24px]">No match check yet.</p>
            <p className="mt-2 max-w-[56ch] text-[15px] text-muted">The score and the skills it counts will show here.</p>
          </div>
        )}
      </div>

      <MatchCheckForm action={formAction} hasResult={Boolean(shown)} savedJobPost={jobDescription} />
    </section>
  );
}
