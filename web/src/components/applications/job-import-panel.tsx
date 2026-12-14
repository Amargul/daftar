'use client';
// "Start from the job post": paste a link (or the job text) and the add form fills itself in.
// It sits inside the add form, and a form cannot hold another form, so its buttons call the
// server action directly instead of submitting. Nothing is saved until the person saves the form.
import { useId, useState, useTransition, type KeyboardEvent } from 'react';
import { importJobAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { FormError, inputClasses, textareaClasses } from '@/components/ui/field';
import { importSummary } from '@/lib/job-import';
import type { JobImport } from '@/lib/types';

export function JobImportPanel({ onImported }: { onImported: (result: JobImport) => void }) {
  const uid = useId();
  const [link, setLink] = useState('');
  const [text, setText] = useState('');
  const [showText, setShowText] = useState(false);
  const [error, setError] = useState<string>();
  const [note, setNote] = useState('');
  const [pending, startTransition] = useTransition();

  function read(input: { url: string } | { text: string }) {
    setError(undefined);
    setNote('');
    startTransition(async () => {
      const state = await importJobAction(input);
      if (state.result) {
        onImported(state.result);
        setNote(importSummary(state.result, 'url' in input ? 'link' : 'text'));
      } else {
        setError(state.error ?? 'The job post could not be read.');
        // Most failures can be fixed by pasting the text, so the box opens under the message.
        if ('url' in input) setShowText(true);
      }
    });
  }

  // Enter in the link box reads the link; it must not submit (save) the add form around it.
  function onLinkKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (link.trim() && !pending) read({ url: link });
  }

  return (
    <section aria-labelledby={`${uid}-title`} className="flex flex-col gap-4 border-b border-rule pb-6">
      <div>
        <h3 id={`${uid}-title`} className="font-serif text-[20px] font-medium">
          Start from the job post
        </h3>
        <p className="mt-1 text-[14px] leading-relaxed text-muted">
          Paste the link and Daftar fills in the company, role and location. You check them before saving.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${uid}-link`} className="text-[13px] font-semibold text-ink">
          Job post link
        </label>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <input
            id={`${uid}-link`}
            inputMode="url"
            autoComplete="off"
            placeholder="https://careers.company.com/jobs/123"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            onKeyDown={onLinkKey}
            data-autofocus
            className={inputClasses}
          />
          <Button disabled={pending || !link.trim()} aria-busy={pending} onClick={() => read({ url: link })}>
            {pending && !showText ? 'Reading' : 'Fill in'}
          </Button>
        </div>
      </div>

      <FormError message={error} />

      {showText ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <label htmlFor={`${uid}-text`} className="text-[13px] font-semibold text-ink">
              Job post text
            </label>
            <textarea
              id={`${uid}-text`}
              rows={6}
              maxLength={20000}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Open the job post, select all of its text, copy it and paste it here."
              className={`${textareaClasses} min-h-36`}
            />
            <p className="text-[13px] text-muted">Works for every site, LinkedIn included.</p>
          </div>
          <div>
            <Button disabled={pending || text.trim().length < 50} aria-busy={pending} onClick={() => read({ text })}>
              {pending && showText ? 'Reading' : 'Fill in from text'}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button variant="text" size="sm" onClick={() => setShowText(true)}>
            Paste the job text instead
          </Button>
        </div>
      )}

      <p aria-live="polite" className="text-[14px] leading-relaxed text-ink empty:hidden">
        {pending ? 'Reading the job post. This takes a few seconds.' : note}
      </p>
    </section>
  );
}
