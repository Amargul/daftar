import { z } from 'zod';
import { isoDate } from '../applications/applications.dto.js';
import { EMAIL_KINDS } from './email-kinds.js';

// The body of POST /applications/:id/email-drafts. Nothing here is stored.
export const draftEmailSchema = z
  .strictObject({
    kind: z.enum(EMAIL_KINDS),
    // The message being answered. Required for a reply, ignored otherwise.
    message: z
      .string()
      .trim()
      .min(20, 'paste the whole message (at least 20 characters)')
      .max(6000)
      .optional(),
    recipientName: z.string().trim().min(1).max(60).optional(),
    points: z.string().trim().min(1).max(600).optional(),
  })
  .refine((body) => body.kind !== 'reply' || body.message !== undefined, {
    message: 'Paste the message you are replying to',
    path: ['message'],
  })
  // A message only makes sense for a reply, so it is dropped for the other kinds and never sent to the AI.
  .transform((body) =>
    body.kind === 'reply' ? body : { ...body, message: undefined },
  );
export type DraftEmail = z.infer<typeof draftEmailSchema>;

// The body of POST /applications/:id/contacts: "I sent it".
export const recordContactSchema = z.strictObject({
  kind: z.enum(EMAIL_KINDS),
  sentAt: isoDate,
  // A date sets the next follow-up, null clears it, and leaving it out keeps the current one.
  followUpAt: isoDate.nullable().optional(),
});
export type RecordContact = z.infer<typeof recordContactSchema>;
