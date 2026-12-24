import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Flag,
  Headphones,
  Loader2,
  Play,
  Square,
  Volume2,
  X,
} from "lucide-react";
import {
  CefrLevel,
  ComprehensionQuestion,
  ContentItem,
  SentenceItem,
  VocabularyItem,
  WordExplanation,
} from "../types";
import {
  isWordToken,
  normalizeGermanWord,
  playSentenceSequence,
  speakSingleSentence,
  stopAllSpeech,
  tokenizeGermanSentence,
} from "../lib/audio";
import { explainWordApi, rewriteContentApi } from "../lib/api";
import { STARTER_WORD_GLOSSARY } from "../data/starterContent";
import { CORE_LEXICON } from "../data/coreVocabularyPack";
import { formatContentTypeLabel, stepCefrLevel } from "../lib/initialState";
import { EditorialImage } from "../components/EditorialImage";
import { ComprehensionQuiz } from "../components/ComprehensionQuiz";

interface ReadingPageProps {
  content: ContentItem;
  vocabulary: VocabularyItem[];
  wordCache: Record<string, WordExplanation>;
  englishHintMode: "hidden" | "on_demand" | "assisted";
  playbackRate: number;
  onBack: () => void;
  onOpenListening: () => void;
  onCacheWord: (cacheKey: string, explanation: WordExplanation) => void;
  onSaveWord: (exp: WordExplanation, source: ContentItem) => void;
  onToggleBookmark: (contentId: string, sentenceId: string) => void;
  onMarkComplete: (contentId: string, minutes: number) => void;
  onUpdateAdaptedContent: (updated: ContentItem, tokens: number, cached: boolean) => void;
  onReportIssue: (contentId: string, reason: string, note: string) => void;
  onQuizAttempt: (payload: {
    question: ComprehensionQuestion;
    isCorrect: boolean;
    score: number;
    userAnswer: string;
    referenceSentence?: string;
    note?: string;
  }) => void;
  onTokensUsed: (category: "explanations" | "exercises" | "content", tokens: number, cached: boolean) => void;
  onAudioState: (playing: boolean, title?: string) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

export const ReadingPage: React.FC<ReadingPageProps> = ({
  content,
  vocabulary,
  wordCache,
  englishHintMode,
  playbackRate,
  onBack,
  onOpenListening,
  onCacheWord,
  onSaveWord,
  onToggleBookmark,
  onMarkComplete,
  onUpdateAdaptedContent,
  onReportIssue,
  onQuizAttempt,
  onTokensUsed,
  onAudioState,
  onNotify,
  onError,
}) => {
  const [selectedToken, setSelectedToken] = useState<{ word: string; sentence: SentenceItem } | null>(null);
  const [explanation, setExplanation] = useState<WordExplanation | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [revealedTranslations, setRevealedTranslations] = useState<Record<string, boolean>>({});
  const [showAllTranslations, setShowAllTranslations] = useState(englishHintMode === "assisted");
  const [playingSentenceId, setPlayingSentenceId] = useState<string | null>(null);
  const [isStoryPlaying, setIsStoryPlaying] = useState(false);
  const [adapting, setAdapting] = useState<null | -1 | 1>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Unnatural phrasing");
  const [reportNote, setReportNote] = useState("");
  const [showGrammarNotes, setShowGrammarNotes] = useState(true);

  const savedLookup = useMemo(() => {
    const map = new Map<string, VocabularyItem>();
    vocabulary.forEach((v) => {
      map.set(normalizeGermanWord(v.word), v);
      map.set(normalizeGermanWord(v.lemma), v);
    });
    return map;
  }, [vocabulary]);

  const keyVocabLookup = useMemo(() => {
    const map = new Map<string, WordExplanation>();
    content.keyVocabulary.forEach((kv) => {
      const entry: WordExplanation = {
        word: kv.word,
        lemma: kv.lemma,
        article: kv.article,
        plural: kv.plural,
        conjugation: kv.conjugation,
        partOfSpeech: kv.partOfSpeech,
        english: kv.english,
        contextualMeaning: kv.contextualMeaning,
        caseAndOrder: kv.caseAndOrder,
        exampleSentence: kv.exampleSentence,
      };
      map.set(normalizeGermanWord(kv.word), entry);
      map.set(normalizeGermanWord(kv.lemma), entry);
    });
    return map;
  }, [content.keyVocabulary]);

  const speakerMap = useMemo(() => {
    const map = new Map<string, string>();
    content.speakers.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [content.speakers]);

  const speakerIds = useMemo(() => content.speakers.map((s) => s.id), [content.speakers]);

  const coreLexiconLookup = useMemo(() => {
    const map = new Map<string, WordExplanation>();
    CORE_LEXICON.forEach((entry) => {
      const key = normalizeGermanWord(entry.lemma);
      if (!map.has(key)) {
        map.set(key, {
          word: entry.lemma,
          lemma: entry.lemma,
          article: entry.article || "",
          plural: entry.plural || "",
          partOfSpeech: entry.pos,
          english: entry.english,
          contextualMeaning: `Core ${entry.level} vocabulary (${entry.category}).`,
          exampleSentence: entry.example,
          cached: true,
        });
      }
    });
    return map;
  }, []);

  const handleWordClick = async (rawWord: string, sentence: SentenceItem) => {
    const norm = normalizeGermanWord(rawWord);
    if (!norm) return;
    setSelectedToken({ word: rawWord, sentence });

    // 1. Check story's curated key vocabulary (0 tokens)
    const fromStory = keyVocabLookup.get(norm);
    if (fromStory) {
      setExplanation({ ...fromStory, cached: true });
      return;
    }

    // 2. Check persistent word cache (0 tokens)
    const cacheKey = `${norm}::${sentence.id}`;
    if (wordCache[cacheKey]) {
      setExplanation({ ...wordCache[cacheKey], cached: true });
      return;
    }
    if (wordCache[norm]) {
      setExplanation({ ...wordCache[norm], cached: true });
      return;
    }

    // 3. Check zero-token starter glossary & core lexicon bank
    if (STARTER_WORD_GLOSSARY[norm]) {
      setExplanation({ ...STARTER_WORD_GLOSSARY[norm], cached: true });
      return;
    }
    const fromCore = coreLexiconLookup.get(norm);
    if (fromCore) {
      setExplanation({ ...fromCore, cached: true });
      return;
    }

    // 4. Call server AI provider for contextual meaning
    setExplanation(null);
    setExplaining(true);
    try {
      const res = await explainWordApi({
        word: rawWord,
        sentence: sentence.german,
        level: content.level,
      });
      const exp = { ...res.explanation, cached: res.cached };
      setExplanation(exp);
      onCacheWord(cacheKey, exp);
      onTokensUsed("explanations", res.usage.totalTokens, res.cached);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not explain this word.");
    } finally {
      setExplaining(false);
    }
  };

  const handlePlaySentence = (sentence: SentenceItem) => {
    if (playingSentenceId === sentence.id) {
      stopAllSpeech();
      setPlayingSentenceId(null);
      setIsStoryPlaying(false);
      onAudioState(false);
      return;
    }
    const speakerIdx = sentence.speakerId ? Math.max(0, speakerIds.indexOf(sentence.speakerId)) : 0;
    setIsStoryPlaying(false);
    setPlayingSentenceId(sentence.id);
    onAudioState(true, content.title);
    speakSingleSentence(sentence.german, {
      rate: playbackRate,
      speakerIndex: speakerIdx,
      onEnd: () => {
        setPlayingSentenceId(null);
        onAudioState(false);
      },
      onError: () => {
        setPlayingSentenceId(null);
        onAudioState(false);
      },
    });
  };

  const handlePlayStory = () => {
    if (isStoryPlaying) {
      stopAllSpeech();
      setIsStoryPlaying(false);
      setPlayingSentenceId(null);
      onAudioState(false);
      return;
    }
    setIsStoryPlaying(true);
    onAudioState(true, content.title);
    playSentenceSequence(content.sentences, 0, speakerIds, {
      rate: playbackRate,
      onSentenceStart: (_idx, s) => setPlayingSentenceId(s.id),
      onComplete: () => {
        setIsStoryPlaying(false);
        setPlayingSentenceId(null);
        onAudioState(false);
      },
    });
  };

  const handleAdaptLevel = async (delta: -1 | 1) => {
    const targetLevel: CefrLevel = stepCefrLevel(content.level, delta);
    if (targetLevel === content.level) {
      onNotify(`Already at ${content.level}.`);
      return;
    }
    setAdapting(delta);
    try {
      const res = await rewriteContentApi({
        title: content.title,
        currentLevel: content.level,
        targetLevel,
        sentences: content.sentences.map((s) => ({
          id: s.id,
          speakerId: s.speakerId,
          german: s.german,
        })),
      });
      const updated: ContentItem = {
        ...content,
        id: `${content.id}-${targetLevel.toLowerCase()}`,
        title: res.adapted.title || content.title,
        level: targetLevel,
        sentences: res.adapted.sentences,
        simplificationGuidance: res.adapted.simplificationGuidance || content.simplificationGuidance,
        source: "generated",
        audioDeferred: true,
        completed: false,
        complexity: res.validation,
        createdAt: new Date().toISOString(),
      };
      onUpdateAdaptedContent(updated, res.usage.totalTokens, res.cached);
      onNotify(`Adapted to CEFR ${targetLevel} preserving core meaning.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not adapt level.");
    } finally {
      setAdapting(null);
    }
  };

  const isSaved = (exp: WordExplanation | null) => {
    if (!exp) return false;
    return savedLookup.has(normalizeGermanWord(exp.lemma)) || savedLookup.has(normalizeGermanWord(exp.word));
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    onReportIssue(content.id, reportReason, reportNote);
    setReportOpen(false);
    setReportNote("");
    onNotify("Issue noted locally. Thank you for helping improve quality.");
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-6 lg:py-8">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#E5E7EB]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm text-[#525B68] hover:text-[#162B49]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to library
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={adapting !== null || content.level === "A1"}
            onClick={() => handleAdaptLevel(-1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#162B49] bg-white border border-[#E5E7EB] hover:bg-[#F3F2EE] rounded-lg disabled:opacity-40 whitespace-nowrap"
          >
            {adapting === -1 ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ChevronDown className="w-3.5 h-3.5" />}
            Easier
          </button>
          <button
            type="button"
            disabled={adapting !== null || content.level === "C2"}
            onClick={() => handleAdaptLevel(1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#162B49] bg-white border border-[#E5E7EB] hover:bg-[#F3F2EE] rounded-lg disabled:opacity-40 whitespace-nowrap"
          >
            {adapting === 1 ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ChevronUp className="w-3.5 h-3.5" />}
            Harder
          </button>
          <button
            type="button"
            onClick={handlePlayStory}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap"
          >
            {isStoryPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isStoryPlaying ? "Stop audio" : "Read aloud"}
          </button>
          <button
            type="button"
            onClick={onOpenListening}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#162B49] border border-[#E5E7EB] hover:bg-[#F3F2EE] rounded-lg whitespace-nowrap"
          >
            <Headphones className="w-3.5 h-3.5 text-[#1E7F7A]" />
            Listen-only
          </button>
        </div>
      </div>

      {/* Main Split Reading Stage + Optional Context Inspector */}
      <div className="mt-8 grid lg:grid-cols-12 gap-8 items-start">
        <article className="lg:col-span-8 space-y-8 min-w-0">
          {/* Header */}
          <header className="space-y-4">
            <div className="text-xs text-[#525B68] flex flex-wrap items-center gap-2">
              <span className="font-mono font-medium text-[#162B49]">{content.level}</span>
              <span aria-hidden="true">·</span>
              <span>{formatContentTypeLabel(content.contentType)}</span>
              <span aria-hidden="true">·</span>
              <span>{content.topic}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{content.readingMinutes} min read</span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#162B49] leading-tight">
              {content.title}
            </h1>
            <p className="text-sm text-[#525B68] max-w-2xl leading-relaxed">
              {content.summaryEn}
            </p>

            {content.imageUrl && (
              <EditorialImage
                src={content.imageUrl}
                alt={content.title}
                level={content.level}
                topic={content.topic}
                className="w-full aspect-[16/9] rounded-xl border border-[#E5E7EB]"
              />
            )}

            {/* Quiet Reading Controls */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-[#525B68]">
              <span>Click any German word for contextual meaning</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setShowAllTranslations((v) => !v)}
                className="font-medium text-[#3B5B7E] hover:text-[#162B49] underline underline-offset-4"
              >
                {showAllTranslations ? "Hide English support" : "Show English support"}
              </button>
              <button
                type="button"
                onClick={() => setShowGrammarNotes((v) => !v)}
                className="font-medium text-[#3B5B7E] hover:text-[#162B49] underline underline-offset-4"
              >
                {showGrammarNotes ? "Hide grammar hints" : "Show grammar hints"}
              </button>
              {content.audioDeferred && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Text-only generated story (browser voice on click)</span>
                </>
              )}
            </div>
          </header>

          {/* Interactive German Text */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl px-5 sm:px-9 py-7 sm:py-9 space-y-5">
            {content.sentences.map((sentence) => {
              const tokens = tokenizeGermanSentence(sentence.german);
              const speakerName = sentence.speakerId ? speakerMap.get(sentence.speakerId) : undefined;
              const isPlaying = playingSentenceId === sentence.id;
              const bookmarked = content.bookmarkedSentenceIds.includes(sentence.id);
              const showEn = showAllTranslations || revealedTranslations[sentence.id];

              return (
                <div
                  key={sentence.id}
                  className={`group rounded-lg px-3 py-2.5 -mx-3 transition-colors ${
                    isPlaying ? "bg-[#EBF5F4]" : "hover:bg-[#FAF9F6]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="reading-measure flex-1">
                      {speakerName && content.speakers.length > 1 && (
                        <span className="block text-xs font-medium text-[#3B5B7E] mb-1">
                          {speakerName}
                        </span>
                      )}
                      <p className="text-[17px] sm:text-[18px] leading-[1.78] text-[#1F2937]">
                        {tokens.map((tok, i) => {
                          if (!isWordToken(tok)) {
                            return <React.Fragment key={i}>{tok}</React.Fragment>;
                          }
                          const norm = normalizeGermanWord(tok);
                          const saved = savedLookup.has(norm);
                          const isKeyUnfamiliar = keyVocabLookup.has(norm) && !saved;
                          const needsReview = saved && savedLookup.get(norm)?.status === "needs_revision";
                          const isSelected =
                            selectedToken?.sentence.id === sentence.id &&
                            normalizeGermanWord(selectedToken.word) === norm;

                          return (
                            <span
                              key={i}
                              role="button"
                              tabIndex={0}
                              onClick={() => handleWordClick(tok, sentence)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  handleWordClick(tok, sentence);
                                }
                              }}
                              className={`word-token px-0.5 ${
                                isSelected
                                  ? "word-token-selected font-medium"
                                  : needsReview
                                  ? "word-token-review"
                                  : isKeyUnfamiliar
                                  ? "word-token-unfamiliar"
                                  : ""
                              }`}
                            >
                              {tok}
                            </span>
                          );
                        })}
                      </p>

                      {showEn && (
                        <p className="mt-1.5 text-sm text-[#525B68] leading-relaxed">
                          {sentence.english}
                        </p>
                      )}

                      {showGrammarNotes && sentence.grammarNote && (
                        <p className="mt-1.5 text-xs text-[#1E7F7A]">
                          Context note: {sentence.grammarNote}
                        </p>
                      )}
                    </div>

                    {/* Sentence Actions */}
                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handlePlaySentence(sentence)}
                        className={`p-1.5 rounded-md transition-colors ${
                          isPlaying
                            ? "text-[#1E7F7A] bg-white"
                            : "text-[#6B7280] hover:text-[#162B49] hover:bg-[#ECEBE6]"
                        }`}
                        aria-label={`Replay sentence: ${sentence.german}`}
                        title="Replay sentence"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedTranslations((prev) => ({
                            ...prev,
                            [sentence.id]: !prev[sentence.id],
                          }))
                        }
                        className="px-1.5 py-1 text-[11px] font-mono text-[#6B7280] hover:text-[#162B49] rounded-md"
                        title="Toggle English translation"
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(content.id, sentence.id)}
                        className={`p-1.5 rounded-md ${
                          bookmarked ? "text-[#1E7F7A]" : "text-[#6B7280] hover:text-[#162B49]"
                        }`}
                        aria-label="Bookmark sentence"
                        title="Bookmark sentence"
                      >
                        {bookmarked ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Complexity & Completion Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-y border-[#E5E7EB]">
            <div className="text-xs text-[#525B68] space-y-1">
              {content.simplificationGuidance && <p>{content.simplificationGuidance}</p>}
              {content.complexity && (
                <p className="font-mono tabular-nums">
                  Validated ~{content.complexity.estimatedLevel} · {content.complexity.wordCount} words · Avg {content.complexity.avgSentenceLength} words/sentence
                </p>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setReportOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs text-[#525B68] hover:text-[#162B49]"
              >
                <Flag className="w-3.5 h-3.5" />
                Report issue
              </button>
              <button
                type="button"
                onClick={() => onMarkComplete(content.id, content.readingMinutes)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  content.completed
                    ? "bg-[#EBF5F4] text-[#1E7F7A] border border-[#B9DDD9]"
                    : "bg-[#162B49] text-white hover:bg-[#1E3A63]"
                }`}
              >
                <Check className="w-4 h-4" />
                {content.completed ? "Completed" : "Mark as read"}
              </button>
            </div>
          </div>

          {reportOpen && (
            <form onSubmit={handleSubmitReport} className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#162B49]">Flag incorrect or unnatural phrasing</h3>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg bg-white"
              >
                <option>Unnatural phrasing</option>
                <option>Grammar or gender error</option>
                <option>Difficulty mismatch</option>
                <option>Translation mismatch</option>
              </select>
              <textarea
                rows={2}
                value={reportNote}
                onChange={(e) => setReportNote(e.target.value)}
                placeholder="Optional note on which sentence looked off..."
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg"
              />
              <div className="flex items-center gap-2">
                <button type="submit" className="px-4 py-1.5 text-xs font-medium text-white bg-[#162B49] rounded-lg">
                  Submit note
                </button>
                <button type="button" onClick={() => setReportOpen(false)} className="px-3 py-1.5 text-xs text-[#525B68]">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Comprehension Testing */}
          <ComprehensionQuiz
            questions={content.comprehensionQuestions}
            sentences={content.sentences}
            level={content.level}
            skillContext="reading"
            onAttempt={onQuizAttempt}
            onTokensUsed={(t, cached) => onTokensUsed("exercises", t, cached)}
            onError={onError}
          />
        </article>

        {/* Right Context Inspector Panel (sticky on desktop) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-8 space-y-5">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <h2 className="text-sm font-semibold text-[#162B49]">Context inspector</h2>
              {selectedToken && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedToken(null);
                    setExplanation(null);
                  }}
                  className="text-[#6B7280] hover:text-[#162B49]"
                  aria-label="Clear word selection"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {!selectedToken && (
              <div className="py-6 text-sm text-[#525B68] space-y-3">
                <p>Select any word in the German text to inspect its contextual meaning, gender, plural, verb forms, and grammar role.</p>
                <p className="text-xs text-[#6B7280]">
                  Dotted teal underlines mark story vocabulary not yet saved; amber marks words needing revision.
                </p>
              </div>
            )}

            {selectedToken && explaining && (
              <div className="py-8 flex items-center gap-3 text-sm text-[#525B68]">
                <Loader2 className="w-4 h-4 animate-spin text-[#1E7F7A]" />
                <span>Inspecting “{selectedToken.word}” in context...</span>
              </div>
            )}

            {selectedToken && explanation && !explaining && (
              <div className="pt-4 space-y-4">
                <div>
                  <div className="text-xs text-[#525B68] flex items-center gap-1.5">
                    <span>{explanation.partOfSpeech}</span>
                    {explanation.cached && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1E7F7A]">Instant cache</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-editorial text-2xl text-[#162B49] mt-1">
                    {explanation.article ? `${explanation.article} ` : ""}
                    {explanation.lemma}
                  </h3>
                  <p className="text-base font-medium text-[#1E7F7A] mt-0.5">
                    {explanation.english}
                  </p>
                </div>

                {(explanation.plural || explanation.conjugation) && (
                  <div className="text-xs text-[#525B68] space-y-1 pt-2 border-t border-[#F0EFEA]">
                    {explanation.plural && (
                      <div>
                        Plural: <span className="font-medium text-[#1F2937]">{explanation.plural}</span>
                      </div>
                    )}
                    {explanation.conjugation && (
                      <div>
                        Forms: <span className="font-medium text-[#1F2937]">{explanation.conjugation}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="text-sm text-[#1F2937] leading-relaxed">
                  <div className="text-xs text-[#525B68] mb-1">In this sentence</div>
                  {explanation.contextualMeaning}
                </div>

                {explanation.caseAndOrder && (
                  <div className="text-xs text-[#3B5B7E] leading-relaxed bg-[#F3F2EE] p-3 rounded-lg">
                    {explanation.caseAndOrder}
                  </div>
                )}

                <div className="text-xs text-[#525B68] pt-2 border-t border-[#F0EFEA]">
                  <div className="mb-1">Example</div>
                  <p className="text-sm text-[#1F2937] leading-snug">“{explanation.exampleSentence}”</p>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={isSaved(explanation)}
                    onClick={() => onSaveWord(explanation, content)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                      isSaved(explanation)
                        ? "bg-[#EBF5F4] text-[#1E7F7A] border border-[#B9DDD9]"
                        : "bg-[#162B49] text-white hover:bg-[#1E3A63]"
                    }`}
                  >
                    {isSaved(explanation) ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    {isSaved(explanation) ? "Saved" : "Save word"}
                  </button>
                  <button
                    type="button"
                    onClick={() => speakSingleSentence(explanation.article ? `${explanation.article} ${explanation.lemma}` : explanation.lemma, { rate: 0.9 })}
                    className="p-2 border border-[#E5E7EB] rounded-lg hover:bg-[#F3F2EE] text-[#162B49]"
                    aria-label="Pronounce word"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Key Vocabulary List for This Text */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#162B49] pb-3 border-b border-[#E5E7EB]">
              Key vocabulary ({content.keyVocabulary.length})
            </h3>
            <ul className="divide-y divide-[#F0EFEA] mt-1">
              {content.keyVocabulary.map((kv) => {
                const alreadySaved = savedLookup.has(normalizeGermanWord(kv.lemma));
                return (
                  <li key={kv.lemma} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const sentence = content.sentences.find((s) => s.german.includes(kv.word)) || content.sentences[0];
                        handleWordClick(kv.word, sentence);
                      }}
                      className="text-left min-w-0"
                    >
                      <div className="text-sm font-medium text-[#162B49] truncate">
                        {kv.article ? `${kv.article} ` : ""}{kv.lemma}
                      </div>
                      <div className="text-xs text-[#525B68] truncate">{kv.english}</div>
                    </button>
                    <button
                      type="button"
                      disabled={alreadySaved}
                      onClick={() =>
                        onSaveWord(
                          {
                            word: kv.word,
                            lemma: kv.lemma,
                            article: kv.article,
                            plural: kv.plural,
                            conjugation: kv.conjugation,
                            partOfSpeech: kv.partOfSpeech,
                            english: kv.english,
                            contextualMeaning: kv.contextualMeaning,
                            caseAndOrder: kv.caseAndOrder,
                            exampleSentence: kv.exampleSentence,
                          },
                          content
                        )
                      }
                      className={`text-xs font-medium shrink-0 ${
                        alreadySaved ? "text-[#1E7F7A]" : "text-[#3B5B7E] hover:text-[#162B49]"
                      }`}
                    >
                      {alreadySaved ? "Saved" : "Save"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
