'use client';
// A right-side drawer for the add and edit forms (see DESIGN.md, "DRAWER").
// It is a modal dialog: focus moves in when it opens, stays inside while open,
// and goes back to the button that opened it when it closes.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { X } from '@phosphor-icons/react';
import { buttonClasses } from './button';

// Same as --duration-drawer in globals.css. The panel stays mounted this long so it can slide out.
const EXIT_MS = 180;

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
    const timer = window.setTimeout(() => setMounted(false), EXIT_MS);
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

  return (
    <>
      {/* The scrim is a click target only. Keyboard users close with Escape or the close button. */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-scrim transition-opacity duration-150 ease-out ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`fixed inset-y-0 right-0 z-50 flex w-screen flex-col rounded-l-surface border-l border-border bg-surface shadow-float outline-none transition-transform duration-[180ms] ease-out md:w-[440px] ${
          visible ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-5">
          <h2 id={titleId} className="text-xl leading-[1.3] font-semibold tracking-[-0.01em] text-text">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className={buttonClasses('ghost', 'w-8 px-0')}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </>
  );
}
