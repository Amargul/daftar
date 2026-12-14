// The "not found" screen, shared by unknown addresses and missing applications.
// One emerald block under the header: the gold numeral (the page's single gold moment, set like the
// match score) on the left, and the sentence with the way back on the right. Phones stack the two.
// A Server Component with a plain link, because Next sends the root not-found file with every route.
import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { buttonClasses } from '@/components/ui/button';

export function NotFoundView({ title, body }: { title: string; body: string }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="on-anchor mt-10 bg-anchor text-on-anchor md:mt-14">
        {/* The block fills the rest of the screen (header 72px plus the gap above), so the page ends in emerald. */}
        <div className="mx-auto grid min-h-[calc(100dvh-112px)] w-full max-w-300 content-center gap-10 px-5 py-14 md:min-h-[calc(100dvh-128px)] md:px-8 lg:grid-cols-12 lg:items-end lg:gap-x-12 lg:py-20">
          <p
            aria-hidden="true"
            className="tnum animate-[row-in_320ms_var(--ease-out)_both] font-serif text-[144px] leading-[0.78] font-medium tracking-[-0.04em] text-accent sm:text-[200px] lg:col-span-6 lg:text-[232px] xl:text-[280px]"
          >
            404
          </p>
          <div className="max-w-[46ch] animate-[row-in_320ms_var(--ease-out)_80ms_both] lg:col-span-6 lg:pb-3">
            <h1 className="font-serif text-[36px] leading-[1.1] font-normal tracking-[-0.01em] text-balance sm:text-[44px] lg:text-[52px]">
              {title}
            </h1>
            <p className="mt-4 text-[17px] leading-relaxed text-pretty text-on-anchor-muted">{body}</p>
            <Link href="/" className={`${buttonClasses('inverse')} mt-8`}>
              Back to applications
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
