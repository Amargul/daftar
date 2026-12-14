'use client';
// The add and edit panel. On desktop it is a 480px panel from the right; below 768px it is a
// bottom sheet. It is a modal dialog: focus moves in when it opens, stays inside while open,
// and goes back to the button that opened it when it closes.
// It renders into <body> through a portal: a parent with a transform or backdrop-filter
// would otherwise trap the fixed-position panel inside itself.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { buttonClasses } from './button';

// Opening takes 320ms and closing 240ms (the classes below match). The panel stays mounted
// for the exit, so it can slide out before it is removed.
const CLOSE_MS = 240;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Drawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  // The effects below read the latest onClose through this ref. That way an inline
  // arrow function from the parent does not restart them on every render.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  // mounted: the panel is in the DOM (it stays a little after closing, for the exit animation).
  // entered: the panel has been painted once in its start position, so the transition can run.
  const [mounted, setMounted] = useState(open);
  const [entered, setEntered] = useState(false);
  if (open && !mounted) setMounted(true); // adjusting state while rendering, the React-approved way
  const visible = open && entered;

  // Slide in on the next frame, so the off-screen start position is painted first.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => {
      cancelAnimationFrame(frame);
      setEntered(false);
    };
  }, [open]);

  // Unmount only after the exit animation has had time to finish.
  useEffect(() => {
    if (open) return;
    const timer = window.setTimeout(() => setMounted(false), CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  // While open: lock the page scroll, close on Escape, keep Tab inside the dialog,
  // and give focus back to the element that was focused before opening.
  useEffect(() => {
    if (!open) return;
    const returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      // Wrap around at the edges, so Tab never walks back into the page behind the scrim.
      if (event.shiftKey && (active === first || active === panelRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      returnTo?.focus();
    };
  }, [open]);

  // Once the panel is in the DOM, move focus to the first field (or the panel itself).
  useEffect(() => {
    if (!open || !mounted) return;
    const panel = panelRef.current;
    if (!panel) return;
    const target =
      panel.querySelector<HTMLElement>('[data-autofocus]') ??
      panel.querySelector<HTMLElement>('input, select, textarea') ??
      panel;
    target.focus();
  }, [open, mounted]);

  if (!mounted) return null;

  // Tailwind only sees literal class names, so the two durations are written out in full below.
  return createPortal(
    <>
      {/* The scrim is a click target only. Keyboard users close with Escape or the Close button. */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-scrim ease-drawer transition-opacity ${
          visible ? 'opacity-100 duration-[320ms]' : 'opacity-0 duration-[240ms]'
        }`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col bg-base outline-none ease-drawer transition-[translate,opacity] md:inset-x-auto md:inset-y-0 md:right-0 md:max-h-none md:w-[480px] md:border-l md:border-rule-strong ${
          visible
            ? 'translate-y-0 opacity-100 duration-[320ms] md:translate-x-0'
            : 'pointer-events-none translate-y-full opacity-0 duration-[240ms] md:translate-x-full md:translate-y-0'
        } motion-reduce:translate-none`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-rule px-6 pt-6 pb-5">
          <h2 id={titleId} className="font-serif text-[32px] leading-[1.1] font-normal tracking-[-0.02em] text-ink">
            {title}
          </h2>
          <button type="button" onClick={onClose} className={buttonClasses('text', 'md', 'shrink-0')}>
            Close
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </>,
    document.body,
  );
}
