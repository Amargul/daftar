'use client';
// The interview rounds: a ruled list and a small form to add one. Changes show at once and save
// in the background; if a save fails, the list goes back and the reason is shown.
// Times are wall-clock times: "11:00" is saved and shown as 11:00, whatever the server's time zone.
import { useId, useOptimistic, useState, useTransition, type FormEvent } from 'react';
import { saveInterviewsAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Field, FormError, inputClasses } from '@/components/ui/field';
import { daysFromToday } from '@/lib/format';
import { INTERVIEW_KIND_LABELS, interviewWhen, sortRounds, wallClockToIso } from '@/lib/interview';
import type { InterviewKind, InterviewRound } from '@/lib/types';
import { KindPicker } from './kind-picker';

const MAX_ROUNDS = 20;

export function RoundsEditor({
  applicationId,
  rounds,
  now,
}: {
  applicationId: string;
  rounds: InterviewRound[];
  now: string; // ISO, from the server, so the server and browser render the same words
}) {
  const uid = useId();
  const today = new Date(now);
  const [shown, setShown] = useOptimistic(sortRounds(rounds), (_before, next: InterviewRound[]) => next);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  const [when, setWhen] = useState('');
  const [kind, setKind] = useState<InterviewKind>('technical');
  const [withWhom, setWithWhom] = useState('');

  function save(next: InterviewRound[], onSaved?: () => void) {
    setError(undefined);
    startTransition(async () => {
      setShown(next);
      const result = await saveInterviewsAction(applicationId, next);
      if (result.error) setError(`Could not save. ${result.error}`);
      else onSaved?.();
    });
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const scheduledAt = wallClockToIso(when);
    if (!scheduledAt) {
      setError('Pick a date and a time.');
      return;
    }
    if (shown.length >= MAX_ROUNDS) {
      setError(`You can keep up to ${MAX_ROUNDS} interviews. Remove an old one first.`);
      return;
    }
    const round: InterviewRound = { scheduledAt, kind, withWhom: withWhom.trim() || undefined };
    save(sortRounds([...shown, round]), () => {
      setWhen('');
      setWithWhom('');
    });
  }

  return (
    <section aria-labelledby="rounds-title">
      <h2 id="rounds-title" className="font-serif text-[22px] leading-12 font-medium">
        Your interviews
      </h2>

      {shown.length === 0 ? (
        <p className="mt-4 border-t border-rule pt-4 text-[15px] text-muted">
          No interview booked yet. Add it when they send the invite.
        </p>
      ) : (
        <ul className="mt-4 border-t border-rule">
          {shown.map((round, index) => {
            const label = interviewWhen(round.scheduledAt, today);
            const past = daysFromToday(round.scheduledAt, today) < 0;
            return (
              <li key={`${round.scheduledAt}-${index}`} className="flex items-start justify-between gap-4 border-b border-rule py-4">
                <div className="min-w-0">
                  <p className={`text-[15px] font-semibold tnum ${past ? 'text-muted' : 'text-ink'}`}>
                    {label}
                    {past ? <span className="font-normal">, past</span> : null}
                  </p>
                  <p className="mt-1 text-[14px] break-words text-muted">
                    {INTERVIEW_KIND_LABELS[round.kind]}
                    {round.withWhom ? `, with ${round.withWhom}` : ''}
                  </p>
                </div>
                <Button
                  variant="text"
                  size="sm"
                  disabled={pending}
                  aria-label={`Remove the interview on ${label}`}
                  onClick={() => save(shown.filter((_, i) => i !== index))}
                >
                  Remove
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={add} aria-labelledby={`${uid}-add`} className="mt-8 flex flex-col gap-5">
        <h3 id={`${uid}-add`} className="font-serif text-[18px] font-medium">
          Add an interview
        </h3>
        <Field label="Date and time" htmlFor={`${uid}-when`} hint="Your local time.">
          <input
            id={`${uid}-when`}
            type="datetime-local"
            required
            value={when}
            onChange={(event) => setWhen(event.target.value)}
            className={`${inputClasses} tnum`}
          />
        </Field>
        <KindPicker legend="Type" name="kind" value={kind} onChange={setKind} />
        <Field label="With" htmlFor={`${uid}-with`} optional hint="For example Sana Malik, Engineering Manager.">
          <input
            id={`${uid}-with`}
            autoComplete="off"
            maxLength={80}
            value={withWhom}
            onChange={(event) => setWithWhom(event.target.value)}
            className={inputClasses}
          />
        </Field>
        <FormError message={error} />
        <div>
          <Button type="submit" disabled={pending} aria-busy={pending}>
            {pending ? 'Saving' : 'Add interview'}
          </Button>
        </div>
      </form>
    </section>
  );
}
