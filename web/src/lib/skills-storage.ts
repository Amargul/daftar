// The skills box remembers the last list on this computer, so it is not typed again for each post.
// Read with useSyncExternalStore: the server and the first browser render both see "no saved list".
export const SKILLS_KEY = 'jobtracker.skills';

export function readSkills(): string | null {
  return window.localStorage.getItem(SKILLS_KEY);
}

export function rememberSkills(text: string): void {
  try {
    window.localStorage.setItem(SKILLS_KEY, text);
  } catch {
    // Private browsing can refuse storage. The check still runs; only the memory is lost.
  }
}

/** Another tab changed the saved list. Same-tab saves do not fire this event, which is fine: the box already shows them. */
export function subscribeSkills(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}
