// The Daftar logo: "Ledger D". The upright of the D is a ledger binding with two ring holes
// punched through it, and the letter sits on a gold entry line (the one accent).
// Built on a 256-unit grid; the viewBox is cropped to the drawing so it lines up with the wordmark.
// Source and the other concepts: design-directions/round-2/logo-daftar.
import Link from 'next/link';

export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="40 30 176 196" aria-hidden className={className}>
      <path
        fill="var(--anchor)"
        fillRule="evenodd"
        d="M48 38H128A80 80 0 0 1 128 198H48Z M80 70H128A48 48 0 0 1 128 166H80Z M56 86A8 8 0 1 0 72 86A8 8 0 1 0 56 86Z M56 150A8 8 0 1 0 72 150A8 8 0 1 0 56 150Z"
      />
      <rect x="48" y="210" width="160" height="8" fill="var(--accent)" />
    </svg>
  );
}

/** The logo with the wordmark, linking home. */
export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="Daftar, all applications">
      <LogoMark className="h-8 w-auto shrink-0" />
      <span className="font-serif text-[24px] leading-none font-semibold tracking-[-0.015em] text-ink">Daftar</span>
    </Link>
  );
}
