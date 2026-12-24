import { GoogleGenAI } from "@google/genai";
import crypto from "crypto";

export interface LLMTokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimated: boolean;
}

export interface LLMCallOptions {
  systemInstruction: string;
  prompt: string;
  schema?: Record<string, unknown>;
  expectJson?: boolean;
  cacheKey?: string;
  fast?: boolean;
  maxTokens?: number;
}

export interface LLMResponse<T> {
  data: T;
  usage: LLMTokenUsage;
  provider: string;
  model: string;
  cached: boolean;
}

export interface ProviderStatus {
  activeProvider: "openai-compatible" | "gemini" | "unconfigured";
  model: string;
  hasTts: boolean;
  endpointLabel: string;
}

const DEFAULT_GEMINI_MODEL = "gemini-helium";
const DEFAULT_GEMINI_TTS_MODEL = "gemini-3.8-flash-lite-tts";
const DEFAULT_GEMINI_DIALOGUE_TTS_MODEL = "gemini-3.8-flash-tts";

// In-memory LRU-like cache (bounded to 300 entries to conserve memory & tokens)
const responseCache = new Map<string, { data: unknown; provider: string; model: string; createdAt: number }>();
const MAX_CACHE_ENTRIES = 300;
const CACHE_TTL_MS = 1000 * 60 * 60 * 12;

let geminiClient: GoogleGenAI | null = null;
let geminiAudioClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return geminiClient;
}

function getGeminiAudioClient(): GoogleGenAI {
  if (!geminiAudioClient) {
    geminiAudioClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return geminiAudioClient;
}

export function getProviderStatus(): ProviderStatus {
  const customBaseUrl = process.env.LLM_BASE_URL?.trim();
  const customApiKey = process.env.LLM_API_KEY?.trim();
  const customModel = process.env.LLM_MODEL?.trim() || "auto";

  if (customBaseUrl && customApiKey) {
    let hostLabel = "custom endpoint";
    try {
      hostLabel = new URL(customBaseUrl).host;
    } catch {
      hostLabel = "custom endpoint";
    }
    return {
      activeProvider: "openai-compatible",
      model: customModel,
      hasTts: Boolean(process.env.GEMINI_API_KEY?.trim()),
      endpointLabel: `OpenAI-compatible (${hostLabel})`,
    };
  }

  if (process.env.GEMINI_API_KEY?.trim()) {
    return {
      activeProvider: "gemini",
      model: DEFAULT_GEMINI_MODEL,
      hasTts: true,
      endpointLabel: "Gemini Server API",
    };
  }

  return {
    activeProvider: "unconfigured",
    model: "none",
    hasTts: false,
    endpointLabel: "Not configured",
  };
}

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function buildCacheHash(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex");
}

function getCached<T>(hash: string): { data: T; provider: string; model: string } | null {
  const entry = responseCache.get(hash);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > CACHE_TTL_MS) {
    responseCache.delete(hash);
    return null;
  }
  return { data: entry.data as T, provider: entry.provider, model: entry.model };
}

function setCached(hash: string, data: unknown, provider: string, model: string): void {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(hash, { data, provider, model, createdAt: Date.now() });
}

export function clearServerCache(): number {
  const count = responseCache.size;
  responseCache.clear();
  return count;
}

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  const firstBracket = trimmed.indexOf("[");
  const lastBracket = trimmed.lastIndexOf("]");

  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace) && lastBracket > firstBracket) {
    return trimmed.slice(firstBracket, lastBracket + 1);
  }
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        /429|500|502|503|504|rate limit|timeout|ECONNRESET|fetch failed/i.test(msg);
      if (!isRetryable || attempt === maxAttempts) {
        break;
      }
      await sleep(350 * Math.pow(2, attempt - 1));
    }
  }
  throw lastError;
}

async function callOpenAICompatible<T>(options: LLMCallOptions): Promise<LLMResponse<T>> {
  const baseUrl = (process.env.LLM_BASE_URL || "").trim().replace(/\/+$/, "");
  const apiKey = (process.env.LLM_API_KEY || "").trim();
  const model = (process.env.LLM_MODEL || "auto").trim();

  const endpoint = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  const systemSuffix = options.expectJson
    ? "\n\nRespond ONLY with valid JSON matching the requested schema. Do not include markdown fences or extra commentary."
    : "";

  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: "system", content: options.systemInstruction + systemSuffix },
      { role: "user", content: options.prompt },
    ],
    stream: false,
  };

  if (options.expectJson) {
    body.response_format = { type: "json_object" };
  }
  if (options.maxTokens) {
    body.max_tokens = options.maxTokens;
  }

  const responseData = await withRetry(async () => {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`LLM provider returned HTTP ${res.status}: ${errText.slice(0, 280)}`);
    }

    return (await res.json()) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };
  });

  const text = responseData.choices?.[0]?.message?.content?.trim() || "";
  if (!text) {
    throw new Error("The configured AI provider returned an empty response.");
  }

  let parsed: T;
  if (options.expectJson) {
    try {
      parsed = JSON.parse(extractJsonString(text)) as T;
    } catch {
      throw new Error("AI response could not be parsed as valid structured JSON.");
    }
  } else {
    parsed = text as unknown as T;
  }

  const promptTokens = responseData.usage?.prompt_tokens ?? estimateTokens(options.systemInstruction + options.prompt);
  const completionTokens = responseData.usage?.completion_tokens ?? estimateTokens(text);
  const totalTokens = responseData.usage?.total_tokens ?? promptTokens + completionTokens;

  return {
    data: parsed,
    usage: {
      promptTokens,
      completionTokens,
      totalTokens,
      estimated: !responseData.usage?.total_tokens,
    },
    provider: "openai-compatible",
    model: responseData.model || model,
    cached: false,
  };
}

async function callGemini<T>(options: LLMCallOptions): Promise<LLMResponse<T>> {
  const ai = getGeminiClient();

  const payload: Record<string, unknown> = {
    model: DEFAULT_GEMINI_MODEL,
    input: options.prompt,
    system_instruction: options.systemInstruction,
    store: false,
  };

  if (options.fast) {
    payload.generation_config = { thinking_level: "low" };
  }

  if (options.expectJson) {
    payload.response_format = options.schema
      ? {
          type: "text",
          mime_type: "application/json",
          schema: options.schema,
        }
      : {
          type: "text",
          mime_type: "application/json",
        };
  }

  const interaction = (await withRetry(async () => {
    return await ai.interactions.create(payload as Parameters<typeof ai.interactions.create>[0]);
  })) as { output_text?: string };

  const text = interaction.output_text?.trim() || "";
  if (!text) {
    throw new Error("The AI model returned an empty response.");
  }

  let parsed: T;
  if (options.expectJson) {
    try {
      parsed = JSON.parse(extractJsonString(text)) as T;
    } catch {
      throw new Error("AI response could not be parsed as valid structured JSON.");
    }
  } else {
    parsed = text as unknown as T;
  }

  const promptTokens = estimateTokens(options.systemInstruction + options.prompt);
  const completionTokens = estimateTokens(text);

  return {
    data: parsed,
    usage: {
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
      estimated: true,
    },
    provider: "gemini",
    model: DEFAULT_GEMINI_MODEL,
    cached: false,
  };
}

export async function invokeLLM<T>(options: LLMCallOptions): Promise<LLMResponse<T>> {
  const status = getProviderStatus();

  if (options.cacheKey) {
    const hash = buildCacheHash(`${status.activeProvider}:${status.model}:${options.cacheKey}`);
    const cached = getCached<T>(hash);
    if (cached) {
      return {
        data: cached.data,
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0, estimated: false },
        provider: cached.provider,
        model: cached.model,
        cached: true,
      };
    }
  }

  if (status.activeProvider === "unconfigured") {
    throw new Error(
      "No AI provider is configured on the server. Add your credentials in Settings > Secrets."
    );
  }

  const result =
    status.activeProvider === "openai-compatible"
      ? await callOpenAICompatible<T>(options)
      : await callGemini<T>(options);

  if (options.cacheKey) {
    const hash = buildCacheHash(`${status.activeProvider}:${status.model}:${options.cacheKey}`);
    setCached(hash, result.data, result.provider, result.model);
  }

  return result;
}

export interface TTSLineInput {
  text: string;
  speaker?: string;
}

export async function synthesizeGermanSpeech(
  lines: TTSLineInput[],
  singleVoice = "Kore"
): Promise<{ audioBase64: string; mimeType: string; model: string }> {
  if (!process.env.GEMINI_API_KEY?.trim()) {
    throw new Error("Natural server TTS requires a configured Gemini API key.");
  }

  const audioAi = getGeminiAudioClient();
  const uniqueSpeakers = Array.from(
    new Set(lines.map((l) => l.speaker?.trim()).filter((s): s is string => Boolean(s)))
  );

  if (uniqueSpeakers.length >= 2) {
    const voicePool = ["Puck", "Kore", "Charon", "Zephyr", "Fenrir"];
    const speakerConfigs = uniqueSpeakers.slice(0, 5).map((speaker, idx) => ({
      speaker,
      voice: voicePool[idx % voicePool.length],
    }));

    const interaction = (await withRetry(async () => {
      return await audioAi.interactions.create({
        model: DEFAULT_GEMINI_DIALOGUE_TTS_MODEL,
        input: lines.map((line) => ({
          type: "text" as const,
          text: line.speaker ? `${line.speaker}: ${line.text}` : line.text,
          annotations: [
            {
              type: "speech_metadata" as const,
              speaker: line.speaker || uniqueSpeakers[0],
              style: "Natural, clear standard German pronunciation at a learner-friendly pace",
            },
          ],
        })),
        response_format: { type: "audio" },
        generation_config: {
          speech_config: {
            speakers: speakerConfigs,
          },
        },
        store: false,
      } as Parameters<typeof audioAi.interactions.create>[0]);
    })) as { output_audio?: { data?: string; mime_type?: string } };

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error("Audio synthesis returned no data.");
    }
    return {
      audioBase64: audio.data,
      mimeType: audio.mime_type || "audio/wav",
      model: DEFAULT_GEMINI_DIALOGUE_TTS_MODEL,
    };
  }

  const combinedText = lines.map((l) => l.text).join(" ");
  const interaction = (await withRetry(async () => {
    return await audioAi.interactions.create({
      model: DEFAULT_GEMINI_TTS_MODEL,
      input: [
        {
          type: "text" as const,
          text: combinedText,
          annotations: [
            {
              type: "speech_metadata" as const,
              style: "Warm, articulate native German narrator speaking clearly",
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: "de-DE",
            voice: singleVoice,
          },
        ],
      },
      store: false,
    } as Parameters<typeof audioAi.interactions.create>[0]);
  })) as { output_audio?: { data?: string; mime_type?: string } };

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error("Audio synthesis returned no data.");
  }
  return {
    audioBase64: audio.data,
    mimeType: audio.mime_type || "audio/wav",
    model: DEFAULT_GEMINI_TTS_MODEL,
  };
}
