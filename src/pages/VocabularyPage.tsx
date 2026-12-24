import React, { useMemo, useState } from "react";
import { Plus, Search, Volume2, RotateCcw, Trash2, Check } from "lucide-react";
import { CefrLevel, ReviewSchedule, VocabStatus, VocabularyItem } from "../types";
import { formatIntervalLabel, isDueNow, Sm2Rating, statusLabel } from "../lib/sm2";
import { normalizeGermanWord, speakSingleSentence } from "../lib/audio";
import { CORE_LEXICON, CORE_LEXICON_CATEGORIES } from "../data/coreVocabularyPack";

interface VocabularyPageProps {
  vocabulary: VocabularyItem[];
  schedules: Record<string, ReviewSchedule>;
  onReview: (vocabId: string, rating: Sm2Rating) => void;
  onAddManual: (item: {
    lemma: string;
    article: string;
    plural: string;
    partOfSpeech: string;
    english: string;
    exampleSentence: string;
  }) => void;
  onAddBatch?: (
    items: Array<{
      lemma: string;
      article: string;
      plural: string;
      partOfSpeech: string;
      english: string;
      exampleSentence: string;
    }>
  ) => void;
  onDelete: (vocabId: string) => void;
  onOpenSourceContent: (contentId: string) => void;
}

export const VocabularyPage: React.FC<VocabularyPageProps> = ({
  vocabulary,
  schedules,
  onReview,
  onAddManual,
  onAddBatch,
  onDelete,
  onOpenSourceContent,
}) => {
  const [section, setSection] = useState<"notebook" | "lexicon">("notebook");
  const [filter, setFilter] = useState<"ALL" | "DUE" | VocabStatus>("ALL");
  const [query, setQuery] = useState("");
  const [reviewMode, setReviewMode] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [lexCategory, setLexCategory] = useState<string>("All");
  const [lexLevel, setLexLevel] = useState<"ALL" | CefrLevel>("A1");
  const [lexQuery, setLexQuery] = useState("");

  const [form, setForm] = useState({
    lemma: "",
    article: "",
    plural: "",
    partOfSpeech: "Noun",
    english: "",
    exampleSentence: "",
  });

  const savedSet = useMemo(
    () => new Set(vocabulary.map((v) => normalizeGermanWord(v.lemma))),
    [vocabulary]
  );

  const dueQueue = useMemo(
    () => vocabulary.filter((v) => isDueNow(schedules[v.id])),
    [vocabulary, schedules]
  );

  const filtered = useMemo(() => {
    return vocabulary.filter((v) => {
      if (filter === "DUE" && !isDueNow(schedules[v.id])) return false;
      if (filter !== "ALL" && filter !== "DUE" && v.status !== filter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        if (
          !v.lemma.toLowerCase().includes(q) &&
          !v.english.toLowerCase().includes(q) &&
          !v.word.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [vocabulary, schedules, filter, query]);

  const filteredLexicon = useMemo(() => {
    return CORE_LEXICON.filter((entry) => {
      if (lexLevel !== "ALL" && entry.level !== lexLevel) return false;
      if (lexCategory !== "All" && entry.category !== lexCategory) return false;
      if (lexQuery.trim()) {
        const q = lexQuery.toLowerCase();
        if (
          !entry.lemma.toLowerCase().includes(q) &&
          !entry.english.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [lexLevel, lexCategory, lexQuery]);

  const a1Total = CORE_LEXICON.filter((w) => w.level === "A1").length;
  const a1Saved = CORE_LEXICON.filter(
    (w) => w.level === "A1" && savedSet.has(normalizeGermanWord(w.lemma))
  ).length;

  const activeReviewWord = dueQueue[0];

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.lemma.trim() || !form.english.trim()) return;
    onAddManual(form);
    setForm({ lemma: "", article: "", plural: "", partOfSpeech: "Noun", english: "", exampleSentence: "" });
    setShowAdd(false);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-10 space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6">
        <div>
          <p className="text-sm text-[#525B68]">
            Spaced repetition (SM-2) · A1 core progress:{" "}
            <span className="font-mono tabular-nums text-[#162B49]">
              {a1Saved} / {a1Total}
            </span>
          </p>
          <h1 className="font-editorial text-3xl text-[#162B49] mt-1.5">Vocabulary & core lexicon</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setSection("notebook")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                section === "notebook" ? "bg-white text-[#162B49] shadow-sm" : "text-[#525B68]"
              }`}
            >
              My notebook ({vocabulary.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSection("lexicon");
                setReviewMode(false);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                section === "lexicon" ? "bg-white text-[#162B49] shadow-sm" : "text-[#525B68]"
              }`}
            >
              Core word bank ({CORE_LEXICON.length})
            </button>
          </div>
          {section === "notebook" && dueQueue.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setReviewMode((v) => !v);
                setRevealed(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E7F7A] hover:bg-[#186864] rounded-lg whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {reviewMode ? "Exit review" : `Review (${dueQueue.length})`}
            </button>
          )}
          {section === "notebook" && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#162B49] bg-white border border-[#E5E7EB] hover:bg-[#F3F2EE] rounded-lg whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add word
            </button>
          )}
        </div>
      </header>

      {/* ==================== CORE LEXICON PACK ==================== */}
      {section === "lexicon" && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-editorial text-xl text-[#162B49]">
                Essential A1–B2 German core vocabulary
              </h2>
              <p className="text-sm text-[#525B68] mt-1">
                {CORE_LEXICON.length} curated everyday words (including {a1Total} A1 foundations) organized by theme. Instant pronunciation and saving with zero AI tokens spent.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const toSave = filteredLexicon
                  .filter((entry) => !savedSet.has(normalizeGermanWord(entry.lemma)))
                  .slice(0, 15)
                  .map((entry) => ({
                    lemma: entry.lemma,
                    article: entry.article || "",
                    plural: entry.plural || "",
                    partOfSpeech: entry.pos,
                    english: entry.english,
                    exampleSentence: entry.example,
                  }));
                if (toSave.length === 0) return;
                if (onAddBatch) {
                  onAddBatch(toSave);
                } else {
                  toSave.forEach((item) => onAddManual(item));
                }
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg whitespace-nowrap shrink-0"
            >
              Save next 15 words
            </button>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg">
                {(["ALL", "A1", "A2", "B1", "B2"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLexLevel(lvl)}
                    className={`px-2.5 py-1.5 text-xs font-mono rounded-md ${
                      lexLevel === lvl ? "bg-white text-[#162B49] shadow-sm font-medium" : "text-[#525B68]"
                    }`}
                  >
                    {lvl === "ALL" ? "All" : lvl}
                  </button>
                ))}
              </div>
              <select
                aria-label="Filter core vocabulary by theme"
                value={lexCategory}
                onChange={(e) => setLexCategory(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg"
              >
                <option value="All">All themes</option>
                {CORE_LEXICON_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lexQuery}
                onChange={(e) => setLexQuery(e.target.value)}
                placeholder="Search German or English..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg"
              />
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-xs font-medium text-[#525B68]">
                  <th className="py-3 px-5">Word</th>
                  <th className="py-3 px-4">Meaning</th>
                  <th className="py-3 px-4">Level & theme</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEA]">
                {filteredLexicon.map((entry) => {
                  const isSaved = savedSet.has(normalizeGermanWord(entry.lemma));
                  return (
                    <tr key={`${entry.lemma}-${entry.english}`} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-5 whitespace-nowrap">
                        <span className="font-medium text-[#162B49]">
                          {entry.article ? `${entry.article} ` : ""}
                          {entry.lemma}
                        </span>
                        <span className="text-xs text-[#6B7280] ml-2">{entry.pos}</span>
                      </td>
                      <td className="py-3 px-4 text-[#1F2937]">{entry.english}</td>
                      <td className="py-3 px-4 text-xs text-[#525B68] whitespace-nowrap">
                        <span className="font-mono text-[#162B49]">{entry.level}</span> · {entry.category}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              speakSingleSentence(
                                entry.article ? `${entry.article} ${entry.lemma}` : entry.lemma,
                                { rate: 0.9 }
                              )
                            }
                            className="p-1.5 text-[#6B7280] hover:text-[#162B49] rounded"
                            aria-label={`Pronounce ${entry.lemma}`}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isSaved}
                            onClick={() =>
                              onAddManual({
                                lemma: entry.lemma,
                                article: entry.article || "",
                                plural: entry.plural || "",
                                partOfSpeech: entry.pos,
                                english: entry.english,
                                exampleSentence: entry.example,
                              })
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md ${
                              isSaved
                                ? "text-[#1E7F7A]"
                                : "text-[#162B49] border border-[#E5E7EB] hover:bg-[#F3F2EE]"
                            }`}
                          >
                            {isSaved && <Check className="w-3.5 h-3.5" />}
                            {isSaved ? "Saved" : "Save"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== MY NOTEBOOK ==================== */}
      {section === "notebook" && (
        <>
          {reviewMode && activeReviewWord && (
            <section className="bg-white border border-[#E5E7EB] rounded-xl p-8 max-w-2xl mx-auto text-center space-y-6">
              <div className="text-xs text-[#525B68] font-mono tabular-nums">
                {dueQueue.length} remaining in queue · {activeReviewWord.partOfSpeech}
              </div>
              <div>
                <h2 className="font-editorial text-4xl text-[#162B49]">
                  {activeReviewWord.article ? `${activeReviewWord.article} ` : ""}
                  {activeReviewWord.lemma}
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    speakSingleSentence(
                      activeReviewWord.article
                        ? `${activeReviewWord.article} ${activeReviewWord.lemma}`
                        : activeReviewWord.lemma,
                      { rate: 0.9 }
                    )
                  }
                  className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#3B5B7E] hover:text-[#162B49]"
                >
                  <Volume2 className="w-4 h-4" />
                  Pronounce
                </button>
              </div>
              {activeReviewWord.exampleSentence && (
                <p className="text-base text-[#525B68] max-w-lg mx-auto leading-relaxed">
                  “{activeReviewWord.exampleSentence}”
                </p>
              )}
              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="px-6 py-2.5 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg"
                >
                  Show meaning
                </button>
              ) : (
                <div className="space-y-6 pt-4 border-t border-[#E5E7EB]">
                  <div>
                    <p className="text-xl font-medium text-[#1E7F7A]">{activeReviewWord.english}</p>
                    {activeReviewWord.plural && (
                      <p className="text-xs text-[#525B68] mt-1">Plural: {activeReviewWord.plural}</p>
                    )}
                    <p className="text-sm text-[#525B68] mt-2">{activeReviewWord.contextualMeaning}</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { rating: "again", label: "Again", sub: "10 min", color: "border-[#E5B8B8] text-[#A62626] hover:bg-[#FDF2F2]" },
                        { rating: "hard", label: "Hard", sub: "Soon", color: "border-[#E8D2B5] text-[#9A5B13] hover:bg-[#FCF6EE]" },
                        { rating: "good", label: "Good", sub: "Scheduled", color: "border-[#B9DDD9] text-[#1E7F7A] hover:bg-[#EBF5F4]" },
                        { rating: "easy", label: "Easy", sub: "Longer", color: "border-[#CBD5E1] text-[#162B49] hover:bg-[#F3F2EE]" },
                      ] as Array<{ rating: Sm2Rating; label: string; sub: string; color: string }>
                    ).map((btn) => (
                      <button
                        key={btn.rating}
                        type="button"
                        onClick={() => {
                          onReview(activeReviewWord.id, btn.rating);
                          setRevealed(false);
                        }}
                        className={`py-2.5 px-3 rounded-lg border text-sm font-medium transition-colors ${btn.color}`}
                      >
                        <div>{btn.label}</div>
                        <div className="text-[11px] font-normal opacity-80">{btn.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {showAdd && (
            <form onSubmit={handleManualSubmit} className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[#162B49]">Add a German word manually</h2>
              <div className="grid sm:grid-cols-4 gap-3">
                <input type="text" placeholder="Article (der/die/das)" value={form.article} onChange={(e) => setForm({ ...form, article: e.target.value })} className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg" />
                <input type="text" required placeholder="Word / lemma" value={form.lemma} onChange={(e) => setForm({ ...form, lemma: e.target.value })} className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg" />
                <input type="text" placeholder="Plural (optional)" value={form.plural} onChange={(e) => setForm({ ...form, plural: e.target.value })} className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg" />
                <input type="text" required placeholder="English meaning" value={form.english} onChange={(e) => setForm({ ...form, english: e.target.value })} className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg" />
              </div>
              <input type="text" placeholder="Example German sentence (optional)" value={form.exampleSentence} onChange={(e) => setForm({ ...form, exampleSentence: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-lg" />
              <div className="flex items-center gap-2">
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-[#162B49] rounded-lg">Save word</button>
                <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-2 text-sm text-[#525B68]">Cancel</button>
              </div>
            </form>
          )}

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg">
              {(
                [
                  { id: "ALL", label: `All (${vocabulary.length})` },
                  { id: "DUE", label: `Due (${dueQueue.length})` },
                  { id: "new", label: "New" },
                  { id: "recognized", label: "Recognized" },
                  { id: "remembered", label: "Remembered" },
                  { id: "active", label: "Active" },
                  { id: "needs_revision", label: "Needs revision" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    filter === tab.id ? "bg-white text-[#162B49] shadow-sm" : "text-[#525B68] hover:text-[#162B49]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search saved words..." className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg" />
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-x-auto">
            {filtered.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#525B68]">
                No vocabulary items match this filter yet. Open the Core word bank tab to add essential A1–B2 words.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-xs font-medium text-[#525B68]">
                    <th className="py-3 px-5">Word</th>
                    <th className="py-3 px-4">Meaning & context</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Next review</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EFEA] text-sm">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAF9F6] align-top">
                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="font-medium text-[#162B49]">
                          {item.article ? `${item.article} ` : ""}
                          {item.lemma}
                        </div>
                        <div className="text-xs text-[#525B68] mt-0.5">{item.partOfSpeech}</div>
                      </td>
                      <td className="py-4 px-4 min-w-[240px]">
                        <div className="text-[#1F2937] font-medium">{item.english}</div>
                        {item.exampleSentence && (
                          <div className="text-xs text-[#525B68] mt-1">“{item.exampleSentence}”</div>
                        )}
                        {item.sourceContentId && item.sourceTitle && (
                          <button
                            type="button"
                            onClick={() => onOpenSourceContent(item.sourceContentId!)}
                            className="text-[11px] text-[#3B5B7E] hover:text-[#162B49] mt-1 underline underline-offset-2"
                          >
                            Source: {item.sourceTitle}
                          </button>
                        )}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap text-xs">
                        <span className={item.status === "needs_revision" ? "text-[#9A5B13]" : item.status === "active" || item.status === "remembered" ? "text-[#1E7F7A]" : "text-[#525B68]"}>
                          {statusLabel(item.status)}
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap font-mono text-xs tabular-nums text-[#525B68]">
                        {formatIntervalLabel(schedules[item.id])}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => speakSingleSentence(item.article ? `${item.article} ${item.lemma}` : item.lemma, { rate: 0.9 })}
                            className="p-1.5 text-[#525B68] hover:text-[#162B49] rounded-md"
                            aria-label={`Pronounce ${item.lemma}`}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(item.id)}
                            className="p-1.5 text-[#6B7280] hover:text-[#A62626] rounded-md"
                            aria-label={`Delete ${item.lemma}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
};
