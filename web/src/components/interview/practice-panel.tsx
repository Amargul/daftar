'use client';
// The practice drawer's content. Two steps:
// 1. Write an answer to one question.
// 2. Read the feedback: what works, what is missing, and a stronger answer built only from what you wrote.
// Nothing is stored: the answer and the feedback are gone when the drawer closes.
import { useActionState, useEffect, useId, useMemo, useRef, useState, type Ref } from 'react';
import { useFormStatus } from 'react-dom';
import { practiceAnswerAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Field, FormError, textareaClasses } from '@/components/ui/field';
import type { PracticeFeedback } from '@/lib/types';

const MIN_ANSWER = 20;

export function PracticePanel({
  applicationId,
  question,
  onDone,
}: {
  applicationId: string;
  question: string;
  onDone: () => void;
}) {
  const uid = useId();
  const action = useMemo(() => practiceAnswerAction.bind(null, applicationId), [applicationId]);
  const [state, formAction] = useActionState(action, {});
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<PracticeFeedback | null>(null);
  const [shownState, setShownState] = useState(state);
  // New feedback moves to step 2 (adjusting state while rendering, the React-approved way).
  if (state !== shownState) {
    setShownState(state);
    if (state.feedback) setFeedback(state.feedback);
  }

  if (feedback) {
    return <FeedbackView question={question} feedback={feedback} onBack={() => setFeedback(null)} onDone={onDone} />;
  }

  const length = answer.trim().length;
  return (
    <form action={formAction} className="flex min-h-0 flex-1 flex-col">
      <input type="hidden" name="question" value={question} />
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 py-6">
        <div>
          <p className="text-[13px] font-semibold text-ink">The question</p>
          <p className="mt-2 font-serif text-[22px] leading-snug text-pretty">{question}</p>
        </div>
        <Field
          label="Your answer"
          htmlFor={`${uid}-answer`}
          hint="Write it the way you would say it. Email addresses and phone numbers are taken out first. Nothing is saved."
        >
          <textarea
            id={`${uid}-answer`}
            name="answer"
            rows={10}
            required
            maxLength={4000}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            data-autofocus
            className={`${textareaClasses} min-h-56`}
          />
        </Field>
        <p className="-mt-3 text-[13px] text-muted tnum">
          {length < MIN_ANSWER ? `${MIN_ANSWER - length} more characters needed` : `${length} characters`}
        </p>
        <FormError message={state.error} />
      </div>
      <div className="flex items-center justify-end gap-4 border-t border-rule px-6 py-4">
        <Button variant="text" onClick={onDone}>
          Cancel
        </Button>
        <FeedbackButton disabled={length < MIN_ANSWER} />
      </div>
    </form>
  );
}

function FeedbackButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="gold" disabled={pending || disabled} aria-busy={pending}>
      {pending ? 'Reading your answer' : 'Get feedback'}
    </Button>
  );
}

function FeedbackView({
  question,
  feedback,
  onBack,
  onDone,
}: {
  question: string;
  feedback: PracticeFeedback;
  onBack: () => void;
  onDone: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState('');
  // The submit button is gone, so focus moves to the first result instead of falling back to the page.
  useEffect(() => headingRef.current?.focus(), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(feedback.betterAnswer);
      setCopied('Copied.');
    } catch {
      setCopied('Copying is blocked here. Select the text and copy it instead.');
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto px-6 py-6">
        <p className="font-serif text-[18px] leading-snug text-muted">{question}</p>

        <FeedbackList
          title="What works"
          items={feedback.strengths}
          empty="Nothing stood out yet. Add a real example with a result."
          headingRef={headingRef}
        />
        <FeedbackList title="What is missing" items={feedback.missing} empty="Nothing important is missing." />

        <section>
          <h3 className="font-serif text-[22px] font-medium">A stronger answer</h3>
          <p className="mt-1 text-[13px] text-muted">Built only from what you wrote. Fill any [blanks] with your own facts.</p>
          <p className="mt-4 border-l-2 border-anchor pl-4 text-[15px] leading-relaxed whitespace-pre-line">
            {feedback.betterAnswer}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button size="sm" onClick={copy}>
              Copy it
            </Button>
            <p aria-live="polite" className="text-[14px] text-muted">
              {copied}
            </p>
          </div>
        </section>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-rule px-6 py-4">
        <Button variant="text" onClick={onBack}>
          Edit my answer
        </Button>
        <Button onClick={onDone}>Done</Button>
      </div>
    </div>
  );
}

function FeedbackList({
  title,
  items,
  empty,
  headingRef,
}: {
  title: string;
  items: string[];
  empty: string;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  return (
    <section>
      <h3 ref={headingRef} tabIndex={headingRef ? -1 : undefined} className="font-serif text-[22px] font-medium focus:outline-none">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-3 border-t border-rule pt-3 text-[15px] text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 border-t border-rule">
          {items.map((item) => (
            <li key={item} className="border-b border-rule py-3 text-[15px] leading-relaxed">
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
