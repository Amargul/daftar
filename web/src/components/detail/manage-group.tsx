// Deleting sits apart from the stage and check actions, at the foot of the side column.
// Editing lives once, in the title block, so the page never offers the same action twice.
import type { Application } from '@/lib/types';
import { DeleteControl } from './delete-control';

export function ManageGroup({ application }: { application: Application }) {
  return (
    <section aria-label="Delete this application" className="border-t border-rule pt-6">
      <DeleteControl id={application.id} company={application.company} />
    </section>
  );
}
