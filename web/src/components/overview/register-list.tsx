// The register: groups in decision order, with a column heading row on wide screens.
// Each group opens with a strong rule and its label; rows inside a group are split by hairlines.
import { REGISTER_COLUMNS, RegisterRow } from '@/components/overview/register-row';
import { groupRegister } from '@/lib/overview';
import type { Application } from '@/lib/types';

export function RegisterList({ applications, now }: { applications: Application[]; now: Date }) {
  const groups = groupRegister(applications);
  // Entry order runs across the groups, so the stagger reads as one list.
  const position = new Map(groups.flatMap((group) => group.applications).map((a, i) => [a.id, i]));

  return (
    <div className="border-b border-rule-strong">
      <div
        className={`hidden border-b border-rule-strong px-3 pt-4 pb-2 text-[13px] text-muted lg:grid lg:gap-x-4 ${REGISTER_COLUMNS}`}
      >
        <span>Company and role</span>
        <span>Stage</span>
        <span>Location</span>
        <span>Applied</span>
        <span>Follow-up</span>
        <span className="text-right">Match</span>
      </div>

      {groups.map((group) => (
        <section
          key={group.key}
          aria-labelledby={`group-${group.key}`}
          className="mt-8 border-t border-rule-strong first-of-type:mt-0 first-of-type:border-t-0"
        >
          <h3 id={`group-${group.key}`} className="pt-4 pb-1 text-[13px] font-semibold text-anchor lg:px-3">
            {group.label}
          </h3>
          <ul>
            {group.applications.map((application) => (
              <RegisterRow
                key={application.id}
                application={application}
                index={position.get(application.id) ?? 0}
                now={now}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
