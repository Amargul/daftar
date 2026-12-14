'use client';
// Your stories: three STAR stories (situation, task, action, result) that answer most behavioural
// questions. They are personal and reused for every interview, so they stay in this browser only:
// never sent to the API or the AI.
import { useId, useState, useSyncExternalStore } from 'react';
import { Field, inputClasses, textareaClasses } from '@/components/ui/field';
import { parseStories, readStories, rememberStories, subscribeStories, type Story } from '@/lib/stories-storage';

const noSavedStories = () => null;

const PARTS: ReadonlyArray<{ key: Exclude<keyof Story, 'title'>; label: string; hint: string; rows: number }> = [
  { key: 'situation', label: 'Situation', hint: 'Where you were and what was going on. One or two sentences.', rows: 2 },
  { key: 'task', label: 'Task', hint: 'What you had to do, and why it mattered.', rows: 2 },
  { key: 'action', label: 'Action', hint: 'What you did, step by step. Say I, not we.', rows: 4 },
  { key: 'result', label: 'Result', hint: 'What changed. A number makes it stick: time saved, sales, fewer errors.', rows: 2 },
];

/** "Not written yet", "2 of 4 parts written" or "Ready". */
function progress(story: Story): string {
  const written = PARTS.filter((part) => story[part.key].trim()).length;
  if (written === 0) return 'Not written yet';
  return written === PARTS.length ? 'Ready' : `${written} of ${PARTS.length} parts written`;
}

export function Stories() {
  const uid = useId();
  const saved = useSyncExternalStore(subscribeStories, readStories, noSavedStories);
  // null until the person types: until then the saved stories are shown.
  const [edits, setEdits] = useState<Story[] | null>(null);
  const stories = edits ?? parseStories(saved);
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState<number | null>(null);

  function change(index: number, key: keyof Story, value: string) {
    setEdits(stories.map((story, i) => (i === index ? { ...story, [key]: value } : story)));
    setStatus('');
  }

  function save() {
    if (!edits) return;
    rememberStories(edits);
    setStatus('Saved on this computer.');
  }

  return (
    <section aria-labelledby="stories-title">
      <h2 id="stories-title" className="font-serif text-[28px] font-medium">
        Your stories
      </h2>
      <p className="mt-2 max-w-[60ch] text-[15px] text-muted">
        Three true stories answer most behavioural questions. Write them once and use them in every interview. They stay
        in this browser and are never sent to the AI.
      </p>

      <ul className="mt-6 border-t border-rule-strong">
        {stories.map((story, index) => {
          const isOpen = open === index;
          const panelId = `${uid}-story-${index}`;
          const field = (name: string) => `${uid}-${index}-${name}`;
          return (
            <li key={index} className="border-b border-rule">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : index)}
                className="group flex min-h-16 w-full cursor-pointer items-center justify-between gap-4 py-3 text-left"
              >
                <span className="min-w-0">
                  <span className="block font-serif text-[20px] leading-snug break-words group-hover:underline underline-offset-4">
                    {story.title.trim() || `Story ${index + 1}`}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted">{progress(story)}</span>
                </span>
                <span className="shrink-0 text-[14px] font-semibold text-anchor underline decoration-rule-strong underline-offset-4">
                  {isOpen ? 'Close' : 'Write'}
                </span>
              </button>

              <div id={panelId} hidden={!isOpen} className="flex flex-col gap-5 pt-1 pb-7">
                <Field label="Title" htmlFor={field('title')} hint="A few words you will remember it by.">
                  <input
                    id={field('title')}
                    autoComplete="off"
                    maxLength={80}
                    value={story.title}
                    onChange={(event) => change(index, 'title', event.target.value)}
                    onBlur={save}
                    placeholder="For example: Cut checkout load time in half"
                    className={inputClasses}
                  />
                </Field>
                {PARTS.map((part) => (
                  <Field key={part.key} label={part.label} htmlFor={field(part.key)} hint={part.hint}>
                    <textarea
                      id={field(part.key)}
                      rows={part.rows}
                      maxLength={1200}
                      value={story[part.key]}
                      onChange={(event) => change(index, part.key, event.target.value)}
                      onBlur={save}
                      className={textareaClasses}
                    />
                  </Field>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="mt-3 min-h-5 text-[14px] text-muted">
        {status}
      </p>
    </section>
  );
}
