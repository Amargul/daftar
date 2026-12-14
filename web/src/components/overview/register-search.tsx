'use client';
// The search field. The search lives in the URL (?q=) so the server filters the list
// and a search can be shared or refreshed. Typing waits a moment before it changes the URL.
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { inputClasses } from '@/components/ui/field';
import { registerHref, type View } from '@/lib/overview';

/** The keyboard hint focuses this field on "/". */
export const SEARCH_FIELD_ID = 'register-search';
const PAUSE_MS = 250;

export function RegisterSearch({ view, defaultValue }: { view: View; defaultValue: string }) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);
  // The query the URL already holds, so mounting or a tab change does not trigger a navigation.
  const applied = useRef(defaultValue);

  useEffect(() => {
    // The URL changed from elsewhere (for example "Clear search"): show that value.
    if (defaultValue !== applied.current) {
      applied.current = defaultValue;
      setValue(defaultValue);
    }
  }, [defaultValue]);

  useEffect(() => {
    if (value.trim() === applied.current.trim()) return;
    const timer = setTimeout(() => {
      applied.current = value;
      router.replace(registerHref(view, value), { scroll: false });
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [value, view, router]);

  // Enter does nothing extra: the search already runs as you type.
  function onSubmit(event: FormEvent) {
    event.preventDefault();
  }

  return (
    <form role="search" onSubmit={onSubmit} className="w-full md:w-72">
      <label htmlFor={SEARCH_FIELD_ID} className="sr-only">
        Search company or role
      </label>
      <input
        id={SEARCH_FIELD_ID}
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search company or role"
        autoComplete="off"
        className={inputClasses}
      />
    </form>
  );
}
