'use client';
// Two keys for the whole overview: "/" moves to search, "N" opens the add drawer.
// They are ignored while someone types in a field, so a typed N or / stays a letter.
import { useEffect, type ReactNode } from 'react';
import { SEARCH_FIELD_ID } from './register-search';

/** The drawer listens for this event (application-form-drawer.tsx). */
export const ADD_APPLICATION_EVENT = 'daftar:add-application';

const TYPING_TAGS = ['INPUT', 'TEXTAREA', 'SELECT'];

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || TYPING_TAGS.includes(target.tagName);
}

export function KeyboardHint() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // Shortcuts combined with Ctrl, Cmd or Alt belong to the browser.
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTyping(event.target)) return;

      if (event.key === '/') {
        event.preventDefault();
        document.getElementById(SEARCH_FIELD_ID)?.focus();
      } else if (event.key.toLowerCase() === 'n') {
        window.dispatchEvent(new Event(ADD_APPLICATION_EVENT));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <p className="mt-5 text-[14px] text-muted">
      Press <Key>/</Key> to search, <Key>N</Key> to add.
    </p>
  );
}

function Key({ children }: { children: ReactNode }) {
  return <kbd className="mx-0.5 border border-rule-strong px-1.5 py-0.5 font-sans text-[13px] text-ink">{children}</kbd>;
}
