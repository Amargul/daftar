// The one error type for every AI feature (the match check and the email writer).
// The message is the code, so no secret, provider text or user text can leak through it.

// A closed list of reasons. The service maps each one to one HTTP status.
export type AiErrorCode =
  | 'not_configured'
  | 'rate_limited'
  | 'provider_rejected'
  | 'timeout'
  | 'unavailable'
  | 'blocked'
  | 'bad_output'
  | 'no_skills'
  | 'unexpected';

export class AiError extends Error {
  constructor(readonly code: AiErrorCode) {
    super(code);
    this.name = 'AiError';
  }
}
