// The applications list. A Server Component: it loads the data on the server and
// passes plain rows to the client pieces (only the drawer needs JavaScript in the browser).
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ApplicationFormDrawer } from '@/components/applications/application-form-drawer';
import { ApplicationsTable } from '@/components/applications/applications-table';
import { StatusTabs, type TabCounts } from '@/components/applications/status-tabs';
import { buttonClasses } from '@/components/ui/button';
import { api, ApiError } from '@/lib/api';
import { isStatus, type Application, type Status } from '@/lib/types';

// The root layout's title template does not apply to its own page, so the full title is written here.
export const metadata: Metadata = { title: 'Applications · Job Tracker' };

function countByStatus(applications: Application[]): TabCounts {
  const counts: TabCounts = {
    all: applications.length,
    saved: 0,
    applied: 0,
    interviewing: 0,
    offer: 0,
    rejected: 0,
    withdrawn: 0,
  };
  for (const application of applications) counts[application.status] += 1;
  return counts;
}

export default async function ApplicationsPage({ searchParams }: PageProps<'/'>) {
  const { status: rawStatus } = await searchParams;
  // An unknown status in the URL is ignored, so a bad link shows the full list.
  const active: Status | undefined = typeof rawStatus === 'string' && isStatus(rawStatus) ? rawStatus : undefined;

  let all: Application[];
  try {
    all = await api.listAll();
  } catch (error) {
    // Only API errors get the message here. Anything else goes to error.tsx.
    if (!(error instanceof ApiError)) throw error;
    return (
      <Shell>
        <div className="flex flex-col items-start gap-3 pt-12">
          <p role="alert" className="text-[13px] text-danger">
            Could not load applications. Try again.
          </p>
          <p className="text-[13px] text-text-muted">{error.message}</p>
          <p className="text-[13px] text-text-muted">
            Start the API with <code className="num">npm run start:dev</code> in the api folder.
          </p>
          <Link href={active ? `/?status=${active}` : '/'} className={buttonClasses('secondary')}>
            Retry
          </Link>
        </div>
      </Shell>
    );
  }

  // The tab counts always cover the full list, so they stay right while a filter is on.
  const counts = countByStatus(all);
  const rows = active ? all.filter((application) => application.status === active) : all;

  return (
    <Shell active={active} counts={counts}>
      {rows.length === 0 ? (
        <div className="flex flex-col items-start gap-3 pt-12">
          <p className="text-sm text-text-muted">
            {active ? 'No applications with this status.' : 'No applications yet.'}
          </p>
          <ApplicationFormDrawer mode="create" />
        </div>
      ) : (
        <ApplicationsTable applications={rows} />
      )}
    </Shell>
  );
}

// The top bar and the page container. Wide: title, tabs and Add on one line.
// Below 1100px: title and Add on the first row, the tabs on a full-width second row.
function Shell({ active, counts, children }: { active?: Status; counts?: TabCounts; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 md:px-6">
      <header className="grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-6 border-b border-border min-[1100px]:grid-cols-[auto_1fr_auto]">
        <h1 className="col-start-1 row-start-1 text-[22px] leading-[1.3] font-semibold tracking-[-0.01em] text-text">
          Applications
        </h1>
        {counts ? (
          <StatusTabs
            active={active}
            counts={counts}
            className="col-span-2 row-start-2 justify-self-stretch min-[1100px]:col-span-1 min-[1100px]:col-start-2 min-[1100px]:row-start-1 min-[1100px]:justify-self-end"
          />
        ) : null}
        <div className="col-start-2 row-start-1 justify-self-end min-[1100px]:col-start-3">
          <ApplicationFormDrawer mode="create" />
        </div>
      </header>
      <div className="py-6">{children}</div>
    </main>
  );
}
