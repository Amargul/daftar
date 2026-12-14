import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button';

export default function ApplicationNotFound() {
  return (
    <main className="mx-auto w-full max-w-[var(--container-max)] px-6 py-12 max-md:px-4">
      <h1 className="text-[22px] leading-[1.3] font-semibold tracking-[-0.01em] text-text">
        Application not found
      </h1>
      <p className="mt-2 text-sm text-text-muted">It may have been deleted, or the link is wrong.</p>
      <Link href="/" className={`${buttonClasses('secondary')} mt-6`}>
        Back to applications
      </Link>
    </main>
  );
}
