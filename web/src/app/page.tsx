// The overview: the question for today, the chase band, the stage bar and the register.
// A Server Component. Only the search field, the keys and the drawer run in the browser.
import type { Metadata } from 'next';
import Link from 'next/link';
import { ApplicationFormDrawer } from '@/components/applications/application-form-drawer';
import { ChaseToday } from '@/components/overview/chase-today';
import { EmptyOverview } from '@/components/overview/empty-overview';
import { KeyboardHint } from '@/components/overview/keyboard-hint';
import { LoadFailed } from '@/components/overview/load-failed';
import { QuestionHeadline } from '@/components/overview/question-headline';
import { RegisterList } from '@/components/overview/register-list';
import { RegisterSearch } from '@/components/overview/register-search';
import { StageBar } from '@/components/overview/stage-bar';
import { ViewTabs } from '@/components/overview/view-tabs';
import { SiteHeader } from '@/components/site-header';
import { buttonClasses } from '@/components/ui/button';
import { api, ApiError } from '@/lib/api';
import { chaseSummary, inView, matchesSearch, parseView, registerHref, stageCounts, todayLabel, viewCounts } from '@/lib/overview';
import type { Application } from '@/lib/types';

// The root layout's title template does not apply to its own page, so the full title is written here.
export const metadata: Metadata = { title: 'Applications | Daftar' };

const container = 'mx-auto w-full max-w-300 px-5 md:px-8';
const MAX_QUERY_LENGTH = 100;

/** The first value of a query parameter (Next gives an array when a parameter repeats). */
function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

export default async function OverviewPage({ searchParams }: PageProps<'/'>) {
  const params = await searchParams;
  const view = parseView(firstParam(params.view));
  const query = firstParam(params.q).trim().slice(0, MAX_QUERY_LENGTH);
  const now = new Date();

  let all: Application[];
  try {
    all = await api.listAll();
  } catch (error) {
    // Only API errors get the message here. Anything else goes to error.tsx.
    if (!(error instanceof ApiError)) throw error;
    return (
      <>
        <OverviewHeader now={now} addButton={false} />
        <main id="main" className={`${container} pt-16 pb-24`}>
          <LoadFailed message={error.message}>
            <Link href={registerHref(view, query)} className={buttonClasses('outline')}>
              Try again
            </Link>
          </LoadFailed>
        </main>
      </>
    );
  }

  if (all.length === 0) {
    return (
      <>
        <OverviewHeader now={now} addButton={false} />
        <main id="main" className={`${container} py-16 md:py-24`}>
          <EmptyOverview />
        </main>
      </>
    );
  }

  const { headline, context, chase, coming } = chaseSummary(all, now);
  const rows = all.filter((application) => inView(application, view) && matchesSearch(application, query));
  const emptyText = query
    ? 'No applications match that search.'
    : view === 'closed'
      ? 'Nothing closed yet.'
      : 'Nothing active right now.';

  return (
    <>
      <OverviewHeader now={now} addButton />
      <main id="main">
        <div className={`${container} pt-12 md:pt-16`}>
          <QuestionHeadline headline={headline} context={context} />
        </div>

        <ChaseToday chase={chase} coming={coming} />

        <div className={`${container} pt-12`}>
          <section aria-label="Applications by stage">
            <StageBar counts={stageCounts(all)} />
          </section>

          <section aria-labelledby="register-heading" className="mt-16">
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <h2 id="register-heading" className="font-serif text-[40px] leading-tight text-ink">
                All applications
              </h2>
              <RegisterSearch view={view} defaultValue={query} />
            </div>

            <div className="mt-6">
              <ViewTabs view={view} counts={viewCounts(all)} query={query} />
            </div>

            {rows.length > 0 ? (
              <RegisterList applications={rows} now={now} />
            ) : (
              <div className="mt-10 flex flex-col items-start gap-3 text-[15px] text-muted">
                <p>{emptyText}</p>
                {query ? (
                  <Link href={registerHref(view)} className={buttonClasses('text')}>
                    Clear search
                  </Link>
                ) : null}
              </div>
            )}

            <KeyboardHint />
          </section>
        </div>
      </main>

      <footer className={`${container} mt-16 pb-16`}>
        <div className="flex flex-col gap-2 border-t border-rule-strong pt-5 text-[14px] text-muted md:flex-row md:justify-between">
          <p>Changes save as you make them.</p>
          <p>Match scores are checked on demand against your skills.</p>
        </div>
      </footer>
    </>
  );
}

/** The top bar. The add button shows only when the list loaded: a failed load must not offer a form that may fail too. */
function OverviewHeader({ now, addButton }: { now: Date; addButton: boolean }) {
  return (
    <SiteHeader>
      {/* Phones drop the date: the logo and the add button need the width. */}
      <time dateTime={now.toISOString().slice(0, 10)} className="hidden text-[14px] text-muted tnum sm:block">
        {todayLabel(now)}
      </time>
      {addButton ? <ApplicationFormDrawer mode="create" /> : null}
    </SiteHeader>
  );
}
