// The shared Gemini call. Every AI feature sends one request through generateJson(), so they all
// get the same rules: one attempt (retries spend free quota), a timeout, content-block detection,
// JSON parsing, and errors mapped to an AiError code. Feature files bring only a prompt and a schema.
// This file and the feature adapters are the only places that touch the SDK.
import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import {
  GoogleGenAI,
  ThinkingLevel,
  type GenerateContentConfig,
} from '@google/genai';
import type { Env } from '../config/env.js';
import { AiError, type AiErrorCode } from './ai-error.js';

const logger = new Logger('Gemini');

// Finish reasons that mean "the provider blocked the content" (names from the SDK's FinishReason enum).
// The answer then has no text, so it must not be treated as bad JSON.
const BLOCKED_FINISH_REASONS = new Set([
  'SAFETY',
  'BLOCKLIST',
  'PROHIBITED_CONTENT',
  'SPII',
  'RECITATION',
  'IMAGE_SAFETY',
  'IMAGE_PROHIBITED_CONTENT',
  'MODEL_ARMOR',
]);

// The small part of the SDK client that we use. Tests pass a fake with this shape.
export type GenerateContentResponseLike = {
  text?: string;
  promptFeedback?: { blockReason?: string };
  candidates?: Array<{ finishReason?: string }>;
};
export type GenerateContentClient = {
  models: {
    generateContent(req: unknown): Promise<GenerateContentResponseLike>;
  };
};

// Read a numeric "status" field from an unknown error (the SDK's ApiError has one).
function statusOf(error: unknown): number | undefined {
  const status =
    typeof error === 'object' && error !== null
      ? (error as { status?: unknown }).status
      : undefined;
  return typeof status === 'number' ? status : undefined;
}

/**
 * Maps an SDK or network error to one of our reasons.
 * Checked by shape (name and status), so this file does not need the SDK's error classes.
 */
export function toAiError(error: unknown): AiError {
  const name =
    typeof error === 'object' && error !== null
      ? (error as { name?: unknown }).name
      : undefined;
  // The SDK's timeout (httpOptions.timeout) aborts the request, so it shows up as AbortError.
  if (name === 'TimeoutError' || name === 'AbortError')
    return new AiError('timeout');

  const status = statusOf(error);
  if (status === undefined) {
    // fetch() reports network failures (no connection, DNS) as a TypeError with no status.
    return new AiError(
      error instanceof TypeError ? 'unavailable' : 'unexpected',
    );
  }
  return new AiError(codeForStatus(status));
}

function codeForStatus(status: number): AiErrorCode {
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'unavailable';
  return 'provider_rejected'; // 400, 401, 403, 404 and any other 4xx
}

export type JsonRequest = {
  model: string;
  systemInstruction: string;
  contents: string;
  responseJsonSchema: object;
  // Room for the whole JSON, so it is not cut off.
  maxOutputTokens: number;
  // Milliseconds.
  timeoutMs: number;
  // A word for the log line, such as "Analysis" or "Email draft".
  label: string;
};

/**
 * Sends one request and returns the parsed JSON (still unchecked: the caller validates its shape).
 * Throws an AiError for every failure. Logs the reason and status only, never the prompt or the key.
 */
export async function generateJson(
  client: GenerateContentClient,
  request: JsonRequest,
): Promise<unknown> {
  const config: GenerateContentConfig = {
    systemInstruction: request.systemInstruction,
    responseMimeType: 'application/json',
    responseJsonSchema: request.responseJsonSchema,
    maxOutputTokens: request.maxOutputTokens,
    // Minimal thinking: these are short, well-specified tasks.
    thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
    httpOptions: {
      timeout: request.timeoutMs,
      // One attempt only. The SDK retries 429 and 5xx by default, and each retry uses free quota.
      retryOptions: { attempts: 1 },
    },
  };

  let response: GenerateContentResponseLike;
  try {
    response = await client.models.generateContent({
      model: request.model,
      contents: request.contents,
      config,
    });
  } catch (error) {
    const aiError = toAiError(error);
    logger.warn(
      `${request.label} failed: ${aiError.code}, status ${statusOf(error) ?? 'none'}, error ${(error as object | null)?.constructor?.name ?? 'unknown'}`,
    );
    throw aiError;
  }

  // A content block shows up as a finish reason with no text, so check it before reading the text.
  const finishReason = response.candidates?.[0]?.finishReason ?? '';
  if (
    response.promptFeedback?.blockReason ||
    BLOCKED_FINISH_REASONS.has(finishReason)
  ) {
    throw new AiError('blocked');
  }
  if (finishReason === 'MAX_TOKENS') throw new AiError('bad_output');

  const text = response.text;
  if (!text) throw new AiError('bad_output');
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new AiError('bad_output');
  }
}

/**
 * The Gemini client from the environment, or null when no key is set (the feature then answers 503
 * and no request is sent). Creating the client makes no network call.
 */
export function createGeminiClient(
  config: ConfigService<Env, true>,
): GenerateContentClient | null {
  const apiKey = config.get('JOB_TRACKER_GEMINI_API_KEY', { infer: true });
  if (!apiKey) return null;
  // Both settings are passed explicitly, so variables such as GOOGLE_API_KEY or
  // GOOGLE_GENAI_USE_VERTEXAI on the computer can't change which key or service is used.
  // (If GOOGLE_API_KEY and GEMINI_API_KEY are both set, the SDK still prints a warning
  // saying "Using GOOGLE_API_KEY". It is harmless: the key passed here always wins.)
  return new GoogleGenAI({ apiKey, vertexai: false });
}
