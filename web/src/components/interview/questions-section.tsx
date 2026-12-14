'use client';
// Likely questions. It owns the prep request: the first set comes from the gold "Prepare the questions",
// later sets from "Make new questions". A failed request keeps the last saved set on screen.
// Each question opens its answer plan in place, and "Practice" opens the practice drawer.
import { useActionState, useCallback, useId, useMemo, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { prepareInterviewAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { formatShortDate } from '@/lib/format';
import { outlineSteps, QUESTION_CATEGORY_LABELS } from '@/lib/interview';
import type { InterviewKind, InterviewPrep, InterviewQuestion } from '@/lib/types';
import { KindPicker } from './kind-picker';
import { PracticePanel } from './practice-panel';

/** "for a technical interview", used in the line under the heading. */
const FOR_KIND: Record<InterviewKind, string> = {
  hr: 'an HR call',
  technical: 'a technical interview',
  final: 'a final round',
  other: 'an interview',
};

/** The newer of the saved set and the one just written (the page refresh may not have arrived yet). */
function newest(saved?: InterviewPrep, fresh?: InterviewPrep): InterviewPrep | undefined {
  if (!fresh) return saved;
  if (!saved) return fresh;
  return fresh.generatedAt >= saved.generatedAt ? fresh : saved;
}

export function QuestionsSection({
  applicationId,
  prep: saved,
  defaultKind,
}: {
  applicationId: string;
  prep?: InterviewPrep;
  defaultKind: InterviewKind;
}) {
  const action = useMemo(() => prepareInterviewAction.bind(null, applicationId), [applicationId]);
  const [state, formAction] = useActionState(action, {});
  const prep = newest(saved, state.prep);
  const [kind, setKind] = useState<InterviewKind>(defaultKind);

  // The drawer keeps its question while it slides out; a new visit starts a fresh panel.
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [practiceQuestion, setPracticeQuestion] = useState('');
  const [visit, setVisit] = useState(0);
  const closePractice = useCallback(() => setPracticeOpen(false), []);
  const openPractice = useCallback((question: string) => {
    setPracticeQuestion(question);
    setVisit((n) => n + 1);
    setPracticeOpen(true);
  }, []);

  return (
    <section aria-labelledby="questions-title">
      <h2 id="questions-title" className="font-serif text-[32px] leading-12 font-medium">
        Likely questions
      </h2>

      {state.error ? (
        <div role="alert" className="mt-5 border-t-2 border-anchor pt-3 text-[15px]">
          <p>{prep ? 'The new questions were not written. Your last set is still saved.' : 'The questions were not written.'}</p>
          <p className="mt-1 text-muted">{state.error}</p>
        </div>
      ) : null}

      {prep ? (
        <>
          <p className="mt-2 max-w-[60ch] text-[15px] text-muted">
            For {FOR_KIND[prep.kind]}, written {formatShortDate(prep.generatedAt)}. Open a question to see what they are
            checking and how to answer it.
          </p>
          <ol className="mt-6 border-t border-rule-strong">
            {prep.questions.map((question, index) => (
              <QuestionItem key={`${prep.generatedAt}-${index}`} number={index + 1} question={question} onPractice={openPractice} />
            ))}
          </ol>
        </>
      ) : (
        <div className="mt-6 border-t border-rule-strong pt-6">
          <p className="font-serif text-[24px]">No questions yet.</p>
          <p className="mt-2 max-w-[56ch] text-[15px] text-muted">
            Daftar writes eight questions this interview is likely to ask, from the role and your match check, with what
            each one is checking and how to answer it.
          </p>
        </div>
      )}

      <form action={formAction} className={`flex flex-col gap-5 ${prep ? 'mt-10' : 'mt-8'}`}>
        {prep ? <p className="text-[15px] text-muted">New questions replace the ones above.</p> : null}
        <KindPicker legend="Which interview is it?" name="kind" value={kind} onChange={setKind} wide />
        <p className="max-w-[60ch] text-[13px] leading-relaxed text-muted">
          The AI sees the company, the role and the skills from your match check. Never your notes or your stories.
        </p>
        <PrepButton first={!prep} />
      </form>

      <Drawer open={practiceOpen} onClose={closePractice} title="Practice your answer">
        <PracticePanel key={visit} applicationId={applicationId} question={practiceQuestion} onDone={closePractice} />
      </Drawer>
    </section>
  );
}

// Reads the pending state of the parent form, so it has to be a child of the <form>.
function PrepButton({ first }: { first: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <Button type="submit" variant={first ? 'gold' : 'outline'} disabled={pending} aria-busy={pending}>
        {pending ? 'Writing the questions' : first ? 'Prepare the questions' : 'Make new questions'}
      </Button>
      <p aria-live="polite" className="text-[14px] text-muted">
        {pending ? 'This takes about half a minute.' : ''}
      </p>
    </div>
  );
}

function QuestionItem({
  number,
  question,
  onPractice,
}: {
  number: number;
  question: InterviewQuestion;
  onPractice: (question: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const planId = useId();
  return (
    <li className="grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 border-b border-rule py-5 md:grid-cols-[36px_minmax(0,1fr)]">
      {/* Sits on the question's first line. */}
      <span className="pt-1 text-[14px] text-muted tnum">{number}</span>
      <div className="min-w-0">
        <p className="text-[13px] text-muted">{QUESTION_CATEGORY_LABELS[question.category]}</p>
        <p className="mt-1 font-serif text-[20px] leading-snug text-pretty">{question.question}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-6">
          <Button variant="text" size="sm" aria-expanded={open} aria-controls={planId} onClick={() => setOpen((v) => !v)}>
            {open ? 'Hide how to answer' : 'How to answer'}
          </Button>
          <Button variant="text" size="sm" aria-haspopup="dialog" onClick={() => onPractice(question.question)}>
            Practice
          </Button>
        </div>
        <div id={planId} hidden={!open} className="mt-3 border-l-2 border-anchor pl-4">
          <h3 className="text-[13px] font-semibold">What they are checking</h3>
          <p className="mt-1 text-[15px] leading-relaxed">{question.checking}</p>
          <h3 className="mt-4 text-[13px] font-semibold">How to answer</h3>
          <AnswerPlan outline={question.outline} />
        </div>
      </div>
    </li>
  );
}

/** The plan as numbered steps when the AI numbered it, otherwise as one paragraph. */
function AnswerPlan({ outline }: { outline: string }) {
  const steps = outlineSteps(outline);
  if (steps.length === 1) return <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-line">{steps[0]}</p>;
  return (
    <ol className="mt-1 flex flex-col gap-1.5">
      {steps.map((step, index) => (
        <li key={index} className="grid grid-cols-[20px_minmax(0,1fr)] text-[15px] leading-relaxed">
          <span className="text-muted tnum">{index + 1}</span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}
