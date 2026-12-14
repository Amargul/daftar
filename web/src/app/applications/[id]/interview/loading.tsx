import { SiteHeader } from '@/components/site-header';

// Shown while the prep page loads. The shapes match the page, so nothing jumps when it arrives.
const bar = 'bg-tint';

export default function Loading() {
  return (
    <>
      <SiteHeader />
      <main aria-busy="true" aria-label="Loading interview prep" className="mx-auto w-full max-w-300 px-5 pt-6 pb-20 md:px-8">
        <div className={`h-4 w-56 ${bar}`} />
        <div className="mt-8 flex flex-col gap-4 border-b border-rule-strong pb-10">
          <div className={`h-12 w-3/4 max-w-2xl md:h-20 ${bar}`} />
          <div className={`h-5 w-72 ${bar}`} />
        </div>
        <div className="mt-12 grid gap-16 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
          <div className="flex flex-col">
            <div className={`h-8 w-52 ${bar}`} />
            <div className="mt-6 border-t border-rule-strong">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex flex-col gap-3 border-b border-rule py-5">
                  <div className={`h-3 w-20 ${bar}`} />
                  <div className={`h-5 w-full max-w-xl ${bar}`} />
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <div className={`h-6 w-40 ${bar}`} />
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-3 border-t border-rule pt-4">
                <div className={`h-4 w-32 ${bar}`} />
                <div className={`h-4 w-44 ${bar}`} />
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
