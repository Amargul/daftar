'use client';
// The add and edit form, shown in the drawer. The list page uses it in create mode,
// the detail page in edit mode.
import { useActionState, useCallback, useEffect, useId, useMemo, useState, type ChangeEvent } from 'react';
import { useFormStatus } from 'react-dom';
import { createApplicationAction, updateApplicationAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { Field, FormError, inputClasses, textareaClasses } from '@/components/ui/field';
import { toDateInput } from '@/lib/format';
import { applyImport } from '@/lib/job-import';
import { STATUSES, STATUS_LABELS, type Application, type JobImport, type Status } from '@/lib/types';
import { JobImportPanel } from './job-import-panel';

type Props = { mode: 'create' } | { mode: 'edit'; application: Application };

// The overview dispatches this on the N key, so the add drawer opens without a button press.
const ADD_EVENT = 'daftar:add-application';

/** The trigger button plus the drawer it opens. */
export function ApplicationFormDrawer(props: Props) {
  const [open, setOpen] = useState(false);
  // Stable, so the form's effect does not re-run on every render of this component.
  const close = useCallback(() => setOpen(false), []);
  const isEdit = props.mode === 'edit';

  useEffect(() => {
    if (isEdit) return;
    const openFromShortcut = () => setOpen(true);
    window.addEventListener(ADD_EVENT, openFromShortcut);
    return () => window.removeEventListener(ADD_EVENT, openFromShortcut);
  }, [isEdit]);

  return (
    <>
      {isEdit ? (
        <Button variant="outline" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          Edit application
        </Button>
      ) : (
        <Button variant="gold" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          Add application
        </Button>
      )}
      <Drawer open={open} onClose={close} title={isEdit ? 'Edit application' : 'Add application'}>
        <ApplicationForm {...props} onDone={close} />
      </Drawer>
    </>
  );
}

type TextKey = 'company' | 'role' | 'location' | 'appliedAt' | 'followUpAt' | 'jobUrl' | 'notes';
type Values = Record<TextKey, string> & { status: Status };

function initialValues(application?: Application): Values {
  return {
    company: application?.company ?? '',
    role: application?.role ?? '',
    location: application?.location ?? '',
    status: application?.status ?? 'applied',
    appliedAt: toDateInput(application?.appliedAt),
    followUpAt: toDateInput(application?.followUpAt),
    jobUrl: application?.jobUrl ?? '',
    notes: application?.notes ?? '',
  };
}

function ApplicationForm(props: Props & { onDone: () => void }) {
  const { onDone } = props;
  const application = props.mode === 'edit' ? props.application : undefined;
  const applicationId = application?.id;
  const uid = useId();
  const fieldId = (name: string) => `${uid}-${name}`;

  // The action is picked by mode. bind() fixes the id, so the server action gets (prev, formData).
  const action = useMemo(
    () => (applicationId ? updateApplicationAction.bind(null, applicationId) : createApplicationAction),
    [applicationId],
  );
  const [state, formAction] = useActionState(action, {});

  // The inputs are controlled, so React 19 clearing the form after an action cannot wipe
  // what the person typed when a save fails.
  const [values, setValues] = useState(() => initialValues(application));
  // From the job import (add form only): the job post's text, saved with the application, and the
  // fields the import could not find. Typing in a field takes it off the missing list.
  const [jobDescription, setJobDescription] = useState('');
  const [missing, setMissing] = useState<JobImport['missing']>([]);
  const bind = (key: TextKey) => ({
    value: values[key],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((current) => ({ ...current, [key]: event.target.value }));
      setMissing((current) => current.filter((name) => name !== key));
    },
  });
  const notFound = (key: JobImport['missing'][number]) => (missing.includes(key) ? 'Not found in the job post. Type it in.' : undefined);
  function imported(result: JobImport) {
    setValues((current) => applyImport(current, result));
    setJobDescription((current) => result.description ?? current);
    setMissing(result.missing);
  }
  const canSave = values.company.trim() !== '' && values.role.trim() !== '';

  // Close after a successful save. Each submit returns a new state object, so this runs once per save.
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  return (
    <form action={formAction} className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 py-6">
        {application ? null : (
          <>
            <JobImportPanel onImported={imported} />
            <input type="hidden" name="jobDescription" value={jobDescription} />
          </>
        )}
        <Field label="Company" htmlFor={fieldId('company')} hint={notFound('company')}>
          <input
            id={fieldId('company')}
            name="company"
            required
            // In the add form the job link comes first and takes the focus.
            data-autofocus={application ? true : undefined}
            autoComplete="organization"
            className={inputClasses}
            {...bind('company')}
          />
        </Field>
        <Field label="Role" htmlFor={fieldId('role')} hint={notFound('role')}>
          <input id={fieldId('role')} name="role" required autoComplete="off" className={inputClasses} {...bind('role')} />
        </Field>
        <Field label="Location" htmlFor={fieldId('location')} optional hint={notFound('location')}>
          <input
            id={fieldId('location')}
            name="location"
            autoComplete="off"
            placeholder="For example, Lahore, on-site"
            className={inputClasses}
            {...bind('location')}
          />
        </Field>

        <StageSegments name="status" value={values.status} onChange={(status) => setValues((c) => ({ ...c, status }))} />

        {/* Dates are stored as midnight UTC, so the plain yyyy-mm-dd value round-trips without shifting. */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <Field label="Applied on" htmlFor={fieldId('appliedAt')} optional>
            <input
              id={fieldId('appliedAt')}
              name="appliedAt"
              type="date"
              className={`${inputClasses} tnum`}
              {...bind('appliedAt')}
            />
          </Field>
          <Field label="Follow up on" htmlFor={fieldId('followUpAt')} optional>
            <input
              id={fieldId('followUpAt')}
              name="followUpAt"
              type="date"
              className={`${inputClasses} tnum`}
              {...bind('followUpAt')}
            />
          </Field>
        </div>

        {/* A text box, not type="url": the server adds https:// to links typed without it, and a url type would refuse them. */}
        <Field label="Job post link" htmlFor={fieldId('jobUrl')} optional hint="https:// is added if you leave it out.">
          <input
            id={fieldId('jobUrl')}
            name="jobUrl"
            inputMode="url"
            autoComplete="off"
            className={inputClasses}
            {...bind('jobUrl')}
          />
        </Field>

        <Field label="Notes" htmlFor={fieldId('notes')} optional>
          <textarea
            id={fieldId('notes')}
            name="notes"
            rows={4}
            placeholder="Who you spoke to, what comes next"
            className={textareaClasses}
            {...bind('notes')}
          />
        </Field>
      </div>

      <div className="flex flex-col gap-4 border-t border-rule px-6 py-4">
        <FormError
          message={state.error ? `Could not save. Your changes are still here. ${state.error}` : undefined}
        />
        <div className="flex items-center justify-end gap-3">
          <Button variant="text" onClick={onDone}>
            Cancel
          </Button>
          <SubmitButton label={application ? 'Save changes' : 'Save application'} disabled={!canSave} />
        </div>
      </div>
    </form>
  );
}

// The six stages as a ledger segmented control: a radio group, so arrow keys and screen readers work natively.
// The radios are visually hidden; the labels next to them carry the look and the focus ring.
function StageSegments({
  name,
  value,
  onChange,
}: {
  name: string;
  value: Status;
  onChange: (status: Status) => void;
}) {
  const uid = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-semibold text-ink">Stage</legend>
      <div className="grid grid-cols-2 gap-px border border-rule-control bg-rule-control sm:grid-cols-3">
        {STATUSES.map((status) => {
          const id = `${uid}-${status}`;
          return (
            <div key={status} className="relative">
              <input
                id={id}
                type="radio"
                name={name}
                value={status}
                checked={value === status}
                onChange={() => onChange(status)}
                className="peer sr-only"
              />
              <label
                htmlFor={id}
                className="flex min-h-11 cursor-pointer items-center justify-center bg-base px-2 text-center font-sans text-[15px] text-ink transition-colors duration-150 ease-out hover:bg-tint peer-checked:bg-anchor peer-checked:text-on-anchor peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[-4px] peer-focus-visible:outline-anchor peer-checked:hover:bg-anchor"
              >
                {STATUS_LABELS[status]}
              </label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

// Reads the pending state of the parent form, so it has to be a child of the <form>.
function SubmitButton({ label, disabled }: { label: string; disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="gold" disabled={pending || disabled}>
      {pending ? 'Saving' : label}
    </Button>
  );
}
