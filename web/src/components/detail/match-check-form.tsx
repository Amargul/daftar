'use client';
// The match check form. The action comes from MatchSection, which owns the result.
// The gold "Run match check" link in the title block points here (#run-check).
import { useSyncExternalStore, type FormEvent } from 'react';
import { useFormStatus } from 'react-dom';
import { buttonClasses } from '@/components/ui/button';
import { Field, textareaClasses } from '@/components/ui/field';
import { readSkills, rememberSkills, subscribeSkills } from '@/lib/skills-storage';

const noSavedSkills = () => null;

export function MatchCheckForm({
  action,
  hasResult,
  savedJobPost,
}: {
  action: (payload: FormData) => void;
  hasResult: boolean;
  // The job post's text saved when the job was added from a link or pasted text: it fills the box.
  savedJobPost?: string;
}) {
  const savedSkills = useSyncExternalStore(subscribeSkills, readSkills, noSavedSkills);

  function remember(event: FormEvent<HTMLFormElement>) {
    rememberSkills(String(new FormData(event.currentTarget).get('skills') ?? ''));
  }

  return (
    // tabIndex -1: following the #run-check link moves focus here as well as scrolling.
    <form
      id="run-check"
      tabIndex={-1}
      action={action}
      onSubmit={remember}
      aria-labelledby="run-check-title"
      className="mt-12 flex scroll-mt-6 flex-col gap-6 border-t border-rule-strong pt-10 focus:outline-none"
    >
      <div>
        <h2 id="run-check-title" className="font-serif text-[28px] font-medium">
          {hasResult ? 'Run a new match check' : 'Run a match check'}
        </h2>
        <p className="mt-2 max-w-[56ch] text-[15px] text-muted">
          {hasResult
            ? 'The check replaces the score above. The last result stays until a new one finishes.'
            : 'Paste the job post and list your skills. The check shows which must-haves and nice-to-haves you already cover.'}
        </p>
      </div>
      <Field
        label="Job post"
        htmlFor="job-description"
        hint={savedJobPost ? 'Saved when you added this job. Edit it if the post has changed.' : undefined}
      >
        <textarea
          id="job-description"
          name="jobDescription"
          required
          rows={8}
          defaultValue={savedJobPost}
          placeholder="Paste the full job description here."
          className={`${textareaClasses} min-h-44`}
        />
      </Field>
      {/* Key on the saved list: the box fills in once the browser has read it, then keeps what is typed. */}
      <Field label="Your skills" htmlFor="skills" hint="Separate skills with commas or new lines. Saved on this computer.">
        <textarea
          key={savedSkills === null ? 'none' : 'saved'}
          id="skills"
          name="skills"
          required
          rows={3}
          defaultValue={savedSkills ?? ''}
          className={`${textareaClasses} min-h-24`}
        />
      </Field>
      <div>
        <SubmitButton />
      </div>
    </form>
  );
}

function SubmitButton() {
  // useFormStatus only reads the form it sits inside, so it lives in its own component.
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={buttonClasses('outline')}>
      {pending ? 'Checking the job post' : 'Run match check'}
    </button>
  );
}
