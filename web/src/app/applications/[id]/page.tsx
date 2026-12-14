import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, unstable_rethrow } from 'next/navigation';
import { ApplicationFormDrawer } from '@/components/applications/application-form-drawer';
import { EmailDrawer } from '@/components/email/email-drawer';
import { Facts } from '@/components/detail/facts';
import { ManageGroup } from '@/components/detail/manage-group';
import { MatchSection } from '@/components/detail/match-section';
import { NextBlock } from '@/components/detail/next-block';
import { StageControl } from '@/components/detail/stage-control';
import { SiteHeader } from '@/components/site-header';
import { buttonClasses } from '@/components/ui/button';
import { api, ApiError } from '@/lib/api';
import { isFollowUpDue, suggestEmail } from '@/lib/email';
import { followUpStatus, formatDate } from '@/lib/format';
import { isOpen } from '@/lib/pipeline';
import { isApplicationId, type Application } from '@/lib/types';

type RouteParams = { params: Promise<{ id: string }> };

const pageClasses = 'mx-auto w-full max-w-300 px-5 md:px-8';

export async function generateMetadata({ params }: RouteParams): Promise<Metadata> {
  const { id } = await params;
  if (!isApplicationId(id)) return { title: 'Application' };
  try {
    const application = await api.get(id);
    return { title: `${application.company}, ${application.role}` };
  } catch {
    return { title: 'Application' };
  }
}

function AllApplicationsLink() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center text-[15px] font-medium text-anchor underline decoration-rule-strong underline-offset-4 hover:decoration-anchor"
    >
      All applications
    </Link>
  );
}

export default async function ApplicationPage({ params }: RouteParams) {
  const { id } = await params;
  // A bad id never reaches the API: it is not a valid Mongo id, so it cannot exist.
  if (!isApplicationId(id)) notFound();

  let application: Application;
  try {
    application = await api.get(id);
  } catch (error) {
    unstable_rethrow(error); // Next's own signals (a cancelled prerender) are not a failed load
    if (error instanceof ApiError && error.status === 404) notFound();
    return (
      <>
        <SiteHeader>
          <AllApplicationsLink />
        </SiteHeader>
        <main className={`${pageClasses} py-16`}>
          <div className="max-w-[52ch] border-t border-rule-strong pt-6">
            <h1 className="font-serif text-[40px] leading-tight font-medium">This application did not load.</h1>
            <p className="mt-3 text-[15px] text-muted">The API did not answer. Check that it is running, then try again.</p>
            <Link href={`/applications/${id}`} className={`${buttonClasses('outline')} mt-6`}>
              Try again
            </Link>
          </div>
        </main>
      </>
    );
  }

  const now = new Date();
  const followUp =
    application.followUpAt && isOpen(application.status) ? followUpStatus(application.followUpAt, now) : null;
  // The gold action is the next best step for this application: the follow-up when it is due,
  // otherwise interview prep while interviewing, otherwise the match check when there is none yet.
  // At most one gold button.
  const followUpDue = isFollowUpDue(application, now);
  const interviewing = application.status === 'interviewing';
  const matchCheckFirst = !application.analysis;
  // On phones a single long word ("SmartRecruiters") is wider than the screen at 52px, so long words get a
  // smaller phone size instead of breaking in the middle. Desktop sizes are wide enough either way.
  const longestWord = Math.max(...application.company.split(/\s+/).map((word) => word.length));
  const nameSize = longestWord > 11 ? 'text-[38px]' : 'text-[52px]';
  const subtitle = [
    application.location ? `${application.location}.` : null,
    application.appliedAt ? `Applied ${formatDate(application.appliedAt)}.` : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <SiteHeader>
        <AllApplicationsLink />
      </SiteHeader>

      <main className={`${pageClasses} pt-6 pb-20`}>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px] text-muted">
          <Link href="/" className="text-anchor underline decoration-rule-strong underline-offset-4 hover:decoration-anchor">
            Applications
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="min-w-0 truncate">
            {application.company}
          </span>
        </nav>

        <div className="mt-8 flex flex-col gap-8 border-b border-rule-strong pb-10 md:flex-row md:flex-wrap md:items-end md:justify-between">
          <div className="min-w-0">
            <h1 className={`font-serif ${nameSize} leading-[0.98] font-normal tracking-[-0.02em] text-balance break-words md:text-[96px]`}>
              {application.company}
            </h1>
            <p className="mt-4 font-serif text-[22px] leading-snug">{application.role}</p>
            {subtitle ? <p className="mt-2 text-[15px] text-muted">{subtitle}</p> : null}
          </div>
          {/* Beside the name when both fit on one line, otherwise on their own line under it (the row wraps). */}
          <div className="flex flex-wrap gap-3">
            <ApplicationFormDrawer mode="edit" application={application} />
            <EmailDrawer application={application} suggested={suggestEmail(application, now)} primary={followUpDue} />
            {interviewing ? (
              <Link href={`/applications/${application.id}/interview`} className={buttonClasses(followUpDue ? 'outline' : 'gold')}>
                Prepare for the interview
              </Link>
            ) : null}
            {matchCheckFirst ? (
              <Link href="#run-check" className={buttonClasses(followUpDue || interviewing ? 'outline' : 'gold')}>
                Run match check
              </Link>
            ) : null}
          </div>
        </div>

        <section aria-labelledby="stage-title" className="mt-10">
          <h2 id="stage-title" className="font-serif text-[28px] font-medium">
            Stage
          </h2>
          <div className="mt-5">
            <StageControl id={application.id} status={application.status} appliedAt={application.appliedAt} />
          </div>
        </section>

        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-16">
          <div className="min-w-0">
            <MatchSection applicationId={application.id} initial={application.analysis} jobDescription={application.jobDescription} />
          </div>

          <aside aria-label="Facts and actions" className="flex min-w-0 flex-col gap-12">
            <Facts application={application} followUp={followUp} now={now} />
            <NextBlock application={application} followUp={followUp} />
            <ManageGroup application={application} />
          </aside>
        </div>
      </main>

      <footer className={`${pageClasses} pb-16`}>
        <p className="border-t border-rule-strong pt-5 text-[14px] text-muted">Changes save as you make them.</p>
      </footer>
    </>
  );
}
