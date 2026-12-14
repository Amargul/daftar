'use client';
// The add and edit form, shown in the drawer. The list page uses it in create mode,
// the detail page in edit mode.
import { useActionState, useCallback, useEffect, useId, useMemo, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { PencilSimple, Plus } from '@phosphor-icons/react';
import { createApplicationAction, updateApplicationAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { Field, FormError, inputClasses, textareaClasses } from '@/components/ui/field';
import { toDateInput } from '@/lib/format';
import { STATUSES, STATUS_LABELS, type Application } from '@/lib/types';

type Props = { mode: 'create' } | { mode: 'edit'; application: Application };

/** The trigger button plus the drawer it opens. */
export function ApplicationFormDrawer(props: Props) {
  const [open, setOpen] = useState(false);
  // Stable, so the form's effect does not re-run on every render of this component.
  const close = useCallback(() => setOpen(false), []);
  const isEdit = props.mode === 'edit';

  return (
    <>
      {isEdit ? (
        <Button aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <PencilSimple size={16} aria-hidden="true" />
          Edit
        </Button>
      ) : (
        <Button variant="primary" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <Plus size={16} aria-hidden="true" />
          Add application
        </Button>
      )}
      <Drawer open={open} onClose={close} title={isEdit ? 'Edit application' : 'Add application'}>
        <ApplicationForm {...props} onDone={close} />
      </Drawer>
    </>
  );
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

  // Close after a successful save. Each submit returns a new state object, so this runs once per save.
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  return (
    // The form wraps the body and the footer, so the Save button submits it.
    <form action={formAction} className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 pb-6">
        <FormError message={state.error} />

        <Field label="Company" htmlFor={fieldId('company')}>
          <input
            id={fieldId('company')}
            name="company"
            required
            data-autofocus
            autoComplete="organization"
            defaultValue={application?.company}
            className={inputClasses}
          />
        </Field>

        <Field label="Role" htmlFor={fieldId('role')}>
          <input
            id={fieldId('role')}
            name="role"
            required
            autoComplete="off"
            defaultValue={application?.role}
            className={inputClasses}
          />
        </Field>

        <Field label="Location" htmlFor={fieldId('location')}>
          <input
            id={fieldId('location')}
            name="location"
            autoComplete="off"
            defaultValue={application?.location}
            className={inputClasses}
          />
        </Field>

        <Field label="Status" htmlFor={fieldId('status')}>
          <select
            id={fieldId('status')}
            name="status"
            defaultValue={application?.status ?? 'applied'}
            className={inputClasses}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        {/* Dates are stored as midnight UTC, so the plain yyyy-mm-dd value round-trips without shifting. */}
        <Field label="Applied on" htmlFor={fieldId('appliedAt')}>
          <input
            id={fieldId('appliedAt')}
            name="appliedAt"
            type="date"
            defaultValue={toDateInput(application?.appliedAt)}
            className={`${inputClasses} num`}
          />
        </Field>

        <Field label="Follow-up" htmlFor={fieldId('followUpAt')}>
          <input
            id={fieldId('followUpAt')}
            name="followUpAt"
            type="date"
            defaultValue={toDateInput(application?.followUpAt)}
            className={`${inputClasses} num`}
          />
        </Field>

        {/* A text box, not type="url": the server adds https:// to links typed without it, and a url type would refuse them. */}
        <Field
          label="Job post link"
          htmlFor={fieldId('jobUrl')}
          hint="The link to the job post. https:// is added if you leave it out."
        >
          <input
            id={fieldId('jobUrl')}
            name="jobUrl"
            inputMode="url"
            autoComplete="off"
            defaultValue={application?.jobUrl}
            className={inputClasses}
          />
        </Field>

        <Field label="Notes" htmlFor={fieldId('notes')}>
          <textarea
            id={fieldId('notes')}
            name="notes"
            rows={3}
            defaultValue={application?.notes}
            className={textareaClasses}
          />
        </Field>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
        <Button onClick={onDone}>Cancel</Button>
        <SubmitButton />
      </div>
    </form>
  );
}

// Reads the pending state of the parent form, so it has to be a child of the <form>.
function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" disabled={pending}>
      {pending ? 'Saving...' : 'Save'}
    </Button>
  );
}
