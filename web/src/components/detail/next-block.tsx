// The "Next" block: what the follow-up date means right now, and the form to change it.
import { formatDate, type FollowUpTone } from '@/lib/format';
import type { Application } from '@/lib/types';
import { FollowUpForm } from './follow-up-form';

type FollowUp = { label: string; tone: FollowUpTone } | null;

function sentence(application: Application, followUp: FollowUp): string {
  if (!application.followUpAt) return 'No follow-up date yet. Set one so the overview can warn you in time.';
  const date = formatDate(application.followUpAt);
  if (!followUp) return `This application is closed, so no follow-up is due. The date was ${date}.`;
  // A far-off date reads as its own date; the nearer ones read as "due tomorrow" or "5 days overdue".
  return followUp.tone === 'later' ? `Follow up on ${date}.` : `Follow up on ${date}, ${followUp.label.toLowerCase()}.`;
}

export function NextBlock({ application, followUp }: { application: Application; followUp: FollowUp }) {
  return (
    <section aria-labelledby="next-title">
      <h2 id="next-title" className="font-serif text-[22px] font-medium">
        Next
      </h2>
      <p className="mt-3 font-serif text-[18px] leading-relaxed">{sentence(application, followUp)}</p>
      <FollowUpForm id={application.id} followUpAt={application.followUpAt} />
    </section>
  );
}
