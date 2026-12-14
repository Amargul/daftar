// Talks to the Daftar API. Used on the server only (Server Components and
// Server Actions), so the browser never calls the API directly and API_URL stays private.
import { unstable_rethrow } from 'next/navigation';
import type {
  Analysis,
  Application,
  ApplicationInput,
  ApplicationList,
  ChecklistKey,
  DraftRequest,
  EmailDraft,
  EmailKind,
  InterviewKind,
  JobImport,
  InterviewPrep,
  InterviewRound,
  PracticeFeedback,
  Status,
} from './types';
import { isApplicationId } from './types';

const API_URL = (process.env.API_URL ?? 'http://127.0.0.1:3000').replace(/\/+$/, '');

/** An error from the API, with its HTTP status and a message that is safe to show. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      cache: 'no-store', // always fresh data, never a cached copy
      headers: { 'content-type': 'application/json', ...init.headers },
    });
  } catch (error) {
    // Next cancels fetches when it stops a prerender early: that is not a dead API, so hand it back to Next.
    unstable_rethrow(error);
    // The address goes to the server log only. The visitor gets a plain message without it.
    console.error(`Could not reach the API at ${API_URL}${path}`, error);
    throw new ApiError(503, "The API did not answer. Check that it is running, then try again.");
  }

  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, messageFrom(body, response.status));
  return body as T;
}

// The API answers errors as { message: string | string[] }.
function messageFrom(body: unknown, status: number): string {
  const message = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.join('. ');
  if (typeof message === 'string' && message) return message;
  return `The request failed (HTTP ${status}).`;
}

function idPath(id: string): string {
  if (!isApplicationId(id)) throw new ApiError(404, 'Application not found');
  return `/applications/${id}`;
}

export const api = {
  list(params: { status?: Status; limit?: number; cursor?: string } = {}) {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.limit) query.set('limit', String(params.limit));
    if (params.cursor) query.set('cursor', params.cursor);
    const suffix = query.size ? `?${query}` : '';
    return request<ApplicationList>(`/applications${suffix}`);
  },
  /** Every application, newest first: follows nextCursor page by page (100 per page, at most 10 pages). */
  async listAll(): Promise<Application[]> {
    const all: Application[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 10; page++) {
      const { items, nextCursor } = await api.list({ limit: 100, cursor });
      all.push(...items);
      if (!nextCursor) break;
      cursor = nextCursor;
    }
    return all;
  },
  get: (id: string) => request<Application>(idPath(id)),
  create: (input: ApplicationInput) =>
    request<Application>('/applications', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, changes: Partial<ApplicationInput>) =>
    request<Application>(idPath(id), { method: 'PATCH', body: JSON.stringify(changes) }),
  remove: (id: string) => request<void>(idPath(id), { method: 'DELETE' }),
  analyze: (id: string, input: { jobDescription: string; skills: string[] }) =>
    request<Analysis>(`${idPath(id)}/analysis`, { method: 'POST', body: JSON.stringify(input) }),
  /** Sets the interview rounds and/or the ticked checklist items (null clears). */
  updateInterviewData: (id: string, data: { interviews?: InterviewRound[] | null; prepChecklist?: ChecklistKey[] | null }) =>
    request<Application>(idPath(id), { method: 'PATCH', body: JSON.stringify(data) }),
  prepareInterview: (id: string, input: { kind?: InterviewKind }) =>
    request<InterviewPrep>(`${idPath(id)}/interview-prep`, { method: 'POST', body: JSON.stringify(input) }),
  /** Reads a job post from a link or pasted text, to fill the add form. Stores nothing. */
  importJob: (input: { url: string } | { text: string }) =>
    request<JobImport>('/job-imports', { method: 'POST', body: JSON.stringify(input) }),
  practiceInterview: (id: string, input: { question: string; answer: string }) =>
    request<PracticeFeedback>(`${idPath(id)}/interview-practice`, { method: 'POST', body: JSON.stringify(input) }),
  draftEmail: (id: string, input: DraftRequest) =>
    request<EmailDraft>(`${idPath(id)}/email-drafts`, { method: 'POST', body: JSON.stringify(input) }),
  /** "I sent it": logs the email and sets (a date), clears (null) or keeps (undefined) the next follow-up. */
  recordContact: (id: string, input: { kind: EmailKind; sentAt: string; followUpAt?: string | null }) =>
    request<Application>(`${idPath(id)}/contacts`, { method: 'POST', body: JSON.stringify(input) }),
};
