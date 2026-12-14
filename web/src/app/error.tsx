'use client';
// Shown when something unexpected breaks while the overview renders. API failures have their own state in page.tsx.
import { Button } from '@/components/ui/button';
import { LoadFailed } from '@/components/overview/load-failed';

export default function Error({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="mx-auto w-full max-w-300 px-5 pt-16 pb-24 md:px-8">
      <LoadFailed message="Something unexpected went wrong. Your applications are safe.">
        <Button variant="outline" onClick={reset}>
          Try again
        </Button>
      </LoadFailed>
    </main>
  );
}
