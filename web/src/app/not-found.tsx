// The 404 page for any address the app does not have.
import type { Metadata } from 'next';
import { NotFoundView } from '@/components/not-found-view';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <NotFoundView
      title="This page is not in the register."
      body="The address may be mistyped, or the page has moved."
    />
  );
}
