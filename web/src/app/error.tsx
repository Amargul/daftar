'use client';
// Error boundary for the list page. Error boundaries must be Client Components.
// The error details are not shown here: they can contain server internals.
import { Button } from '@/components/ui/button';

export default function ApplicationsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 md:px-6">
      <header className="flex h-14 items-center border-b border-border">
        <h1 className="text-[22px] leading-[1.3] font-semibold tracking-[-0.01em] text-text">Applications</h1>
      </header>
      <div className="flex flex-col items-start gap-3 pt-12">
        <p role="alert" className="text-[13px] text-danger">
          Could not load applications. Try again.
        </p>
        <Button onClick={() => reset()}>Retry</Button>
      </div>
    </main>
  );
}
