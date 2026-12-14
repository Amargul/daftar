import { SiteHeader } from '@/components/site-header';

// Shown while one application loads. The shapes match the detail page, so nothing jumps when it arrives.
const bar = 'bg-tint';

export default function Loading() {
  return (
    <>
      <SiteHeader />
      <main aria-busy="true" aria-label="Loading application" className="mx-auto w-full max-w-300 px-5 pt-6 pb-20 md:px-8">
        <div className={`h-4 w-44 ${bar}`} />
        <div className="mt-8 flex flex-col gap-4 border-b border-rule-strong pb-10">
          <div className={`h-14 w-3/4 max-w-xl md:h-24 ${bar}`} />
          <div className={`h-5 w-56 ${bar}`} />
        </div>
        <div className="mt-10 flex flex-col gap-4">
          <div className={`h-5 w-20 ${bar}`} />
          <div className="grid grid-cols-2 border-t border-l border-rule-control sm:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 border-r border-b border-rule-control" />
            ))}
          </div>
        </div>
        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
          <div className="h-96 bg-anchor opacity-90" />
          <div className="flex flex-col gap-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-3 border-t border-rule pt-4">
                <div className={`h-4 w-24 ${bar}`} />
                <div className={`h-4 w-40 ${bar}`} />
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
