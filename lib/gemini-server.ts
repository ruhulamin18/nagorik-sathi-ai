import { GoogleGenAI, type Content } from '@google/genai';
import type { ChatApiErrorResponse, ChatRequestMessage } from '@/types/chat';

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 20_000;

export class GeminiServiceError extends Error {
  status: number;
  code: NonNullable<ChatApiErrorResponse['code']>;

  constructor(
    message: string,
    status: number,
    code: NonNullable<ChatApiErrorResponse['code']>
  ) {
    super(message);
    this.name = 'GeminiServiceError';
    this.status = status;
    this.code = code;
  }
}

export function getGeminiModelName(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_GEMINI_MODEL;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      'AI সহায়তা সেবাটি বর্তমানে কনফিগার করা নেই। অনুগ্রহ করে পরে আবার চেষ্টা করুন অথবা জরুরি হটলাইনে (১৬১০৬ / ৩৩৩) যোগাযোগ করুন।',
      503,
      'MISSING_API_KEY'
    );
  }
  return new GoogleGenAI({ apiKey });
}

function toGeminiContents(messages: ChatRequestMessage[]): Content[] {
  const cleaned = messages
    .map((msg) => ({
      role: msg.role === 'assistant' ? ('model' as const) : ('user' as const),
      text: msg.content.trim(),
    }))
    .filter((msg) => msg.text.length > 0);

  // Gemini requires conversation history to start with a 'user' turn
  const firstUserIndex = cleaned.findIndex((msg) => msg.role === 'user');
  const trimmedLeading = firstUserIndex >= 0 ? cleaned.slice(firstUserIndex) : cleaned;

  return trimmedLeading.map((msg) => ({
    role: msg.role,
    parts: [{ text: msg.text }],
  }));
}

function getErrorStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const candidate = error as { status?: unknown; code?: unknown };
  const raw = candidate.status ?? candidate.code;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 100 && num < 600 ? num : undefined;
}

function mapGeminiError(error: unknown, model: string): GeminiServiceError {
  if (error instanceof GeminiServiceError) return error;

  const errorName = error instanceof Error ? error.name : 'UnknownError';
  const rawMessage = error instanceof Error ? error.message : String(error);
  const message = rawMessage.toLowerCase();
  const status = getErrorStatus(error);
  const isDev = process.env.NODE_ENV !== 'production';

  // Log structured diagnostics server-side without ever exposing secrets
  console.error('[/api/ai/chat]', {
    status: status ?? null,
    name: errorName,
    model,
    message: rawMessage.slice(0, 400),
  });

  if (
    status === 429 ||
    message.includes('429') ||
    message.includes('quota') ||
    message.includes('rate limit') ||
    message.includes('resource_exhausted')
  ) {
    return new GeminiServiceError(
      'এই মুহূর্তে অনেক বেশি অনুরোধ এসেছে। অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।',
      429,
      'RATE_LIMIT'
    );
  }

  if (
    errorName === 'AbortError' ||
    message.includes('abort') ||
    message.includes('timeout') ||
    message.includes('timed out')
  ) {
    return new GeminiServiceError(
      'উত্তর পেতে প্রত্যাশার চেয়ে বেশি সময় লেগেছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      504,
      'TIMEOUT'
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    message.includes('api key') ||
    message.includes('api_key_invalid') ||
    message.includes('unauthenticated') ||
    message.includes('permission_denied')
  ) {
    return new GeminiServiceError(
      'Gemini API Key সঠিক নয় বা অনুমতি নেই। অনুগ্রহ করে সার্ভারে GEMINI_API_KEY যাচাই করুন অথবা হটলাইনে (১৬১০৬) যোগাযোগ করুন।',
      status === 403 ? 403 : 401,
      'INVALID_API_KEY'
    );
  }

  if (
    status === 404 ||
    message.includes('not found') ||
    message.includes('is not supported for generatecontent') ||
    message.includes('model not found')
  ) {
    return new GeminiServiceError(
      isDev
        ? `কনফিগার করা মডেল "${model}" পাওয়া যায়নি। GEMINI_MODEL যাচাই করুন।`
        : 'AI মডেল সেবাটি বর্তমানে অনুপলব্ধ। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
      404,
      'MODEL_NOT_FOUND'
    );
  }

  return new GeminiServiceError(
    isDev
      ? 'এই মুহূর্তে AI সহায়তা থেকে উত্তর পাওয়া যায়নি। বিস্তারিত জানতে টার্মিনালে [/api/ai/chat] লগ দেখুন।'
      : 'এই মুহূর্তে AI সহায়তা থেকে উত্তর পাওয়া যায়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
    502,
    'UPSTREAM_ERROR'
  );
}

export async function generateCivicChatReply(params: {
  messages: ChatRequestMessage[];
  systemInstruction: string;
}): Promise<{ reply: string; model: string }> {
  const ai = getGeminiClient();
  const model = getGeminiModelName();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await ai.models.generateContent({
      model,
      contents: toGeminiContents(params.messages),
      config: {
        systemInstruction: params.systemInstruction,
        temperature: 0.4,
        maxOutputTokens: 700,
        abortSignal: controller.signal,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      throw new GeminiServiceError(
        'AI থেকে খালি উত্তর এসেছে। অনুগ্রহ করে প্রশ্নটি একটু ভিন্নভাবে লিখুন।',
        502,
        'UPSTREAM_ERROR'
      );
    }

    return { reply, model };
  } catch (error) {
    throw mapGeminiError(error, model);
  } finally {
    clearTimeout(timeoutId);
  }
}
