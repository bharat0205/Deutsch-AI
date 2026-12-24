import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import {
  clearServerCache,
  getProviderStatus,
  invokeLLM,
  synthesizeGermanSpeech,
} from "./server/llmProvider.ts";
import { validateGermanComplexity } from "./server/cefrValidator.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const app = express();
app.use(express.json({ limit: "2mb" }));

// Lightweight in-memory rate limiter (60 AI requests per minute per IP)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(req: express.Request, res: express.Response): boolean {
  const ip = req.ip || req.socket.remoteAddress || "local";
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= 60) {
    res.status(429).json({
      error: "Rate limit reached. Please pause briefly and try again.",
    });
    return false;
  }
  bucket.count += 1;
  return true;
}

function sendError(res: express.Response, err: unknown, fallbackMessage: string): void {
  const message = err instanceof Error ? err.message : fallbackMessage;
  const status =
    /429|rate limit|RESOURCE_EXHAUSTED/i.test(message)
      ? 429
      : /API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(message)
      ? 401
      : 500;
  res.status(status).json({ error: message });
}

const VALID_LEVELS = new Set(["A1", "A2", "B1", "B2", "C1", "C2"]);
function sanitizeLevel(value: unknown, fallback = "A1"): string {
  const upper = String(value || fallback).toUpperCase().trim();
  return VALID_LEVELS.has(upper) ? upper : fallback;
}

function sanitizeText(value: unknown, maxLen = 1200): string {
  return String(value ?? "").trim().slice(0, maxLen);
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    provider: getProviderStatus(),
  });
});

app.post("/api/cache/clear", (_req, res) => {
  const cleared = clearServerCache();
  res.json({ ok: true, cleared });
});

// 1. Generate Comprehensible Input content (story, dialogue, article, university scenario, etc.)
app.post("/api/content/generate", async (req, res) => {
  if (!checkRateLimit(req, res)) return;
  try {
    const level = sanitizeLevel(req.body?.level, "A1");
    const topic = sanitizeText(req.body?.topic, 120) || "Everyday life in a German city";
    const format = sanitizeText(req.body?.format, 40) || "story";
    const length = sanitizeText(req.body?.length, 24) || "medium";
    const characterCount = Math.min(4, Math.max(1, Number(req.body?.characterCount || 2)));
    const vocabComplexity = sanitizeText(req.body?.vocabComplexity, 30) || "balanced";
    const grammarComplexity = sanitizeText(req.body?.grammarComplexity, 30) || "balanced";
    const readingTime = Math.min(12, Math.max(2, Number(req.body?.readingTime || 4)));
    const recycleWords: string[] = Array.isArray(req.body?.recycleWords)
      ? req.body.recycleWords.map((w: unknown) => sanitizeText(w, 40)).filter(Boolean).slice(0, 8)
      : [];
    const targetGrammar: string[] = Array.isArray(req.body?.targetGrammar)
      ? req.body.targetGrammar.map((g: unknown) => sanitizeText(g, 50)).filter(Boolean).slice(0, 3)
      : [];

    const sentenceCountGuide =
      length === "short" ? "8-12 sentences" : length === "long" ? "18-24 sentences" : "12-16 sentences";

    const recycleDirective = recycleWords.length
      ? `Naturally weave in at least 3 of these learner words when appropriate (do NOT force them unnaturally): ${recycleWords.join(", ")}.`
      : "";
    const grammarDirective = targetGrammar.length
      ? `Include clear, natural examples of: ${targetGrammar.join(", ")}.`
      : "";

    const systemInstruction = `You are an expert German applied linguist designing authentic comprehensible input (i+1) for adult learners.
Write natural, idiomatic, engaging German appropriate strictly for CEFR ${level}. Do NOT write stiff textbook drills. Do NOT invent factual real-world news claims presented as real reporting — frame informational pieces clearly as general explanations or fictional narratives.
Use proper German orthography (ä, ö, ü, ß). Provide 100% accurate noun genders (der/die/das), plurals, and English translations strictly as optional learner support.`;

    const prompt = `Generate a ${format} in German.
Topic: ${topic}
Target CEFR Level: ${level}
Length: ${sentenceCountGuide} (approx ${readingTime} min read)
Characters: ${characterCount} (if dialogue, assign distinct names)
Vocabulary complexity: ${vocabComplexity}
Grammar complexity: ${grammarComplexity}
${recycleDirective}
${grammarDirective}

Return strictly valid JSON with these fields:
{
  "title": "Natural German title",
  "summaryEn": "1 sentence English gist",
  "contentType": "short_story|long_story|dialogue|news_style|article|travel|university|culture|science_tech|personal|fiction|everyday",
  "speakers": [{ "id": "s1", "name": "Name", "role": "Brief role" }],
  "sentences": [
    {
      "id": "sent-1",
      "speakerId": "s1 or empty string if narration",
      "german": "One natural German sentence.",
      "english": "Natural English translation.",
      "grammarNote": "Optional concise contextual grammar tip if relevant, else empty string"
    }
  ],
  "keyVocabulary": [
    {
      "word": "German surface form",
      "lemma": "base form",
      "article": "der|die|das|",
      "plural": "plural form or empty",
      "partOfSpeech": "Noun|Verb|Adjective|Adverb|Preposition|Conjunction|Phrase",
      "english": "concise English meaning",
      "contextualMeaning": "meaning specifically in this text",
      "exampleSentence": "German sentence from this text"
    }
  ],
  "grammarTargets": ["lowercase-id such as accusative, dative, separable-verbs, word-order, modal-verbs, perfect-tense, subordinate-clauses, prepositions, adjective-endings, passive-voice, konjunktiv-2, relative-clauses"],
  "comprehensionQuestions": [
    {
      "id": "q-1",
      "type": "multiple_choice",
      "skill": "reading",
      "question": "Meaningful comprehension question in English or simple German",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Exact matching option string",
      "explanation": "Why this answer is correct, citing the story",
      "referenceSentenceId": "sent-1"
    }
  ],
  "simplificationGuidance": "1 short note explaining how to simplify or deepen this piece."
}

Include 6-10 keyVocabulary items and 4 varied comprehensionQuestions (mix of multiple_choice, true_false, fill_blank, or short_answer where options is empty array for short_answer/fill_blank). For true_false, options MUST be ["True", "False"].`;

    const responseSchema = {
      type: "object",
      properties: {
        title: { type: "string" },
        summaryEn: { type: "string" },
        contentType: { type: "string" },
        speakers: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              name: { type: "string" },
              role: { type: "string" },
            },
            required: ["id", "name", "role"],
          },
        },
        sentences: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              speakerId: { type: "string" },
              german: { type: "string" },
              english: { type: "string" },
              grammarNote: { type: "string" },
            },
            required: ["id", "german", "english"],
          },
        },
        keyVocabulary: {
          type: "array",
          items: {
            type: "object",
            properties: {
              word: { type: "string" },
              lemma: { type: "string" },
              article: { type: "string" },
              plural: { type: "string" },
              partOfSpeech: { type: "string" },
              english: { type: "string" },
              contextualMeaning: { type: "string" },
              exampleSentence: { type: "string" },
            },
            required: ["word", "lemma", "partOfSpeech", "english", "contextualMeaning", "exampleSentence"],
          },
        },
        grammarTargets: { type: "array", items: { type: "string" } },
        comprehensionQuestions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              type: { type: "string" },
              skill: { type: "string" },
              question: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correctAnswer: { type: "string" },
              explanation: { type: "string" },
              referenceSentenceId: { type: "string" },
            },
            required: ["id", "type", "question", "correctAnswer", "explanation"],
          },
        },
        simplificationGuidance: { type: "string" },
      },
      required: ["title", "summaryEn", "sentences", "keyVocabulary", "comprehensionQuestions"],
    };

    const result = await invokeLLM<Record<string, unknown>>({
      systemInstruction,
      prompt,
      expectJson: true,
      schema: responseSchema,
      maxTokens: 2800,
    });

    const sentencesArr = Array.isArray(result.data.sentences)
      ? (result.data.sentences as Array<{ german?: string }>)
      : [];
    const fullText = sentencesArr.map((s) => s.german || "").join(" ");
    const validation = validateGermanComplexity(fullText, level);

    res.json({
      content: result.data,
      validation,
      usage: result.usage,
      provider: result.provider,
      model: result.model,
      cached: result.cached,
    });
  } catch (err) {
    sendError(res, err, "Could not generate German content.");
  }
});

// 2. Rewrite existing content easier or harder without changing central meaning
app.post("/api/content/rewrite", async (req, res) => {
  if (!checkRateLimit(req, res)) return;
  try {
    const title = sanitizeText(req.body?.title, 160);
    const currentLevel = sanitizeLevel(req.body?.currentLevel, "A2");
    const targetLevel = sanitizeLevel(req.body?.targetLevel, "A1");
    const sentences: Array<{ id?: string; speakerId?: string; german?: string }> = Array.isArray(req.body?.sentences)
      ? req.body.sentences.slice(0, 32)
      : [];

    if (sentences.length === 0) {
      res.status(400).json({ error: "No source sentences provided to rewrite." });
      return;
    }

    const joined = sentences
      .map((s, idx) => `[${s.id || `sent-${idx + 1}`}${s.speakerId ? `|${s.speakerId}` : ""}] ${sanitizeText(s.german, 400)}`)
      .join("\n");

    const systemInstruction = `You adapt authentic German comprehensible input from CEFR ${currentLevel} to CEFR ${targetLevel}.
Preserve the exact plot, speakers, facts, and core meaning while adjusting vocabulary range, clause structure, and idiomatic nuance for ${targetLevel}.`;

    const prompt = `Rewrite this German text titled "${title}" at CEFR ${targetLevel}.
Keep the same speakers and roughly the same number of sentences.

Source:
${joined}

Return valid JSON:
{
  "title": "Adapted German title",
  "sentences": [
    {
      "id": "sent-1",
      "speakerId": "keep original speakerId or empty string",
      "german": "Adapted natural German sentence.",
      "english": "Natural English translation.",
      "grammarNote": "Optional concise contextual note or empty string"
    }
  ],
  "simplificationGuidance": "1 short sentence describing what changed from ${currentLevel} to ${targetLevel}."
}`;

    const schema = {
      type: "object",
      properties: {
        title: { type: "string" },
        sentences: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              speakerId: { type: "string" },
              german: { type: "string" },
              english: { type: "string" },
              grammarNote: { type: "string" },
            },
            required: ["id", "german", "english"],
          },
        },
        simplificationGuidance: { type: "string" },
      },
      required: ["title", "sentences"],
    };

    const result = await invokeLLM<{
      title: string;
      sentences: Array<{ id: string; speakerId?: string; german: string; english: string; grammarNote?: string }>;
      simplificationGuidance?: string;
    }>({
      systemInstruction,
      prompt,
      expectJson: true,
      schema,
      cacheKey: `rewrite:${title}:${currentLevel}:${targetLevel}:${joined.slice(0, 240)}`,
    });

    const fullText = result.data.sentences.map((s) => s.german).join(" ");
    const validation = validateGermanComplexity(fullText, targetLevel);

    res.json({
      adapted: result.data,
      validation,
      usage: result.usage,
      cached: result.cached,
    });
  } catch (err) {
    sendError(res, err, "Could not adapt content level.");
  }
});

// 3. Contextual word lookup (cached aggressively to conserve tokens)
app.post("/api/word/explain", async (req, res) => {
  if (!checkRateLimit(req, res)) return;
  try {
    const word = sanitizeText(req.body?.word, 80);
    const sentence = sanitizeText(req.body?.sentence, 500);
    const level = sanitizeLevel(req.body?.level, "A1");

    if (!word || !sentence) {
      res.status(400).json({ error: "Both word and containing sentence are required." });
      return;
    }

    const systemInstruction = `You are a concise, precise German tutor helping an adult learner at CEFR ${level}.
Prioritize the word's exact meaning IN THIS SENTENCE rather than unrelated dictionary entries. Keep explanations uncluttered and avoid unnecessary linguistic jargon for A1/A2 learners.`;

    const prompt = `Explain the German word "${word}" in this sentence:
"${sentence}"

Return valid JSON:
{
  "word": "${word}",
  "lemma": "dictionary base form (e.g. Freund, gehen)",
  "article": "der|die|das if noun, else empty string",
  "plural": "plural form if noun, else empty string",
  "conjugation": "present/perfect key form if verb (e.g. geht · ging · ist gegangen), else empty string",
  "partOfSpeech": "Noun|Verb|Adjective|Adverb|Preposition|Conjunction|Pronoun|Article|Particle",
  "english": "concise English gloss in this context",
  "contextualMeaning": "1 short sentence explaining how it functions here",
  "caseAndOrder": "brief note on grammatical case, preposition, or word order ONLY if relevant here, else empty string",
  "exampleSentence": "1 short natural German example sentence"
}`;

    const schema = {
      type: "object",
      properties: {
        word: { type: "string" },
        lemma: { type: "string" },
        article: { type: "string" },
        plural: { type: "string" },
        conjugation: { type: "string" },
        partOfSpeech: { type: "string" },
        english: { type: "string" },
        contextualMeaning: { type: "string" },
        caseAndOrder: { type: "string" },
        exampleSentence: { type: "string" },
      },
      required: ["word", "lemma", "partOfSpeech", "english", "contextualMeaning", "exampleSentence"],
    };

    const result = await invokeLLM<Record<string, unknown>>({
      systemInstruction,
      prompt,
      expectJson: true,
      schema,
      fast: true,
      cacheKey: `word:${word.toLowerCase()}:${sentence.toLowerCase().slice(0, 140)}`,
    });

    res.json({
      explanation: result.data,
      usage: result.usage,
      cached: result.cached,
    });
  } catch (err) {
    sendError(res, err, "Could not explain this word.");
  }
});

// 4. Evaluate open-ended comprehension short answer / summary
app.post("/api/quiz/evaluate", async (req, res) => {
  if (!checkRateLimit(req, res)) return;
  try {
    const question = sanitizeText(req.body?.question, 400);
    const referenceAnswer = sanitizeText(req.body?.referenceAnswer, 500);
    const contextSentence = sanitizeText(req.body?.contextSentence, 500);
    const userAnswer = sanitizeText(req.body?.userAnswer, 600);
    const level = sanitizeLevel(req.body?.level, "A1");

    if (!userAnswer) {
      res.status(400).json({ error: "Please write an answer before submitting." });
      return;
    }

    const systemInstruction = `You evaluate reading/listening comprehension fairly for a German learner at CEFR ${level}. Prioritize understanding of meaning over minor spelling slips.`;

    const prompt = `Question: ${question}
Reference answer: ${referenceAnswer}
Relevant German sentence: ${contextSentence}
Learner's answer: ${userAnswer}

Return valid JSON:
{
  "isCorrect": true,
  "score": 0.85,
  "feedback": "Concise explanation of correctness and any subtle misunderstanding.",
  "betterExample": "Clear model answer"
}`;

    const schema = {
      type: "object",
      properties: {
        isCorrect: { type: "boolean" },
        score: { type: "number" },
        feedback: { type: "string" },
        betterExample: { type: "string" },
      },
      required: ["isCorrect", "score", "feedback", "betterExample"],
    };

    const result = await invokeLLM<{
      isCorrect: boolean;
      score: number;
      feedback: string;
      betterExample: string;
    }>({
      systemInstruction,
      prompt,
      expectJson: true,
      schema,
      fast: true,
    });

    res.json({
      evaluation: result.data,
      usage: result.usage,
      cached: result.cached,
    });
  } catch (err) {
    sendError(res, err, "Could not evaluate your answer.");
  }
});

// 5. AI Conversation partner turn
app.post("/api/conversation/turn", async (req, res) => {
  if (!checkRateLimit(req, res)) return;
  try {
    const scenario = sanitizeText(req.body?.scenario, 160) || "Everyday conversation";
    const level = sanitizeLevel(req.body?.level, "A1");
    const targetVocab: string[] = Array.isArray(req.body?.targetVocab)
      ? req.body.targetVocab.map((w: unknown) => sanitizeText(w, 40)).filter(Boolean).slice(0, 6)
      : [];
    const messages: Array<{ role?: string; text?: string }> = Array.isArray(req.body?.messages)
      ? req.body.messages.slice(-10)
      : [];

    const historyText = messages
      .map((m) => `${m.role === "user" ? "Learner" : "Partner"}: ${sanitizeText(m.text, 400)}`)
      .join("\n");

    const systemInstruction = `You are a friendly, natural German conversation partner role-playing: "${scenario}".
Adapt strictly to CEFR ${level}: keep sentences clear, realistic, and concise (1-3 sentences).
Ask one natural follow-up question to keep the dialogue flowing.
Do NOT interrupt the conversation with lengthy grammar lectures. Put any brief optional correction note inside "gentleTip" only if there is a major error affecting meaning.
${targetVocab.length ? `Subtly reuse 1 of these words if natural: ${targetVocab.join(", ")}.` : ""}`;

    const prompt = historyText
      ? `Continue this conversation naturally as the German partner:\n${historyText}\n\nReturn valid JSON.`
      : `Start the conversation naturally in German for the scenario "${scenario}".\n\nReturn valid JSON.`;

    const schema = {
      type: "object",
      properties: {
        replyGerman: { type: "string" },
        replyEnglish: { type: "string" },
        gentleTip: { type: "string" },
        usefulExpression: { type: "string" },
      },
      required: ["replyGerman", "replyEnglish"],
    };

    const result = await invokeLLM<{
      replyGerman: string;
      replyEnglish: string;
      gentleTip?: string;
      usefulExpression?: string;
    }>({
      systemInstruction,
      prompt,
      expectJson: true,
      schema,
      fast: true,
    });

    res.json({
      turn: result.data,
      usage: result.usage,
      cached: result.cached,
    });
  } catch (err) {
    sendError(res, err, "Could not continue the conversation.");
  }
});

// 6. Post-conversation structured feedback report
app.post("/api/conversation/feedback", async (req, res) => {
  if (!checkRateLimit(req, res)) return;
  try {
    const scenario = sanitizeText(req.body?.scenario, 160);
    const level = sanitizeLevel(req.body?.level, "A1");
    const messages: Array<{ role?: string; text?: string }> = Array.isArray(req.body?.messages)
      ? req.body.messages.slice(-20)
      : [];

    const transcript = messages
      .map((m) => `${m.role === "user" ? "Learner" : "Partner"}: ${sanitizeText(m.text, 400)}`)
      .join("\n");

    const systemInstruction = `You are a supportive German language coach reviewing a completed role-play at CEFR ${level}. Preserve the learner's intended meaning and highlight concrete next steps.`;

    const prompt = `Review this conversation for scenario "${scenario}":
${transcript}

Return valid JSON:
{
  "summary": "2-sentence encouraging overview of communication effectiveness",
  "corrections": [
    { "original": "learner phrase", "corrected": "corrected German", "explanation": "short reason" }
  ],
  "naturalExpressions": [
    { "german": "idiomatic expression", "english": "meaning" }
  ],
  "newVocabulary": [
    { "word": "word", "article": "der|die|das|", "english": "meaning" }
  ],
  "grammarWeaknesses": ["concise grammar area name"],
  "recommendedPractice": "1 concrete next step"
}`;

    const schema = {
      type: "object",
      properties: {
        summary: { type: "string" },
        corrections: {
          type: "array",
          items: {
            type: "object",
            properties: {
              original: { type: "string" },
              corrected: { type: "string" },
              explanation: { type: "string" },
            },
            required: ["original", "corrected", "explanation"],
          },
        },
        naturalExpressions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              german: { type: "string" },
              english: { type: "string" },
            },
            required: ["german", "english"],
          },
        },
        newVocabulary: {
          type: "array",
          items: {
            type: "object",
            properties: {
              word: { type: "string" },
              article: { type: "string" },
              english: { type: "string" },
            },
            required: ["word", "english"],
          },
        },
        grammarWeaknesses: { type: "array", items: { type: "string" } },
        recommendedPractice: { type: "string" },
      },
      required: ["summary", "corrections", "naturalExpressions", "newVocabulary", "grammarWeaknesses", "recommendedPractice"],
    };

    const result = await invokeLLM<Record<string, unknown>>({
      systemInstruction,
      prompt,
      expectJson: true,
      schema,
    });

    res.json({
      feedback: result.data,
      usage: result.usage,
      cached: result.cached,
    });
  } catch (err) {
    sendError(res, err, "Could not generate conversation feedback.");
  }
});

// 7. Writing evaluation preserving intended meaning
app.post("/api/writing/evaluate", async (req, res) => {
  if (!checkRateLimit(req, res)) return;
  try {
    const taskPrompt = sanitizeText(req.body?.taskPrompt, 300);
    const category = sanitizeText(req.body?.category, 60) || "journal";
    const draft = sanitizeText(req.body?.draft, 2400);
    const level = sanitizeLevel(req.body?.level, "A1");

    if (draft.length < 5) {
      res.status(400).json({ error: "Please write at least a short sentence first." });
      return;
    }

    const systemInstruction = `You are a thoughtful German writing editor for CEFR ${level}.
Always preserve the learner's original intended meaning. Give clear, concise corrections grouped cleanly.`;

    const prompt = `Task (${category}): ${taskPrompt}
Learner's German draft:
"${draft}"

Return valid JSON:
{
  "overallScore": 78,
  "strengthNote": "1 sentence praising what works well",
  "correctedVersion": "Full corrected German text preserving the learner's meaning",
  "naturalAlternative": "Slightly more idiomatic native-sounding version",
  "issues": [
    {
      "original": "exact snippet with error",
      "correction": "corrected snippet",
      "type": "grammar|vocabulary|word_order|spelling|register",
      "explanation": "clear, learner-friendly reason"
    }
  ],
  "grammarTags": ["lowercase grammar concept ids"]
}`;

    const schema = {
      type: "object",
      properties: {
        overallScore: { type: "number" },
        strengthNote: { type: "string" },
        correctedVersion: { type: "string" },
        naturalAlternative: { type: "string" },
        issues: {
          type: "array",
          items: {
            type: "object",
            properties: {
              original: { type: "string" },
              correction: { type: "string" },
              type: { type: "string" },
              explanation: { type: "string" },
            },
            required: ["original", "correction", "type", "explanation"],
          },
        },
        grammarTags: { type: "array", items: { type: "string" } },
      },
      required: ["overallScore", "strengthNote", "correctedVersion", "naturalAlternative", "issues"],
    };

    const result = await invokeLLM<Record<string, unknown>>({
      systemInstruction,
      prompt,
      expectJson: true,
      schema,
    });

    res.json({
      evaluation: result.data,
      usage: result.usage,
      cached: result.cached,
    });
  } catch (err) {
    sendError(res, err, "Could not evaluate your writing.");
  }
});

// 8. Targeted contextual grammar mini-exercise (generated on demand when struggling)
app.post("/api/grammar/exercise", async (req, res) => {
  if (!checkRateLimit(req, res)) return;
  try {
    const conceptTitle = sanitizeText(req.body?.conceptTitle, 100);
    const level = sanitizeLevel(req.body?.level, "A1");
    const examples: string[] = Array.isArray(req.body?.examples)
      ? req.body.examples.map((e: unknown) => sanitizeText(e, 240)).filter(Boolean).slice(0, 3)
      : [];

    const systemInstruction = `You design 3 short, natural contextual German mini-exercises targeting "${conceptTitle}" for CEFR ${level}. Avoid robotic drills.`;

    const prompt = `Create 3 contextual exercises for "${conceptTitle}".
Reference sentences: ${examples.join(" | ") || "none yet"}

Return valid JSON:
{
  "exercises": [
    {
      "id": "gex-1",
      "prompt": "Natural German sentence with a blank ___ or clear choice prompt",
      "options": ["opt1", "opt2", "opt3"],
      "correctAnswer": "opt1",
      "explanation": "Concise explanation tied to this exact sentence"
    }
  ]
}`;

    const schema = {
      type: "object",
      properties: {
        exercises: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              prompt: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              correctAnswer: { type: "string" },
              explanation: { type: "string" },
            },
            required: ["id", "prompt", "options", "correctAnswer", "explanation"],
          },
        },
      },
      required: ["exercises"],
    };

    const result = await invokeLLM<{ exercises: Array<Record<string, unknown>> }>({
      systemInstruction,
      prompt,
      expectJson: true,
      schema,
      fast: true,
      cacheKey: `grammar:${conceptTitle.toLowerCase()}:${level}`,
    });

    res.json({
      exercises: result.data.exercises,
      usage: result.usage,
      cached: result.cached,
    });
  } catch (err) {
    sendError(res, err, "Could not generate targeted exercises.");
  }
});

// 9. Optional natural German TTS (Gemini v1beta audio)
app.post("/api/tts", async (req, res) => {
  if (!checkRateLimit(req, res)) return;
  try {
    const lines: Array<{ text: string; speaker?: string }> = Array.isArray(req.body?.lines)
      ? req.body.lines.slice(0, 12).map((l: { text?: unknown; speaker?: unknown }) => ({
          text: sanitizeText(l.text, 500),
          speaker: sanitizeText(l.speaker, 40) || undefined,
        }))
      : [];

    if (lines.length === 0 || !lines.some((l) => l.text.length > 0)) {
      res.status(400).json({ error: "No text provided for speech synthesis." });
      return;
    }

    const audio = await synthesizeGermanSpeech(lines);
    res.json(audio);
  } catch (err) {
    sendError(res, err, "Natural voice synthesis unavailable; using browser voice.");
  }
});

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    const status = getProviderStatus();
    console.log(`Deutsch AI server running on http://localhost:${PORT} (provider: ${status.activeProvider})`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
