// Your interview stories stay in this browser only: they are personal and are reused for every interview.
// Read with useSyncExternalStore: the server and the first browser render both see "no stories".
export type Story = { title: string; situation: string; task: string; action: string; result: string };

const STORIES_KEY = 'daftar.stories';
export const STORY_SLOTS = 3;
export const EMPTY_STORY: Story = { title: '', situation: '', task: '', action: '', result: '' };

export function readStories(): string | null {
  return window.localStorage.getItem(STORIES_KEY);
}

/** The saved stories, always STORY_SLOTS long. */
export function parseStories(raw: string | null): Story[] {
  let list: Story[] = [];
  try {
    const value: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(value)) list = value.map((s) => ({ ...EMPTY_STORY, ...(s as Partial<Story>) }));
  } catch {
    list = [];
  }
  return Array.from({ length: STORY_SLOTS }, (_, i) => list[i] ?? { ...EMPTY_STORY });
}

export function rememberStories(stories: Story[]): void {
  try {
    window.localStorage.setItem(STORIES_KEY, JSON.stringify(stories));
  } catch {
    // Private browsing can refuse storage. Nothing else breaks.
  }
}

/** Another tab changed the stories. */
export function subscribeStories(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}
