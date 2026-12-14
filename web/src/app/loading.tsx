// Shown while the list loads. Static skeleton rows (no spinner, no shimmer), with the
// same column widths as the real table so the page does not jump when the data arrives.
import { COLUMNS } from '@/components/applications/applications-table';

// Bar widths per column, as a share of the column. One fixed value each, so the rows line up.
const BAR_WIDTHS = ['w-[70%]', 'w-[60%]', 'w-[60%]', 'w-[50%]', 'w-[60%]', 'w-[60%]', 'w-[40%]'];
const ROWS = 6;

export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 md:px-6" aria-busy="true">
      <p role="status" className="sr-only">
        Loading applications
      </p>
      <header className="flex h-14 items-center border-b border-border">
        <h1 className="text-[22px] leading-[1.3] font-semibold tracking-[-0.01em] text-text">Applications</h1>
      </header>
      <div className="py-6">
        <div aria-hidden="true" className="hidden overflow-x-auto border-y border-border bg-surface md:block">
          <table className="w-full min-w-[720px] table-fixed">
            <thead>
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column.label} className={`h-8 border-b border-border bg-bg first:pl-0 ${column.className}`} />
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: ROWS }, (_, row) => (
                <tr key={row} className="h-10 border-b border-border">
                  {BAR_WIDTHS.map((width, column) => (
                    <td key={column} className="px-3 first:pl-0">
                      <div className={`h-3 ${width} rounded-badge bg-skeleton`} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul aria-hidden="true" className="md:hidden">
          {Array.from({ length: ROWS }, (_, row) => (
            <li key={row} className="flex flex-col gap-2 border-b border-border py-3">
              <div className="h-3 w-[55%] rounded-badge bg-skeleton" />
              <div className="h-3 w-[35%] rounded-badge bg-skeleton" />
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
