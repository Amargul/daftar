// The port: what the messages feature needs from "something that drafts an email".
// No SDK import here. The Gemini code lives in gemini-email-writer.ts.
import type { EmailKind } from './email-kinds.js';

/** The token Nest uses to inject the writer. */
export const EMAIL_WRITER = 'EMAIL_WRITER';

/**
 * Everything the AI may see for one draft. Built by buildEmailContext() from the application and the
 * request. Notes, the signature and any email address are never part of it.
 */
export type EmailContext = {
  kind: EmailKind;
  company: string;
  role: string;
  stage: string;
  appliedOn: string | null;
  workingDaysSinceApplied: number | null;
  roleSummary: string | null;
  // Skills from the match check that the person has, must-haves first.
  candidateHas: string[];
  recipientName: string | null;
  followUpsSent: number;
  today: string;
  // What the person wants to say. Contact details already removed.
  points: string | null;
  // The message being answered (replies only). Contact details already removed.
  theirMessage: string | null;
};

export type EmailDraft = {
  subject: string;
  body: string;
  // The model name that wrote it.
  aiModel: string;
};

export interface EmailWriter {
  write(context: EmailContext): Promise<EmailDraft>;
}
