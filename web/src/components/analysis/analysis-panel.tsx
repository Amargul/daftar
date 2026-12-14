'use client';
// The AI match panel on the detail page: the job post form on the left, the result on the right.
import { useActionState, useMemo, useState, useSyncExternalStore } from 'react';
import { analyzeApplicationAction, type AnalyzeState } from '@/app/actions';
import { FormError, textareaClasses } from '@/components/ui/field';
import type { Analysis } from '@/lib/types';
import { AnalysisResult } from './analysis-result';

// Your skills are remembered on this device only, so you do not retype them for every job.
const SKILLS_KEY = 'jobtracker.skills';

// Nothing changes the stored value while the page is open, so there is nothing to subscribe to.
function subscribeToNothing() {
  return () => {};
}

// Read on the client only. The server snapshot is '', so the server HTML and the first client
// render match, and the saved skills appear right after hydration.
function readRememberedSkills(): string {
  try {
    return window.localStorage.getItem(SKILLS_KEY) ?? '';
  } catch {
    return ''; // storage can be blocked; the field then starts empty
  }
}

const submitClasses =
  'inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-control bg-primary px-3 text-[13px] font-medium text-on-primary transition-[background-color,transform] duration-[120ms] ease-out hover:bg-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-skeleton disabled:text-text-muted disabled:active:scale-100';

export function AnalysisPanel({
  applicationId,
  initial,
}: {
  applicationId: string;
  initial?: Analysis;
}) {
  const [jobDescription, setJobDescription] = useState('');
  // What the user typed, once they type. Until then the value remembered on this device shows.
  const [typedSkills, setTypedSkills] = useState<string | null>(null);
  const rememberedSkills = useSyncExternalStore(subscribeToNothing, readRememberedSkills, () => '');
  const skills = typedSkills ?? rememberedSkills;

  // Bind the id once, so the action keeps the same identity between renders.
  const action = useMemo(() => analyzeApplicationAction.bind(null, applicationId), [applicationId]);
  const [state, formAction, isPending] = useActionState<AnalyzeState, FormData>(action, {});

  function rememberSkills() {
    try {
      window.localStorage.setItem(SKILLS_KEY, skills);
    } catch {
      // Not saved, but the check still runs.
    }
  }

  // Show the new result after a check; otherwise the one saved on the application.
  const analysis = state.analysis ?? initial;

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-[5fr_7fr] md:items-start">
      <form action={formAction} onSubmit={rememberSkills} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="job-description" className="text-xs font-medium text-text">
            Job post
          </label>
          <textarea
            id="job-description"
            name="jobDescription"
            rows={10}
            value={jobDescription}
            onChange={(event) => setJobDescription(event.target.value)}
            disabled={isPending}
            aria-describedby="job-description-hint"
            className={`${textareaClasses} min-h-[280px] resize-y`}
          />
          <p id="job-description-hint" className="text-xs text-text-muted">
            Paste the full posting, 50 to 20,000 characters.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="skills" className="text-xs font-medium text-text">
            Your skills
          </label>
          <textarea
            id="skills"
            name="skills"
            rows={3}
            value={skills}
            onChange={(event) => setTypedSkills(event.target.value)}
            disabled={isPending}
            placeholder="React, TypeScript, Node.js, MongoDB"
            aria-describedby="skills-hint"
            className={`${textareaClasses} min-h-24 resize-y`}
          />
          <p id="skills-hint" className="text-xs text-text-muted">
            One skill per line or comma-separated.
          </p>
        </div>

        <p className="text-xs text-text-muted">
          The job post and your skills are sent to Google Gemini. The post is not saved.
        </p>

        <FormError message={state.error} />

        <button type="submit" disabled={isPending} className={submitClasses}>
          {isPending ? 'Checking… about 10 seconds' : 'Check match'}
        </button>
      </form>

      <div>
        <AnalysisResult analysis={analysis} />
      </div>
    </div>
  );
}
