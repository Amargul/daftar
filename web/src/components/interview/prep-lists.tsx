// The two read-only parts of the prep: the skills to brush up on, and the questions to ask at the end.
// Both come from the saved prep, so they update when new questions are written.
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { InterviewPrep } from '@/lib/types';

const linkClasses = 'font-medium text-anchor underline decoration-rule-strong underline-offset-4 hover:decoration-anchor';

export function BrushUp({
  applicationId,
  prep,
  hasMatchCheck,
}: {
  applicationId: string;
  prep?: InterviewPrep;
  hasMatchCheck: boolean;
}) {
  let message: ReactNode = null;
  if (!prep) message = 'Once the questions are written, the skills worth a quick refresh show here.';
  else if (prep.brushUp.length === 0 && !hasMatchCheck)
    message = (
      <>
        Run a match check on the{' '}
        <Link href={`/applications/${applicationId}#run-check`} className={linkClasses}>
          application page
        </Link>{' '}
        to see which skills to brush up on.
      </>
    );
  else if (prep.brushUp.length === 0) message = 'Your match check found no gaps. Spend the time on your stories instead.';

  return (
    <section aria-labelledby="brush-up-title">
      <h2 id="brush-up-title" className="font-serif text-[28px] font-medium">
        Brush up
      </h2>
      {message ? (
        <div className="mt-4 border-t border-rule pt-4">
          <p className="max-w-[60ch] text-[15px] text-muted">{message}</p>
        </div>
      ) : (
        <ul className="mt-4 border-t border-rule-strong">
          {prep?.brushUp.map((item) => (
            <li
              key={item.skill}
              className="grid gap-2 border-b border-rule py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-8"
            >
              <p className="font-serif text-[20px] leading-snug break-words">{item.skill}</p>
              <div className="flex flex-col gap-2 text-[15px] leading-relaxed">
                <p>{item.why}</p>
                <p className="text-muted">
                  <span className="font-semibold text-ink">Quick prep: </span>
                  {item.tip}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AskThem({ prep }: { prep?: InterviewPrep }) {
  return (
    <section aria-labelledby="ask-title">
      <h2 id="ask-title" className="font-serif text-[22px] leading-12 font-medium">
        Questions to ask them
      </h2>
      {prep && prep.askThem.length > 0 ? (
        <ol className="mt-4 border-t border-rule">
          {prep.askThem.map((question, index) => (
            <li key={question} className="grid grid-cols-[20px_minmax(0,1fr)] gap-x-2 border-b border-rule py-4 text-[15px] leading-relaxed">
              <span className="text-muted tnum">{index + 1}</span>
              <span>{question}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 border-t border-rule pt-4 text-[15px] text-muted">
          Three good questions for the end of the interview show here once the questions are written.
        </p>
      )}
    </section>
  );
}
