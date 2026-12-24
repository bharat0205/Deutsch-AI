import React, { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { CefrLevel, ContentItem, ContentType } from "../types";
import { GERMAN_TOPIC_OPTIONS } from "../data/scenarios";
import { generateContentApi } from "../lib/api";

interface ContentGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  defaultLevel: CefrLevel;
  recycleWords: string[];
  weakGrammar: string[];
  onCreated: (item: ContentItem, tokens: number, cached: boolean) => void;
  onError: (msg: string) => void;
}

const FORMAT_OPTIONS: Array<{ value: ContentType; label: string }> = [
  { value: "short_story", label: "Short story" },
  { value: "long_story", label: "Long story" },
  { value: "dialogue", label: "Dialogue" },
  { value: "university", label: "University life" },
  { value: "everyday", label: "Everyday scenario" },
  { value: "travel", label: "Travel experience" },
  { value: "article", label: "Informational article" },
  { value: "news_style", label: "Simplified news" },
  { value: "culture", label: "Cultural piece" },
  { value: "science_tech", label: "Science & tech" },
  { value: "personal", label: "Personal narrative" },
  { value: "fiction", label: "Fictional story" },
];

export const ContentGeneratorModal: React.FC<ContentGeneratorModalProps> = ({
  open,
  onClose,
  defaultLevel,
  recycleWords,
  weakGrammar,
  onCreated,
  onError,
}) => {
  const [level, setLevel] = useState<CefrLevel>(defaultLevel);
  const [topic, setTopic] = useState<string>(GERMAN_TOPIC_OPTIONS[1]);
  const [customTopic, setCustomTopic] = useState("");
  const [format, setFormat] = useState<ContentType>("dialogue");
  const [length, setLength] = useState<"short" | "medium" | "long">("medium");
  const [characterCount, setCharacterCount] = useState(2);
  const [vocabComplexity, setVocabComplexity] = useState<"simple" | "balanced" | "rich">("balanced");
  const [grammarComplexity, setGrammarComplexity] = useState<"simple" | "balanced" | "challenging">("balanced");
  const [readingTime, setReadingTime] = useState(4);
  const [useRecycling, setUseRecycling] = useState(true);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const chosenTopic = customTopic.trim() || topic;
      const res = await generateContentApi({
        level,
        topic: chosenTopic,
        format,
        length,
        characterCount,
        vocabComplexity,
        grammarComplexity,
        readingTime,
        recycleWords: useRecycling ? recycleWords : [],
        targetGrammar: weakGrammar.slice(0, 2),
      });

      const raw = res.content as {
        title?: string;
        summaryEn?: string;
        contentType?: ContentType;
        speakers?: Array<{ id: string; name: string; role: string }>;
        sentences?: Array<{ id: string; speakerId?: string; german: string; english: string; grammarNote?: string }>;
        keyVocabulary?: ContentItem["keyVocabulary"];
        grammarTargets?: string[];
        comprehensionQuestions?: ContentItem["comprehensionQuestions"];
        simplificationGuidance?: string;
      };

      const item: ContentItem = {
        id: `gen-${Date.now()}`,
        languageCode: "de",
        title: raw.title || chosenTopic,
        summaryEn: raw.summaryEn || `Custom ${level} German ${format.replace("_", " ")}.`,
        level,
        contentType: raw.contentType || format,
        topic: chosenTopic,
        readingMinutes: readingTime,
        speakers:
          Array.isArray(raw.speakers) && raw.speakers.length > 0
            ? raw.speakers
            : [{ id: "narrator", name: "Erzähler", role: "Narration" }],
        sentences: (raw.sentences || []).map((s, i) => ({
          id: s.id || `sent-${i + 1}`,
          speakerId: s.speakerId || undefined,
          german: s.german,
          english: s.english,
          grammarNote: s.grammarNote || undefined,
        })),
        keyVocabulary: Array.isArray(raw.keyVocabulary) ? raw.keyVocabulary : [],
        grammarTargets: Array.isArray(raw.grammarTargets) ? raw.grammarTargets : [],
        comprehensionQuestions: (raw.comprehensionQuestions || []).map((q, i) => ({
          id: q.id || `q-${i + 1}`,
          type: (q.type || "multiple_choice") as ContentItem["comprehensionQuestions"][number]["type"],
          skill: q.skill === "listening" ? "listening" : "reading",
          question: q.question,
          options: Array.isArray(q.options) ? q.options : [],
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          referenceSentenceId: q.referenceSentenceId,
        })),
        simplificationGuidance: raw.simplificationGuidance || "",
        source: "generated",
        audioDeferred: true,
        completed: false,
        listened: false,
        bookmarkedSentenceIds: [],
        createdAt: new Date().toISOString(),
        complexity: res.validation,
      };

      onCreated(item, res.usage.totalTokens, res.cached);
      onClose();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not generate new German content.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#162B49]/35 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gen-modal-title"
    >
      <div className="bg-white border border-[#E5E7EB] w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5E7EB]">
          <div>
            <h2 id="gen-modal-title" className="font-editorial text-2xl text-[#162B49]">
              Create comprehensible input
            </h2>
            <p className="text-sm text-[#525B68] mt-1">
              Tailored natural German slightly ahead of your current comfort zone (i+1).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#525B68] hover:text-[#162B49] rounded-md"
            aria-label="Close generator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* CEFR Level */}
          <div>
            <label className="block text-xs font-medium text-[#525B68] mb-2">
              Target CEFR level
            </label>
            <div className="grid grid-cols-6 gap-1.5 bg-[#F3F2EE] p-1 rounded-lg">
              {(["A1", "A2", "B1", "B2", "C1", "C2"] as CefrLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`py-2 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap ${
                    level === lvl
                      ? "bg-white text-[#162B49] shadow-sm"
                      : "text-[#525B68] hover:text-[#162B49]"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Topic */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="topic-select" className="block text-xs font-medium text-[#525B68] mb-1.5">
                Topic
              </label>
              <select
                id="topic-select"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#1F2937]"
              >
                {GERMAN_TOPIC_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="custom-topic" className="block text-xs font-medium text-[#525B68] mb-1.5">
                Or custom topic (optional)
              </label>
              <input
                id="custom-topic"
                type="text"
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="e.g., Opening a bank account in Munich"
                className="w-full px-3 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#1F2937]"
              />
            </div>
          </div>

          {/* Format & Length */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="format-select" className="block text-xs font-medium text-[#525B68] mb-1.5">
                Content format
              </label>
              <select
                id="format-select"
                value={format}
                onChange={(e) => setFormat(e.target.value as ContentType)}
                className="w-full px-3 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#1F2937]"
              >
                {FORMAT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525B68] mb-1.5">
                Length
              </label>
              <div className="grid grid-cols-3 gap-1 bg-[#F3F2EE] p-1 rounded-lg">
                {(["short", "medium", "long"] as const).map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => {
                      setLength(len);
                      setReadingTime(len === "short" ? 3 : len === "long" ? 7 : 4);
                    }}
                    className={`py-2 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                      length === len
                        ? "bg-white text-[#162B49] shadow-sm"
                        : "text-[#525B68] hover:text-[#162B49]"
                    }`}
                  >
                    {len}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Complexity & Characters */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="char-count" className="block text-xs font-medium text-[#525B68] mb-1.5">
                Characters
              </label>
              <select
                id="char-count"
                value={characterCount}
                onChange={(e) => setCharacterCount(Number(e.target.value))}
                className="w-full px-3 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#1F2937]"
              >
                <option value={1}>1 (Narrator)</option>
                <option value={2}>2 speakers</option>
                <option value={3}>3 speakers</option>
                <option value={4}>4 speakers</option>
              </select>
            </div>
            <div>
              <label htmlFor="vocab-comp" className="block text-xs font-medium text-[#525B68] mb-1.5">
                Vocabulary
              </label>
              <select
                id="vocab-comp"
                value={vocabComplexity}
                onChange={(e) => setVocabComplexity(e.target.value as "simple" | "balanced" | "rich")}
                className="w-full px-3 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#1F2937]"
              >
                <option value="simple">Familiar & clear</option>
                <option value="balanced">Balanced i+1</option>
                <option value="rich">Rich & idiomatic</option>
              </select>
            </div>
            <div>
              <label htmlFor="gram-comp" className="block text-xs font-medium text-[#525B68] mb-1.5">
                Grammar
              </label>
              <select
                id="gram-comp"
                value={grammarComplexity}
                onChange={(e) => setGrammarComplexity(e.target.value as "simple" | "balanced" | "challenging")}
                className="w-full px-3 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#1F2937]"
              >
                <option value="simple">Simple clauses</option>
                <option value="balanced">Natural mix</option>
                <option value="challenging">Challenging i+1</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E5E7EB] flex items-start gap-3">
            <input
              id="recycle-vocab"
              type="checkbox"
              checked={useRecycling}
              onChange={(e) => setUseRecycling(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#1E7F7A]"
            />
            <label htmlFor="recycle-vocab" className="text-sm text-[#1F2937]">
              Recycle vocabulary you are learning
              <span className="block text-xs text-[#525B68] mt-0.5">
                {recycleWords.length > 0
                  ? `Will naturally include words like: ${recycleWords.slice(0, 5).join(", ")}`
                  : "Save words while reading to automatically recycle them into future stories."}
              </span>
            </label>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#E5E7EB]">
            <p className="text-xs text-[#525B68]">
              Newly generated stories are saved text-only so no server TTS tokens are spent. You can still play them anytime with your browser voice.
            </p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#525B68] font-mono tabular-nums">
                Est. ~{readingTime} min read
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="px-4 py-2 text-sm text-[#525B68] hover:text-[#162B49] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? "Writing German text..." : "Generate content"}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
