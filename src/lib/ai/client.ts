import { GoogleGenAI } from '@google/genai';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { z } from 'zod';
import { isGeminiConfigured } from '@/lib/supabase/env';

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const HOURLY_RATE_LIMIT = 30;
const MAX_RETRIES = 2;

export class AIServiceError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 502, code = 'AI_ERROR') {
    super(message);
    this.name = 'AIServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    throw new AIServiceError(
      'GEMINI_API_KEY is not configured on the server.',
      503,
      'AI_NOT_CONFIGURED'
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  }
  return cachedClient;
}

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function checkRateLimit(supabase: SupabaseClient, userId: string): Promise<void> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from('ai_usage_logs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', oneHourAgo);

  if ((count ?? 0) >= HOURLY_RATE_LIMIT) {
    await supabase.from('ai_usage_logs').insert({
      user_id: userId,
      module: 'rate_limit',
      model: DEFAULT_MODEL,
      status: 'rate_limited',
      error_code: 'RATE_LIMITED'
    });
    throw new AIServiceError(
      'Hourly AI request limit reached. Please try again later.',
      429,
      'RATE_LIMITED'
    );
  }
}

export interface GenerateStructuredOptions<T> {
  supabase: SupabaseClient;
  userId: string;
  module: string;
  prompt: string;
  schema: z.ZodType<T>;
  temperature?: number;
}

/**
 * Centralized server-only Gemini execution layer.
 * Handles per-user rate limiting, bounded retries, strict Zod validation,
 * and PII-free token/latency telemetry logging.
 */
export async function generateStructuredJSON<T>(
  options: GenerateStructuredOptions<T>
): Promise<T> {
  const { supabase, userId, module, prompt, schema, temperature = 0.2 } = options;

  await checkRateLimit(supabase, userId);
  const client = getGeminiClient();
  const startMs = Date.now();
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await client.models.generateContent({
        model: DEFAULT_MODEL,
        contents: prompt,
        config: {
          temperature,
          responseMimeType: 'application/json'
        }
      });

      const rawText = response.text ?? '';
      const jsonStr = extractJsonString(rawText);
      const parsedJson = JSON.parse(jsonStr);
      const validated = schema.safeParse(parsedJson);

      if (!validated.success) {
        throw new AIServiceError(
          `AI response failed schema validation (${validated.error.issues[0]?.message ?? 'invalid structure'}).`,
          502,
          'SCHEMA_VALIDATION_FAILED'
        );
      }

      const usage = response.usageMetadata;
      await supabase.from('ai_usage_logs').insert({
        user_id: userId,
        module,
        model: DEFAULT_MODEL,
        prompt_tokens: usage?.promptTokenCount ?? 0,
        completion_tokens: usage?.candidatesTokenCount ?? 0,
        latency_ms: Date.now() - startMs,
        status: 'succeeded'
      });

      return validated.data;
    } catch (err) {
      lastError = err;
      const isRetryable =
        attempt < MAX_RETRIES &&
        (!(err instanceof AIServiceError) ||
          err.code === 'SCHEMA_VALIDATION_FAILED' ||
          err.statusCode === 429 ||
          err.statusCode >= 500);

      if (isRetryable) {
        await sleep(500 * Math.pow(2, attempt));
        continue;
      }
      break;
    }
  }

  const errorCode =
    lastError instanceof AIServiceError ? lastError.code : 'GEMINI_REQUEST_FAILED';

  await supabase.from('ai_usage_logs').insert({
    user_id: userId,
    module,
    model: DEFAULT_MODEL,
    latency_ms: Date.now() - startMs,
    status: 'failed',
    error_code: errorCode
  });

  if (lastError instanceof AIServiceError) throw lastError;
  throw new AIServiceError(
    'AI service could not complete the request. Please try again shortly.',
    502,
    errorCode
  );
}
