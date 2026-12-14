// Shown when an application id is not valid or no longer exists (for example, after a delete).
import { NotFoundView } from '@/components/not-found-view';

export default function ApplicationNotFound() {
  return (
    <NotFoundView
      title="This application is not in the register."
      body="It may have been deleted, or the link is not quite right."
    />
  );
}
