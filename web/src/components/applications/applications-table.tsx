// The list of applications. The table shows from md up, the stacked list below it.
// Both use ApplicationRow, so the two layouts cannot drift apart in their data.
import type { Application } from '@/lib/types';
import { ApplicationRow } from './application-row';

// Column widths: the company and location take a share of the width, the fixed columns keep
// the dates and scores lined up, and the role takes what is left.
export const COLUMNS = [
  { label: 'Company', className: 'w-[24%] min-w-[160px]' },
  { label: 'Role', className: '' },
  { label: 'Status', className: 'w-[128px]' },
  { label: 'Location', className: 'w-[14%]' },
  { label: 'Applied on', className: 'w-[112px] text-right' },
  { label: 'Follow-up', className: 'w-[112px] text-right' },
  { label: 'Match', className: 'w-[80px] text-right' },
] as const;

export function ApplicationsTable({ applications }: { applications: Application[] }) {
  return (
    <>
      <div className="hidden overflow-x-auto border-y border-border bg-surface md:block">
        <table className="w-full min-w-[720px] table-fixed">
          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th
                  key={column.label}
                  scope="col"
                  className={`sticky top-0 h-8 border-b border-border bg-bg px-3 text-left text-xs font-medium text-text-muted first:pl-0 ${column.className}`}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {applications.map((application) => (
              <ApplicationRow key={application.id} application={application} variant="table" />
            ))}
          </tbody>
        </table>
      </div>

      <ul className="md:hidden">
        {applications.map((application) => (
          <ApplicationRow key={application.id} application={application} variant="stack" />
        ))}
      </ul>
    </>
  );
}
