'use server';
// Server Actions: the forms call these, they run on the server and talk to the API.
// Anyone can call a Server Action, so every input is checked again here.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { parseSkills } from '@/lib/skills';
import {
  CHECKLIST_KEYS,
  EMAIL_KINDS,
  INTERVIEW_KINDS,
  isApplicationId,
  isStatus,
  type Analysis,
  type ApplicationInput,
  type EmailDraft,
  type ChecklistKey,
  type EmailKind,
  type InterviewKind,
  type InterviewPrep,
  type InterviewRound,
  type JobImport,
  type PracticeFeedback,
} from '@/lib/types';

export type FormState = { ok?: boolean; error?: string };
export type AnalyzeState = { error?: string; analysis?: Analysis };
export type DraftState = { error?: string; draft?: EmailDraft };
export type PrepState = { error?: string; prep?: InterviewPrep };
export type PracticeState = { error?: string; feedback?: PracticeFeedback; question?: string };

function field(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

// "example.com/job" becomes "https://example.com/job"; the API only accepts http(s) links.
function withProtocol(url: string): string {
  return url && !/^https?:\/\//i.test(url) ? `https://${url}` : url;
}

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}

function refresh(id?: string) {
  revalidatePath('/');
  if (id) revalidatePath(`/applications/${id}`);
}

/** Reads the add/edit form. `clear` decides what an empty optional field becomes. */
function readForm(form: FormData, clear: null | undefined): ApplicationInput {
  const optional = (name: string) => field(form, name) || clear;
  const status = field(form, 'status');
  const jobUrl = field(form, 'jobUrl');
  return {
    company: field(form, 'company'),
    role: field(form, 'role'),
    status: isStatus(status) ? status : undefined,
    jobUrl: jobUrl ? withProtocol(jobUrl) : clear,
    location: optional('location'),
    appliedAt: optional('appliedAt'),
    followUpAt: optional('followUpAt'),
    notes: optional('notes'),
  };
}

export async function createApplicationAction(_prev: FormState, form: FormData): Promise<FormState> {
  const input = readForm(form, undefined);
  // Only the add form carries the job post's text (filled from a link or pasted text). The edit form
  // leaves it out, so editing never clears it.
  const jobDescription = field(form, 'jobDescription').slice(0, 20000);
  if (jobDescription) input.jobDescription = jobDescription;
  if (!input.company || !input.role) return { error: 'Company and role are required.' };
  try {
    await api.create(input);
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh();
  return { ok: true };
}

export async function updateApplicationAction(
  id: string,
  _prev: FormState,
  form: FormData,
): Promise<FormState> {
  if (!isApplicationId(id)) return { error: 'Application not found' };
  const input = readForm(form, null); // an emptied field is cleared
  if (!input.company || !input.role) return { error: 'Company and role are required.' };
  try {
    await api.update(id, input);
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh(id);
  return { ok: true };
}

export async function updateStatusAction(id: string, status: string): Promise<FormState> {
  if (!isApplicationId(id) || !isStatus(status)) return { error: 'Invalid status change.' };
  try {
    await api.update(id, { status });
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh(id);
  return { ok: true };
}

export async function deleteApplicationAction(id: string): Promise<FormState> {
  if (!isApplicationId(id)) return { error: 'Application not found' };
  try {
    await api.remove(id);
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh();
  redirect('/');
}

export async function analyzeApplicationAction(
  id: string,
  _prev: AnalyzeState,
  form: FormData,
): Promise<AnalyzeState> {
  if (!isApplicationId(id)) return { error: 'Application not found' };
  const jobDescription = field(form, 'jobDescription');
  const skills = parseSkills(field(form, 'skills'));
  if (jobDescription.length < 50) return { error: 'Paste the full job post (at least 50 characters).' };
  if (jobDescription.length > 20000) return { error: 'The job post is too long (20,000 characters at most).' };
  if (skills.length === 0) return { error: 'Add at least one of your skills.' };
  try {
    const analysis = await api.analyze(id, { jobDescription, skills });
    refresh(id);
    return { analysis };
  } catch (error) {
    return { error: messageOf(error) };
  }
}

/** Sets (or clears, with an empty value) only the follow-up date: the "Next" block on the detail page. */
export async function setFollowUpAction(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  if (!isApplicationId(id)) return { error: 'Application not found' };
  const date = field(form, 'followUpAt');
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: 'Pick a date for the follow-up.' };
  try {
    await api.update(id, { followUpAt: date || null });
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh(id);
  return { ok: true };
}

function isEmailKind(value: string): value is EmailKind {
  return (EMAIL_KINDS as readonly string[]).includes(value);
}

const DATE_INPUT = /^\d{4}-\d{2}-\d{2}$/;

/** Asks the API for a draft. Nothing is stored; the draft comes back to the drawer for editing. */
export async function draftEmailAction(id: string, _prev: DraftState, form: FormData): Promise<DraftState> {
  if (!isApplicationId(id)) return { error: 'Application not found' };
  const kind = field(form, 'kind');
  if (!isEmailKind(kind)) return { error: 'Choose what you need to send.' };
  const message = kind === 'reply' ? field(form, 'message') : '';
  const recipientName = field(form, 'recipientName');
  const points = field(form, 'points');
  if (kind === 'reply' && message.length < 20) return { error: 'Paste the whole message you are replying to.' };
  if (message.length > 6000) return { error: 'The message is too long (6,000 characters at most).' };
  if (recipientName.length > 60) return { error: 'The name is too long (60 characters at most).' };
  if (points.length > 600) return { error: 'Keep "What to include" under 600 characters.' };
  try {
    const draft = await api.draftEmail(id, {
      kind,
      message: message || undefined,
      recipientName: recipientName || undefined,
      points: points || undefined,
    });
    return { draft };
  } catch (error) {
    return { error: messageOf(error) };
  }
}

/** "I sent it": logs the email and sets the next follow-up, or clears it when no reminder is wanted. */
export async function recordContactAction(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  if (!isApplicationId(id)) return { error: 'Application not found' };
  const kind = field(form, 'kind');
  const sentAt = field(form, 'sentAt');
  const remind = form.get('remind') === 'on';
  const followUpAt = field(form, 'followUpAt');
  if (!isEmailKind(kind)) return { error: 'Something went wrong. Please try again.' };
  if (!DATE_INPUT.test(sentAt)) return { error: 'Pick the day you sent it.' };
  if (remind && !DATE_INPUT.test(followUpAt)) return { error: 'Pick a day for the reminder, or untick it.' };
  try {
    await api.recordContact(id, { kind, sentAt, followUpAt: remind ? followUpAt : null });
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh(id);
  return { ok: true };
}

const isInterviewKind = (value: string): value is InterviewKind => (INTERVIEW_KINDS as readonly string[]).includes(value);

/** Saves the whole list of interview rounds (the page sends it after each add or remove). */
export async function saveInterviewsAction(id: string, rounds: InterviewRound[]): Promise<FormState> {
  if (!isApplicationId(id)) return { error: 'Application not found' };
  const clean = rounds.slice(0, 20).map((round) => ({
    scheduledAt: round.scheduledAt,
    kind: round.kind,
    withWhom: round.withWhom?.trim() ? round.withWhom.trim().slice(0, 80) : undefined,
  }));
  if (clean.some((r) => !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/.test(r.scheduledAt) || !isInterviewKind(r.kind))) {
    return { error: 'Pick a date, a time and a type for the interview.' };
  }
  try {
    await api.updateInterviewData(id, { interviews: clean.length ? clean : null });
  } catch (error) {
    return { error: messageOf(error) };
  }
  refresh(id);
  revalidatePath(`/applications/${id}/interview`);
  return { ok: true };
}

/** Saves the ticked checklist items. */
export async function saveChecklistAction(id: string, keys: ChecklistKey[]): Promise<FormState> {
  if (!isApplicationId(id)) return { error: 'Application not found' };
  const clean = keys.filter((k) => (CHECKLIST_KEYS as readonly string[]).includes(k));
  try {
    await api.updateInterviewData(id, { prepChecklist: clean.length ? clean : null });
  } catch (error) {
    return { error: messageOf(error) };
  }
  revalidatePath(`/applications/${id}/interview`);
  return { ok: true };
}

/** Writes and saves the likely questions, brush-up list and questions to ask. */
export async function prepareInterviewAction(id: string, _prev: PrepState, form: FormData): Promise<PrepState> {
  if (!isApplicationId(id)) return { error: 'Application not found' };
  const kind = field(form, 'kind');
  try {
    const prep = await api.prepareInterview(id, isInterviewKind(kind) ? { kind } : {});
    revalidatePath(`/applications/${id}/interview`);
    return { prep };
  } catch (error) {
    return { error: messageOf(error) };
  }
}

/** Reviews one practice answer. Nothing is stored. */
export async function practiceAnswerAction(id: string, _prev: PracticeState, form: FormData): Promise<PracticeState> {
  if (!isApplicationId(id)) return { error: 'Application not found' };
  const question = field(form, 'question');
  const answer = field(form, 'answer');
  if (question.length < 5) return { error: 'Pick a question first.' };
  if (answer.length < 20) return { error: 'Write a little more (at least 20 characters).', question };
  if (answer.length > 4000) return { error: 'Keep the answer under 4,000 characters.', question };
  try {
    return { feedback: await api.practiceInterview(id, { question, answer }), question };
  } catch (error) {
    return { error: messageOf(error), question };
  }
}

export type ImportState = { error?: string; result?: JobImport };

/** Reads a job post from a link or from pasted text, to fill the add form. Nothing is saved here. */
export async function importJobAction(input: { url?: string; text?: string }): Promise<ImportState> {
  const url = withProtocol((input.url ?? '').trim());
  const text = (input.text ?? '').trim();
  try {
    if (url) {
      const parsed = new URL(url); // throws on text that is not a link
      return { result: await api.importJob({ url: parsed.toString() }) };
    }
    if (text.length < 50) return { error: 'Paste the whole job post (at least 50 characters).' };
    return { result: await api.importJob({ text: text.slice(0, 20000) }) };
  } catch (error) {
    if (error instanceof TypeError) return { error: 'That does not look like a link. Copy the full address of the job post.' };
    return { error: messageOf(error) };
  }
}
