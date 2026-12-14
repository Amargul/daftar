'use client';
// The interview type as a segmented choice: radio buttons underneath, so arrow keys and forms work.
// Two across in the side column, four across in the wide column (`wide`).
import { useId } from 'react';
import { INTERVIEW_KIND_LABELS } from '@/lib/interview';
import { INTERVIEW_KINDS, type InterviewKind } from '@/lib/types';

export function KindPicker({
  legend,
  name,
  value,
  onChange,
  wide = false,
}: {
  legend: string;
  name: string;
  value: InterviewKind;
  onChange: (kind: InterviewKind) => void;
  wide?: boolean;
}) {
  const uid = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-semibold text-ink">{legend}</legend>
      <div className={`grid grid-cols-2 gap-px border border-rule-control bg-rule-control ${wide ? 'sm:grid-cols-4' : ''}`}>
        {INTERVIEW_KINDS.map((kind) => {
          const selected = value === kind;
          const id = `${uid}-${kind}`;
          return (
            <div key={kind} className="relative">
              <input
                id={id}
                type="radio"
                name={name}
                value={kind}
                checked={selected}
                onChange={() => onChange(kind)}
                className="peer sr-only"
              />
              <label
                htmlFor={id}
                className={`flex min-h-11 cursor-pointer items-center justify-center px-3 text-center text-[14px] font-semibold transition-colors duration-150 ease-out peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[-4px] ${
                  selected
                    ? 'bg-anchor text-on-anchor peer-focus-visible:outline-on-anchor'
                    : 'bg-base text-ink hover:bg-tint peer-focus-visible:outline-anchor'
                }`}
              >
                {INTERVIEW_KIND_LABELS[kind]}
              </label>
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
