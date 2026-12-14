'use client';
// The email writer. Two steps in one drawer:
// 1. Choose the email (the likely one is picked already), paste their message for a reply, add points.
// 2. Edit the draft, fill the blanks, copy it or open it in the email app, then log it with "I sent it".
// Daftar never sends email itself; the person always reads and sends their own message.
import { useActionState, useCallback, useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react';
import { useFormStatus } from 'react-dom';
import { draftEmailAction, recordContactAction } from '@/app/actions';
import { Button, buttonClasses } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Drawer } from '@/components/ui/drawer';
import { Field, FormError, inputClasses, textareaClasses } from '@/components/ui/field';
import {
  addDaysToInput,
  composeEmail,
  EMAIL_OPTIONS,
  emailAdvice,
  findBlanks,
  mailtoHref,
  POINTS_EXAMPLES,
  todayInput,
} from '@/lib/email';
import { readSignature, rememberSignature, subscribeSignature } from '@/lib/signature-storage';
import type { Application, EmailDraft, EmailKind } from '@/lib/types';

const noSavedSignature = () => null;
// The reminder after sending: a week later, the usual gap between follow-ups.
const REMINDER_DAYS = 7;

/** The trigger button and the drawer. `primary` makes it the screen's gold action (a follow-up is due). */
export function EmailDrawer({
  application,
  suggested,
  primary,
}: {
  application: Application;
  suggested: EmailKind;
  primary: boolean;
}) {
  const [open, setOpen] = useState(false);
  // A new key each time it opens, so every visit starts fresh but the drawer can still slide out.
  const [visit, setVisit] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const label = primary ? 'Write the follow-up' : 'Write an email';

  return (
    <>
      <Button
        variant={primary ? 'gold' : 'outline'}
        aria-haspopup="dialog"
        onClick={() => {
          setVisit((n) => n + 1);
          setOpen(true);
        }}
      >
        {label}
      </Button>
      <Drawer open={open} onClose={close} title="Write an email">
        <EmailComposer key={visit} application={application} suggested={suggested} onDone={close} />
      </Drawer>
    </>
  );
}

type Request = { kind: EmailKind; message: string; recipientName: string; points: string };

function EmailComposer({
  application,
  suggested,
  onDone,
}: {
  application: Application;
  suggested: EmailKind;
  onDone: () => void;
}) {
  const draftAction = useMemo(() => draftEmailAction.bind(null, application.id), [application.id]);
  const [state, formAction] = useActionState(draftAction, {});

  // The request stays in state, so "Write again" comes back to what was typed.
  const [request, setRequest] = useState<Request>({ kind: suggested, message: '', recipientName: '', points: '' });
  const [draft, setDraft] = useState<EmailDraft | null>(null);
  const [shownState, setShownState] = useState(state);
  // A new draft from the server moves to step 2 (adjusting state while rendering, the React-approved way).
  if (state !== shownState) {
    setShownState(state);
    if (state.draft) setDraft(state.draft);
  }

  if (draft) {
    return (
      <DraftEditor
        key={`${draft.subject}|${draft.body}`}
        application={application}
        draft={draft}
        onBack={() => setDraft(null)}
        onDone={onDone}
      />
    );
  }

  return (
    <RequestForm
      application={application}
      suggested={suggested}
      request={request}
      onChange={setRequest}
      action={formAction}
      error={state.error}
      onCancel={onDone}
    />
  );
}

function RequestForm({
  application,
  suggested,
  request,
  onChange,
  action,
  error,
  onCancel,
}: {
  application: Application;
  suggested: EmailKind;
  request: Request;
  onChange: (next: Request) => void;
  action: (form: FormData) => void;
  error?: string;
  onCancel: () => void;
}) {
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const set = (key: keyof Request) => (value: string) => onChange({ ...request, [key]: value });
  const advice = emailAdvice(application, request.kind);
  const isReply = request.kind === 'reply';
  const ready = !isReply || request.message.trim().length >= 20;

  return (
    <form action={action} className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 py-6">
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-ink">What do you need to send?</legend>
          <div className="flex flex-col gap-px border border-rule-control bg-rule-control">
            {EMAIL_OPTIONS.map((option) => {
              const selected = request.kind === option.kind;
              return (
                <div key={option.kind} className="relative">
                  <input
                    id={id(option.kind)}
                    type="radio"
                    name="kind"
                    value={option.kind}
                    checked={selected}
                    onChange={() => set('kind')(option.kind)}
                    data-autofocus={selected ? true : undefined}
                    className="peer sr-only"
                  />
                  <label
                    htmlFor={id(option.kind)}
                    className={`flex min-h-11 cursor-pointer items-center justify-between gap-4 px-4 py-2.5 transition-colors duration-150 ease-out peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[-4px] ${
                      selected
                        ? 'bg-anchor text-on-anchor peer-focus-visible:outline-on-anchor'
                        : 'bg-base text-ink hover:bg-tint peer-focus-visible:outline-anchor'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold">{option.label}</span>
                      <span className={`block text-[13px] ${selected ? 'text-on-anchor-muted' : 'text-muted'}`}>
                        {option.hint}
                      </span>
                    </span>
                    {option.kind === suggested ? (
                      <span className={`shrink-0 text-[13px] ${selected ? 'text-on-anchor-muted' : 'text-muted'}`}>
                        Suggested
                      </span>
                    ) : null}
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        {advice ? <p className="border-l-2 border-anchor pl-3 text-[14px] leading-relaxed text-ink">{advice}</p> : null}

        {isReply ? (
          <Field
            label="Their message"
            htmlFor={id('message')}
            hint="Email addresses and phone numbers are taken out before the AI sees it. It is not saved."
          >
            <textarea
              id={id('message')}
              name="message"
              rows={7}
              required
              value={request.message}
              onChange={(event) => set('message')(event.target.value)}
              placeholder="Paste the email or LinkedIn message here."
              className={`${textareaClasses} min-h-40`}
            />
          </Field>
        ) : null}

        <Field label="Their name" htmlFor={id('recipientName')} optional hint="For the greeting, for example Sana.">
          <input
            id={id('recipientName')}
            name="recipientName"
            autoComplete="off"
            maxLength={60}
            value={request.recipientName}
            onChange={(event) => set('recipientName')(event.target.value)}
            className={inputClasses}
          />
        </Field>

        <Field label="What to include" htmlFor={id('points')} optional hint={POINTS_EXAMPLES[request.kind]}>
          <textarea
            id={id('points')}
            name="points"
            rows={3}
            maxLength={600}
            value={request.points}
            onChange={(event) => set('points')(event.target.value)}
            className={textareaClasses}
          />
        </Field>

        <p className="text-[13px] leading-relaxed text-muted">
          The AI sees the company, role, stage, dates and matched skills, plus what you type here. Never your notes.
        </p>

        <FormError message={error} />
      </div>

      <div className="flex items-center justify-end gap-4 border-t border-rule px-6 py-4">
        <Button variant="text" onClick={onCancel}>
          Cancel
        </Button>
        <WriteButton disabled={!ready} />
      </div>
    </form>
  );
}

// Reads the pending state of the parent form, so it has to be a child of the <form>.
function WriteButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="gold" disabled={pending || disabled} aria-busy={pending}>
      {pending ? 'Writing the email' : 'Write the email'}
    </Button>
  );
}

function DraftEditor({
  application,
  draft,
  onBack,
  onDone,
}: {
  application: Application;
  draft: EmailDraft;
  onBack: () => void;
  onDone: () => void;
}) {
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const savedSignature = useSyncExternalStore(subscribeSignature, readSignature, noSavedSignature);

  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  // null until the person edits it: until then the saved signature is shown.
  const [signatureEdit, setSignatureEdit] = useState<string | null>(null);
  const signature = signatureEdit ?? savedSignature ?? '';
  const [to, setTo] = useState('');
  const [copied, setCopied] = useState('');

  const today = todayInput();
  const [sentAt, setSentAt] = useState(today);
  const [remind, setRemind] = useState(true);
  const [followUpAt, setFollowUpAt] = useState(addDaysToInput(today, REMINDER_DAYS));

  const recordAction = useMemo(() => recordContactAction.bind(null, application.id), [application.id]);
  const [state, formAction] = useActionState(recordAction, {});
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  const blanks = findBlanks(subject, body, signature);
  const fullText = composeEmail(body, signature);

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${what} copied.`);
    } catch {
      setCopied('Copying is blocked here. Select the text and copy it instead.');
    }
  }

  return (
    <form action={formAction} className="flex min-h-0 flex-1 flex-col">
      <input type="hidden" name="kind" value={draft.kind} />
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 py-6">
        {blanks.length > 0 ? (
          <div className="flex flex-col items-start gap-2">
            <Chip variant="overdue">
              Fill {blanks.length} {blanks.length === 1 ? 'blank' : 'blanks'} before sending
            </Chip>
            <p className="text-[14px] leading-relaxed text-ink">{blanks.join(', ')}</p>
          </div>
        ) : null}

        <Field label="Subject" htmlFor={id('subject')}>
          <input
            id={id('subject')}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            data-autofocus
            className={inputClasses}
          />
        </Field>

        <Field label="Email" htmlFor={id('body')} hint="Edit it so it sounds like you.">
          <textarea
            id={id('body')}
            rows={11}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className={`${textareaClasses} min-h-56`}
          />
        </Field>

        <Field
          label="Signature"
          htmlFor={id('signature')}
          hint="Saved on this computer and added under the email. Never sent to the AI."
        >
          <textarea
            id={id('signature')}
            rows={3}
            value={signature}
            onChange={(event) => setSignatureEdit(event.target.value)}
            onBlur={() => rememberSignature(signature)}
            placeholder={'Best regards,\nYour name\nYour phone or LinkedIn'}
            className={textareaClasses}
          />
        </Field>

        <Field label="Send to" htmlFor={id('to')} optional hint="Only used to open your email app. Not saved.">
          <input
            id={id('to')}
            type="email"
            autoComplete="off"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            placeholder="hr@company.com"
            className={inputClasses}
          />
        </Field>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => copy(fullText, 'Email')}>Copy email</Button>
            <a href={mailtoHref(to, subject, fullText)} className={buttonClasses('outline')}>
              Open in email app
            </a>
            <Button variant="text" onClick={() => copy(subject, 'Subject')}>
              Copy subject
            </Button>
          </div>
          <p aria-live="polite" className="min-h-5 text-[14px] text-muted">
            {copied}
          </p>
        </div>

        <fieldset className="flex flex-col gap-5 border-t border-rule-strong pt-6">
          <legend className="float-left mb-1 w-full font-serif text-[22px] font-medium">After you send it</legend>
          <Field label="Sent on" htmlFor={id('sentAt')}>
            <input
              id={id('sentAt')}
              name="sentAt"
              type="date"
              required
              value={sentAt}
              max={today}
              onChange={(event) => setSentAt(event.target.value)}
              className={inputClasses}
            />
          </Field>
          <div className="flex flex-col gap-2">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] text-ink">
              <input
                type="checkbox"
                name="remind"
                checked={remind}
                onChange={(event) => setRemind(event.target.checked)}
                className="size-5 shrink-0 cursor-pointer accent-(--anchor)"
              />
              Remind me to follow up if they do not answer
            </label>
            <input
              aria-label="Follow-up reminder date"
              name="followUpAt"
              type="date"
              value={followUpAt}
              min={sentAt}
              disabled={!remind}
              onChange={(event) => setFollowUpAt(event.target.value)}
              className={inputClasses}
            />
          </div>
          <FormError message={state.error} />
        </fieldset>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-rule px-6 py-4">
        <Button variant="text" onClick={onBack}>
          Write again
        </Button>
        <SentButton />
      </div>
    </form>
  );
}

function SentButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="gold" disabled={pending} aria-busy={pending}>
      {pending ? 'Saving' : 'I sent it'}
    </Button>
  );
}
