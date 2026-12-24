import {
  CefrLevel,
  ComplexityReport,
  ConversationFeedback,
  GrammarExerciseItem,
  ProviderStatus,
  WordExplanation,
  WritingEvaluation,
} from "../types";

export interface ApiUsagePayload {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimated: boolean;
}

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export async function fetchHealth(): Promise<{ ok: boolean; provider: ProviderStatus }> {
  const res = await fetch("/api/health");
  if (!res.ok) {
    throw new Error("Server health check failed.");
  }
  return (await res.json()) as { ok: boolean; provider: ProviderStatus };
}

export async function clearServerCacheApi(): Promise<{ ok: boolean; cleared: number }> {
  return postJson("/api/cache/clear", {});
}

export interface GenerateContentInput {
  level: CefrLevel;
  topic: string;
  format: string;
  length: "short" | "medium" | "long";
  characterCount: number;
  vocabComplexity: "simple" | "balanced" | "rich";
  grammarComplexity: "simple" | "balanced" | "challenging";
  readingTime: number;
  recycleWords: string[];
  targetGrammar: string[];
}

export async function generateContentApi(input: GenerateContentInput) {
  return postJson<{
    content: Record<string, unknown>;
    validation: ComplexityReport;
    usage: ApiUsagePayload;
    provider: string;
    model: string;
    cached: boolean;
  }>("/api/content/generate", input as unknown as Record<string, unknown>);
}

export async function rewriteContentApi(input: {
  title: string;
  currentLevel: CefrLevel;
  targetLevel: CefrLevel;
  sentences: Array<{ id: string; speakerId?: string; german: string }>;
}) {
  return postJson<{
    adapted: {
      title: string;
      sentences: Array<{ id: string; speakerId?: string; german: string; english: string; grammarNote?: string }>;
      simplificationGuidance?: string;
    };
    validation: ComplexityReport;
    usage: ApiUsagePayload;
    cached: boolean;
  }>("/api/content/rewrite", input);
}

export async function explainWordApi(input: {
  word: string;
  sentence: string;
  level: CefrLevel;
}) {
  return postJson<{
    explanation: WordExplanation;
    usage: ApiUsagePayload;
    cached: boolean;
  }>("/api/word/explain", input);
}

export async function evaluateQuizAnswerApi(input: {
  question: string;
  referenceAnswer: string;
  contextSentence: string;
  userAnswer: string;
  level: CefrLevel;
}) {
  return postJson<{
    evaluation: {
      isCorrect: boolean;
      score: number;
      feedback: string;
      betterExample: string;
    };
    usage: ApiUsagePayload;
    cached: boolean;
  }>("/api/quiz/evaluate", input);
}

export async function conversationTurnApi(input: {
  scenario: string;
  level: CefrLevel;
  targetVocab: string[];
  messages: Array<{ role: "user" | "partner"; text: string }>;
}) {
  return postJson<{
    turn: {
      replyGerman: string;
      replyEnglish: string;
      gentleTip?: string;
      usefulExpression?: string;
    };
    usage: ApiUsagePayload;
    cached: boolean;
  }>("/api/conversation/turn", input);
}

export async function conversationFeedbackApi(input: {
  scenario: string;
  level: CefrLevel;
  messages: Array<{ role: "user" | "partner"; text: string }>;
}) {
  return postJson<{
    feedback: ConversationFeedback;
    usage: ApiUsagePayload;
    cached: boolean;
  }>("/api/conversation/feedback", input);
}

export async function evaluateWritingApi(input: {
  taskPrompt: string;
  category: string;
  draft: string;
  level: CefrLevel;
}) {
  return postJson<{
    evaluation: WritingEvaluation;
    usage: ApiUsagePayload;
    cached: boolean;
  }>("/api/writing/evaluate", input);
}

export async function generateGrammarExerciseApi(input: {
  conceptTitle: string;
  level: CefrLevel;
  examples: string[];
}) {
  return postJson<{
    exercises: GrammarExerciseItem[];
    usage: ApiUsagePayload;
    cached: boolean;
  }>("/api/grammar/exercise", input);
}

export async function synthesizeTtsApi(lines: Array<{ text: string; speaker?: string }>) {
  return postJson<{
    audioBase64: string;
    mimeType: string;
    model: string;
  }>("/api/tts", { lines });
}
