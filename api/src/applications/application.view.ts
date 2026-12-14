import type { ApplicationRow } from './application.schema.js';

/** What the API sends back: `id` instead of MongoDB's `_id`. Shared by every feature that returns an application. */
export type ApplicationView = Omit<ApplicationRow, '_id'> & { id: string };

export function toView({ _id, ...rest }: ApplicationRow): ApplicationView {
  return { id: _id.toString(), ...rest };
}
