import { Check, X } from '@phosphor-icons/react';
import type { RequiredSkill } from '@/lib/types';

/**
 * One skill in the result list. Matched or missing is said three ways (icon, word and
 * tag colour), so the meaning never depends on colour alone.
 */
export function SkillRow({ skill }: { skill: RequiredSkill }) {
  const matched = skill.matchedWith !== null;
  // Show "via" only when the user's own spelling differs from the skill name.
  const via =
    matched && skill.matchedWith !== null && skill.matchedWith.toLowerCase() !== skill.name.toLowerCase()
      ? skill.matchedWith
      : null;

  return (
    <li className="flex h-8 items-center gap-2 border-b border-border text-sm">
      {matched ? (
        <Check size={16} aria-hidden className="shrink-0 text-status-offer-fg" />
      ) : (
        <X size={16} aria-hidden className="shrink-0 text-danger" />
      )}
      <span className="min-w-0 truncate text-text">{skill.name}</span>
      {via ? <span className="min-w-0 truncate text-xs text-text-muted">via {via}</span> : null}
      <span
        className={`ml-auto inline-flex h-5 shrink-0 items-center rounded-badge px-2 text-xs font-medium ${
          matched
            ? 'bg-status-offer-bg text-status-offer-fg'
            : 'bg-status-rejected-bg text-status-rejected-fg'
        }`}
      >
        {matched ? 'Matched' : 'Missing'}
      </span>
    </li>
  );
}
