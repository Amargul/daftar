// Maps an AI failure to one HTTP status and message. This is the one place to read the status table.
// Messages never contain the key, the provider's text, or anything the person pasted.
import {
  BadGatewayException,
  GatewayTimeoutException,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AiError } from './ai-error.js';

export type AiFeature = 'analysis' | 'draft' | 'prep' | 'practice' | 'import';

const WORDS: Record<
  AiFeature,
  { name: string; tooLong: string; blocked: string }
> = {
  analysis: {
    name: 'AI analysis',
    tooLong: 'The AI analysis took too long, try again',
    blocked: 'The AI provider blocked this text, so no analysis was made',
  },
  draft: {
    name: 'AI writing',
    tooLong: 'Writing the email took too long, try again',
    blocked: 'The AI provider blocked this text, so no draft was made',
  },
  prep: {
    name: 'AI interview prep',
    tooLong: 'Preparing the questions took too long, try again',
    blocked: 'The AI provider blocked this text, so no questions were made',
  },
  import: {
    name: 'AI job reading',
    tooLong: 'Reading the job post took too long, try again',
    blocked: 'The AI provider blocked this text, so the job post was not read',
  },
  practice: {
    name: 'AI interview practice',
    tooLong: 'Reviewing the answer took too long, try again',
    blocked:
      'The AI provider blocked this text, so the answer was not reviewed',
  },
};

export function aiErrorToHttp(
  error: unknown,
  feature: AiFeature,
): HttpException {
  const code = error instanceof AiError ? error.code : 'unexpected';
  const words = WORDS[feature];
  switch (code) {
    case 'not_configured':
      return new ServiceUnavailableException(
        `${words.name} is not set up: add JOB_TRACKER_GEMINI_API_KEY to api/.env`,
      );
    case 'rate_limited':
      return new HttpException(
        `The free-tier limit for ${words.name} was reached, try again later`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    case 'provider_rejected':
      return new BadGatewayException(
        'The AI provider rejected the request. Check JOB_TRACKER_GEMINI_API_KEY and GEMINI_MODEL in api/.env',
      );
    case 'timeout':
      return new GatewayTimeoutException(words.tooLong);
    case 'unavailable':
      return new ServiceUnavailableException(
        'The AI service is unavailable right now, try again later',
      );
    case 'blocked':
      return new UnprocessableEntityException(words.blocked);
    case 'no_skills':
      return new UnprocessableEntityException(
        'No required skills were found in this job description. Paste the full post.',
      );
    case 'bad_output':
    case 'unexpected':
    default:
      return new BadGatewayException(
        'AI returned an unexpected answer, try again',
      );
  }
}
