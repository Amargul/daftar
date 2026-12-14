// Interview prep for one application. The headline names the next interview; the left column holds
// the likely questions, the skills to brush up on and your stories; the right column holds the
// interview dates, the questions to ask them and the checklist.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, unstable_rethrow } from 'next/navigation';
import { Checklist } from '@/components/interview/checklist';
import { AskThem, BrushUp } from '@/components/interview/prep-lists';
import { QuestionsSection } from '@/components/interview/questions-section';
import { RoundsEditor } from '@/components/interview/rounds-editor';
import { Stories } from '@/components/interview/stories';
import { SiteHeader } from '@/components/site-header';
import { buttonClasses } from '@/components/ui/button';
import { api, ApiError } from '@/lib/api';
import { INTERVIEW_KIND_NAMES, interviewPhrase, nextRound } from '@/lib/interview';
import { isApplicationId, type Application } from '@/lib/types';

type RouteParams = { params: Promise<{ id: string }> };

const pageClasses = 'mx-auto w-full max-w-300 px-5 md:px-8';
const linkClasses = 'text-anchor underline decoration-rule-strong underline-offset-4 hover:decoration-anchor';

export async function generateMetadata({ params }: RouteParams): Promise<Metadata> {
  const { id } = await params;
  if (!isApplicationId(id)) return { title: 'Interview prep' };
  try {
    const application = await api.get(id);
    return { title: `Interview prep, ${application.company}` };
  } catch {
    return { title: 'Interview prep' };
  }
}

function BackLink({ id }: { id: string }) {
  return (
    <Link href={`/applications/${id}`} className={`inline-flex min-h-11 items-center text-[15px] font-medium ${linkClasses}`}>
      Back to the application
    </Link>
  );
}

export default async function InterviewPrepPage({ params }: RouteParams) {
  const { id } = await params;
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
          <BackLink id={id} />
        </SiteHeader>
        <main className={`${pageClasses} py-16`}>
          <div className="max-w-[52ch] border-t border-rule-strong pt-6">
            <h1 className="font-serif text-[40px] leading-tight font-medium">Interview prep did not load.</h1>
            <p className="mt-3 text-[15px] text-muted">The API did not answer. Check that it is running, then try again.</p>
            <Link href={`/applications/${id}/interview`} className={`${buttonClasses('outline')} mt-6`}>
              Try again
            </Link>
          </div>
        </main>
      </>
    );
  }

  const now = new Date();
  const next = nextRound(application, now);
  const headline = next
    ? `${INTERVIEW_KIND_NAMES[next.kind]} ${interviewPhrase(next.scheduledAt, now)}.`
    : `Prepare for ${application.company}.`;
  // The headline names the company only when there is no interview yet, so the line under it does not repeat it.
  const context = [
    next ? `${application.company}, ${application.role}.` : `${application.role}.`,
    next?.withWhom ? `With ${next.withWhom}.` : null,
    next ? null : 'No interview date yet.',
  ]
    .filter(Boolean)
    .join(' ');
  const defaultKind = next?.kind ?? application.interviewPrep?.kind ?? 'technical';

  return (
    <>
      <SiteHeader>
        <BackLink id={application.id} />
      </SiteHeader>

      <main className={`${pageClasses} pt-6 pb-20`}>
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[14px] text-muted">
          <Link href="/" className={linkClasses}>
            Applications
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/applications/${application.id}`} className={`min-w-0 truncate ${linkClasses}`}>
            {application.company}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="shrink-0">
            Interview prep
          </span>
        </nav>

        <div className="mt-8 border-b border-rule-strong pb-10">
          <h1 className="max-w-[18ch] font-serif text-[40px] leading-[1.04] font-normal tracking-[-0.02em] text-balance break-words md:text-[72px]">
            {headline}
          </h1>
          <p className="mt-4 max-w-[60ch] text-[17px] leading-relaxed text-pretty text-muted">{context}</p>
        </div>

        <div className="mt-12 grid gap-16 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
          <div className="flex min-w-0 flex-col gap-16">
            <QuestionsSection applicationId={application.id} prep={application.interviewPrep} defaultKind={defaultKind} />
            <BrushUp applicationId={application.id} prep={application.interviewPrep} hasMatchCheck={Boolean(application.analysis)} />
            <Stories />
          </div>

          <aside aria-label="Interview dates and checklist" className="flex min-w-0 flex-col gap-12">
            <RoundsEditor applicationId={application.id} rounds={application.interviews ?? []} now={now.toISOString()} />
            <AskThem prep={application.interviewPrep} />
            <Checklist applicationId={application.id} done={application.prepChecklist ?? []} />
          </aside>
        </div>
      </main>

      <footer className={`${pageClasses} pb-16`}>
        <p className="border-t border-rule-strong pt-5 text-[14px] text-muted">
          Interview dates, questions and ticks save to this application. Your stories stay on this computer.
        </p>
      </footer>
    </>
  );
}
