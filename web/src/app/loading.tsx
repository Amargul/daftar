// Shown while the overview loads. It has the same blocks as the real page, so nothing jumps when the data arrives.
const container = 'mx-auto w-full max-w-300 px-5 md:px-8';

export default function Loading() {
  return (
    <main id="main" aria-busy="true" aria-label="Loading applications" className="pb-16">
      <div className={`${container} flex min-h-[72px] items-center justify-between gap-5 border-b border-rule-strong`}>
        <div className="h-7 w-40 bg-tint" />
        <div className="h-11 w-36 bg-tint" />
      </div>

      <div className={`${container} pt-12 md:pt-16`}>
        <div className="h-12 w-[min(90%,640px)] bg-tint md:h-24" />
        <div className="mt-4 h-12 w-[min(60%,420px)] bg-tint md:h-24" />
        <div className="mt-6 h-5 w-72 max-w-full bg-tint" />
      </div>

      <div className="mt-12 bg-anchor py-12">
        <div className={`${container} grid gap-12 lg:grid-cols-12 lg:gap-x-12`}>
          <div className="lg:col-span-8">
            <div className="h-8 w-48 bg-on-anchor-rule" />
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="mt-6 h-24 border-t border-on-anchor-rule" />
            ))}
          </div>
          <div className="lg:col-span-4">
            <div className="h-6 w-32 bg-on-anchor-rule" />
            <div className="mt-6 h-40 border-t border-on-anchor-rule" />
          </div>
        </div>
      </div>

      <div className={`${container} pt-12`}>
        <div className="h-1.5 bg-tint" />
        <div className="mt-3 h-4 w-96 max-w-full bg-tint" />
        <div className="mt-16 h-10 w-64 bg-tint" />
        <div className="mt-6 h-11 w-64 max-w-full bg-tint" />
        <div className="mt-6">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex h-16 items-center border-b border-rule">
              <div className="h-5 w-56 max-w-[60%] bg-tint" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
