import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { AnalysisPanel } from '@/components/analysis/analysis-panel';
import { ApplicationFormDrawer } from '@/components/applications/application-form-drawer';
import { DeleteApplicationButton } from '@/components/applications/delete-application-button';
import { StatusBadge } from '@/components/ui/status-badge';
import { buttonClasses } from '@/components/ui/button';
import { api, ApiError } from '@/lib/api';
import { formatDate, isOverdue } from '@/lib/format';
import { isApplicationId, type Application } from '@/lib/types';

// Shown in place of a missing value, so empty facts stay quiet.
function Empty() {
  return <span className="text-text-muted">-</span>;
}

type RouteParams = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: RouteParams): Promise<Metadata> {
  const { id } = await params;
  if (!isApplicationId(id)) return { title: 'Application' };
  try {
    const application = await api.get(id);
    return { title: `${application.company} · ${application.role}` };
  } catch {
    return { title: 'Application' };
  }
}

export default async function ApplicationPage({ params }: RouteParams) {
  const { id } = await params;
  // A bad id never reaches the API: it is not a valid Mongo id, so it cannot exist.
  if (!isApplicationId(id)) notFound();

  let application: Application;
  try {
    application = await api.get(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    return (
      <main className="mx-auto w-full max-w-[var(--container-max)] px-6 py-12 max-md:px-4">
        <p role="alert" className="text-[13px] text-danger">
          Could not load this application. Try again.
        </p>
        <Link href={`/applications/${id}`} className={`${buttonClasses('secondary')} mt-4`}>
          Retry
        </Link>
      </main>
    );
  }

  const overdue = isOverdue(application.followUpAt);

  return (
    <main className="mx-auto w-full max-w-[var(--container-max)] px-6 max-md:px-4">
      <header className="flex h-14 items-center justify-between border-b border-border">
        <Link
          href="/"
          className="inline-flex h-8 items-center gap-1.5 rounded-control px-2 text-[13px] font-medium text-text-muted transition-colors duration-[120ms] ease-out hover:text-text"
        >
          <ArrowLeft size={16} aria-hidden />
          Applications
        </Link>
        <div className="flex items-center gap-2">
          <ApplicationFormDrawer mode="edit" application={application} />
          <DeleteApplicationButton id={application.id} />
        </div>
      </header>

      <section className="pt-6">
        <h1 className="text-[22px] leading-[1.3] font-semibold tracking-[-0.01em] text-text">
          {application.company}
        </h1>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <p className="text-sm text-text-muted">{application.role}</p>
          <StatusBadge status={application.status} />
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-text">Applied on</dt>
            <dd className="num mt-1 text-[13px]">
              {application.appliedAt ? formatDate(application.appliedAt) : <Empty />}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-text">Follow-up</dt>
            <dd className="num mt-1 flex items-baseline gap-2 text-[13px]">
              {application.followUpAt ? formatDate(application.followUpAt) : <Empty />}
              {overdue ? <span className="font-sans text-xs font-medium text-danger">Overdue</span> : null}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-text">Location</dt>
            <dd className="mt-1 text-sm">{application.location || <Empty />}</dd>
          </div>
        </dl>

        {application.jobUrl ? (
          <div className="mt-5 min-w-0">
            <p className="text-xs font-medium text-text">Job post</p>
            {/* noreferrer: the job board does not get this page's address. */}
            <a
              href={application.jobUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 block truncate text-sm text-accent underline underline-offset-2"
            >
              {application.jobUrl}
            </a>
          </div>
        ) : null}

        {application.notes ? (
          <div className="mt-5">
            <p className="text-xs font-medium text-text">Notes</p>
            <p className="mt-1 max-w-[65ch] text-sm leading-normal whitespace-pre-line">{application.notes}</p>
          </div>
        ) : null}
      </section>

      <section className="mt-10 border-t border-border pt-8">
        <h2 className="mb-6 text-sm font-semibold text-text">Match with this job</h2>
        <AnalysisPanel applicationId={application.id} initial={application.analysis} />
      </section>
    </main>
  );
}
