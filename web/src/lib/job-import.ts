// Wording for the job import, kept as pure functions so they are easy to test.
import type { JobImport } from './types';

const FIELD_NAMES: Record<JobImport['missing'][number], string> = {
  company: 'the company',
  role: 'the role',
  location: 'the location',
};

/** "a, b and c" */
function list(items: string[]): string {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** The line under the import: where the details came from, what is missing, and what happens next. */
export function importSummary(result: JobImport, from: 'link' | 'text'): string {
  const source =
    result.method === 'page'
      ? 'Filled in from the job details the page publishes.'
      : from === 'link'
        ? 'Filled in by AI from the page.'
        : 'Filled in by AI from the text.';
  const missing = result.missing.length
    ? ` Not found: ${list(result.missing.map((name) => FIELD_NAMES[name]))}. Type ${result.missing.length === 1 ? 'it' : 'them'} in below.`
    : ' Check them, then save.';
  const description = result.description ? ' The job description is saved with it, ready for the match check.' : '';
  return `${source}${missing}${description}`;
}

/** The form values after an import: found values replace the typed ones, missing ones keep what was typed. */
export function applyImport<T extends { company: string; role: string; location: string; jobUrl: string }>(values: T, result: JobImport): T {
  return {
    ...values,
    company: result.company ?? values.company,
    role: result.role ?? values.role,
    location: result.location ?? values.location,
    jobUrl: result.jobUrl ?? values.jobUrl,
  };
}
