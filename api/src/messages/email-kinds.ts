// The emails Daftar can draft. The same list is stored in an application's contact history.
export const EMAIL_KINDS = [
  'follow_up',
  'thank_you',
  'still_open',
  'introduce',
  'reply',
] as const;
export type EmailKind = (typeof EMAIL_KINDS)[number];
