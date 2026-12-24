import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, X, Volume2 } from "lucide-react";
import { CefrLevel, GrammarConcept, GrammarExerciseItem } from "../types";
import { generateGrammarExerciseApi } from "../lib/api";
import { speakSingleSentence } from "../lib/audio";

interface GrammarPageProps {
  grammar: GrammarConcept[];
  currentLevel: CefrLevel;
  onSaveExercises: (conceptId: string, exercises: GrammarExerciseItem[]) => void;
  onExerciseAttempt: (conceptId: string, isCorrect: boolean, prompt: string) => void;
  onTokensUsed: (tokens: number, cached: boolean) => void;
  onError: (msg: string) => void;
}

export const GrammarPage: React.FC<GrammarPageProps> = ({
  grammar,
  currentLevel,
  onSaveExercises,
  onExerciseAttempt,
  onTokensUsed,
  onError,
}) => {
  const [catFilter, setCatFilter] = useState<string>("All");
  const [levelFilter, setLevelFilter] = useState<"ALL" | CefrLevel>("ALL");
  const [openChapterId, setOpenChapterId] = useState<string | null>(null);
  const [loadingGen, setLoadingGen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const categories = ["All", "Cases", "Nouns & Pronouns", "Verbs", "Sentence Structure", "Modals & Mood"];

  const orderedGrammar = useMemo(
    () => [...grammar].sort((a, b) => (a.chapterNumber || 99) - (b.chapterNumber || 99)),
    [grammar]
  );

  const filtered = useMemo(
    () =>
      orderedGrammar.filter((g) => {
        if (catFilter !== "All" && g.category !== catFilter) return false;
        if (levelFilter !== "ALL" && g.cefr !== levelFilter) return false;
        return true;
      }),
    [orderedGrammar, catFilter, levelFilter]
  );

  const openChapter = useMemo(
    () => orderedGrammar.find((g) => g.id === openChapterId) || null,
    [orderedGrammar, openChapterId]
  );

  const openIdx = openChapter
    ? orderedGrammar.findIndex((g) => g.id === openChapter.id)
    : -1;
  const prevChapter = openIdx > 0 ? orderedGrammar[openIdx - 1] : null;
  const nextChapter =
    openIdx >= 0 && openIdx < orderedGrammar.length - 1 ? orderedGrammar[openIdx + 1] : null;

  const selectChapter = (id: string | null) => {
    setOpenChapterId(id);
    setAnswers({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleGenerateExercises = async () => {
    if (!openChapter) return;
    setLoadingGen(true);
    try {
      const res = await generateGrammarExerciseApi({
        conceptTitle: `${openChapter.title} (${openChapter.germanTitle})`,
        level: openChapter.cefr || currentLevel,
        examples: openChapter.examples.map((e) => e.sentence),
      });
      onTokensUsed(res.usage.totalTokens, res.cached);
      onSaveExercises(openChapter.id, res.exercises);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not generate targeted practice.");
    } finally {
      setLoadingGen(false);
    }
  };

  const handleAnswer = (ex: GrammarExerciseItem, option: string) => {
    if (!openChapter || answers[ex.id]) return;
    setAnswers((prev) => ({ ...prev, [ex.id]: option }));
    onExerciseAttempt(openChapter.id, option === ex.correctAnswer, ex.prompt);
  };

  // ==================== FULL CHAPTER READER VIEW ====================
  if (openChapter) {
    const chNum = String(openChapter.chapterNumber || openIdx + 1).padStart(2, "0");

    return (
      <div className="max-w-[920px] mx-auto px-5 sm:px-8 py-8 lg:py-10 space-y-8">
        {/* Chapter Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => selectChapter(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#162B49] hover:text-[#1E7F7A]"
          >
            <ArrowLeft className="w-4 h-4" />
            All grammar chapters
          </button>

          <div className="flex items-center gap-4 text-xs text-[#525B68]">
            {prevChapter && (
              <button
                type="button"
                onClick={() => selectChapter(prevChapter.id)}
                className="inline-flex items-center gap-1 hover:text-[#162B49]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Ch. {prevChapter.chapterNumber}
              </button>
            )}
            {nextChapter && (
              <button
                type="button"
                onClick={() => selectChapter(nextChapter.id)}
                className="inline-flex items-center gap-1 hover:text-[#162B49]"
              >
                Ch. {nextChapter.chapterNumber}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Chapter Title & Overview */}
        <article className="space-y-8">
          <header className="space-y-3">
            <div className="text-xs text-[#525B68] flex flex-wrap items-center gap-2">
              <span className="font-mono text-[#162B49] font-medium">Chapter {chNum}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{openChapter.cefr}</span>
              <span aria-hidden="true">·</span>
              <span>{openChapter.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#1E7F7A]">
                {openChapter.understoodScore}% understood
              </span>
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#162B49] leading-tight">
              {openChapter.title}
            </h1>
            <p className="text-base text-[#1E7F7A] font-medium">{openChapter.germanTitle}</p>
            <p className="text-[17px] leading-[1.75] text-[#1F2937] pt-2 max-w-[68ch]">
              {openChapter.chapterOverview || openChapter.summary}
            </p>
          </header>

          {/* Key Pattern Strip */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#525B68]">Core pattern to notice</span>
            <span className="font-mono text-sm font-medium text-[#162B49]">
              {openChapter.quickPattern}
            </span>
          </div>

          {/* Textbook Sections */}
          {openChapter.sections && openChapter.sections.length > 0 && (
            <div className="space-y-6">
              {openChapter.sections.map((sec, idx) => (
                <section
                  key={idx}
                  className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-7 space-y-3"
                >
                  <h2 className="font-editorial text-xl sm:text-2xl text-[#162B49]">
                    {sec.heading}
                  </h2>
                  <p className="text-[15.5px] leading-[1.75] text-[#1F2937] max-w-[68ch]">
                    {sec.body}
                  </p>
                  {sec.points && sec.points.length > 0 && (
                    <ul className="pt-2 space-y-2 text-sm text-[#1F2937]">
                      {sec.points.map((pt, pIdx) => (
                        <li
                          key={pIdx}
                          className="pl-4 relative before:content-['·'] before:absolute before:left-1 before:text-[#1E7F7A] before:font-bold leading-relaxed"
                        >
                          {pt}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          )}

          {/* Reference Tables */}
          {openChapter.tables && openChapter.tables.length > 0 && (
            <div className="space-y-5">
              {openChapter.tables.map((tbl, tIdx) => (
                <section
                  key={tIdx}
                  className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden"
                >
                  <div className="px-6 py-4 border-b border-[#E5E7EB]">
                    <h3 className="font-editorial text-lg text-[#162B49]">{tbl.title}</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#FAF9F6] border-b border-[#E5E7EB] text-xs font-medium text-[#525B68]">
                          {tbl.headers.map((h) => (
                            <th key={h} className="py-3 px-4 whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0EFEA]">
                        {tbl.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-[#FAF9F6]">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`py-3 px-4 whitespace-nowrap ${
                                  cIdx === 0
                                    ? "font-medium text-[#162B49]"
                                    : "font-mono text-xs sm:text-sm text-[#1F2937]"
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* Trigger / Signal Words */}
          {openChapter.triggerWords && openChapter.triggerWords.length > 0 && (
            <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-3">
              <h3 className="font-editorial text-lg text-[#162B49]">Signal & trigger words</h3>
              <p className="text-xs text-[#525B68]">
                Spot these words while reading to recognize this structure immediately:
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-mono text-[#162B49]">
                {openChapter.triggerWords.map((tw) => (
                  <span key={tw}>{tw}</span>
                ))}
              </div>
            </section>
          )}

          {/* Annotated Examples */}
          <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-7 space-y-4">
            <h2 className="font-editorial text-2xl text-[#162B49]">Examples in context</h2>
            <div className="divide-y divide-[#F0EFEA]">
              {openChapter.examples.map((ex, idx) => (
                <div key={idx} className="py-4 first:pt-1 last:pb-1 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-base font-medium text-[#162B49]">“{ex.sentence}”</p>
                    {ex.translation && (
                      <p className="text-sm text-[#525B68]">{ex.translation}</p>
                    )}
                    <p className="text-xs text-[#1E7F7A]">{ex.explanation}</p>
                    {ex.sourceTitle && (
                      <p className="text-[11px] text-[#3B5B7E]">From story: {ex.sourceTitle}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakSingleSentence(ex.sentence, { rate: 0.9 })}
                    className="p-2 text-[#6B7280] hover:text-[#162B49] rounded-md shrink-0"
                    aria-label="Hear example sentence"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Common Mistakes */}
          {openChapter.commonMistakes && openChapter.commonMistakes.length > 0 && (
            <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-7 space-y-4">
              <h2 className="font-editorial text-2xl text-[#162B49]">Common mistakes to avoid</h2>
              <div className="divide-y divide-[#F0EFEA]">
                {openChapter.commonMistakes.map((m, idx) => (
                  <div key={idx} className="py-3.5 first:pt-1 last:pb-1 space-y-1 text-sm">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-[#A62626] line-through">{m.wrong}</span>
                      <span aria-hidden="true">→</span>
                      <span className="text-[#1E7F7A] font-medium">{m.right}</span>
                    </div>
                    <p className="text-xs text-[#525B68]">{m.why}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Built-in Zero-Token Self-Check */}
          {openChapter.builtInChecks && openChapter.builtInChecks.length > 0 && (
            <section className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-7 space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="font-editorial text-2xl text-[#162B49]">Quick self-check</h2>
                <span className="text-xs text-[#525B68]">Instant feedback</span>
              </div>
              <div className="space-y-4">
                {openChapter.builtInChecks.map((ex) => {
                  const picked = answers[ex.id];
                  const isRight = picked === ex.correctAnswer;
                  return (
                    <div key={ex.id} className="border border-[#E5E7EB] rounded-lg p-4 space-y-3">
                      <p className="text-sm font-medium text-[#1F2937]">{ex.prompt}</p>
                      <div className="flex flex-wrap gap-2">
                        {ex.options.map((opt) => {
                          const selectedOpt = picked === opt;
                          let cls = "border-[#E5E7EB] bg-white hover:bg-[#FAF9F6] text-[#1F2937]";
                          if (picked && opt === ex.correctAnswer) {
                            cls = "border-[#1E7F7A] bg-[#EBF5F4] text-[#162B49]";
                          } else if (selectedOpt && !isRight) {
                            cls = "border-[#A62626] bg-[#FDF2F2] text-[#A62626]";
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={Boolean(picked)}
                              onClick={() => handleAnswer(ex, opt)}
                              className={`px-3.5 py-1.5 text-sm rounded-lg border transition-colors ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {picked && (
                        <p className="text-xs text-[#525B68] flex items-start gap-1.5">
                          {isRight ? (
                            <Check className="w-4 h-4 text-[#1E7F7A] shrink-0 mt-0.5" />
                          ) : (
                            <X className="w-4 h-4 text-[#A62626] shrink-0 mt-0.5" />
                          )}
                          <span>{ex.explanation}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Extra AI-Generated Exercises */}
          <section className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#162B49]">Want extra custom practice?</h3>
                <p className="text-xs text-[#525B68]">
                  Generate 3 additional contextual sentences tailored to this chapter.
                </p>
              </div>
              <button
                type="button"
                disabled={loadingGen}
                onClick={handleGenerateExercises}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg disabled:opacity-50"
              >
                {loadingGen && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {openChapter.exercises?.length ? "Generate fresh set" : "Generate 3 exercises"}
              </button>
            </div>

            {openChapter.exercises && openChapter.exercises.length > 0 && (
              <div className="space-y-3">
                {openChapter.exercises.map((ex) => {
                  const picked = answers[ex.id];
                  const isRight = picked === ex.correctAnswer;
                  return (
                    <div key={ex.id} className="bg-white border border-[#E5E7EB] rounded-lg p-4 space-y-3">
                      <p className="text-sm font-medium text-[#1F2937]">{ex.prompt}</p>
                      <div className="flex flex-wrap gap-2">
                        {ex.options.map((opt) => {
                          const selectedOpt = picked === opt;
                          let cls = "border-[#E5E7EB] bg-white hover:bg-[#FAF9F6] text-[#1F2937]";
                          if (picked && opt === ex.correctAnswer) {
                            cls = "border-[#1E7F7A] bg-[#EBF5F4] text-[#162B49]";
                          } else if (selectedOpt && !isRight) {
                            cls = "border-[#A62626] bg-[#FDF2F2] text-[#A62626]";
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={Boolean(picked)}
                              onClick={() => handleAnswer(ex, opt)}
                              className={`px-3.5 py-1.5 text-sm rounded-lg border transition-colors ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {picked && <p className="text-xs text-[#525B68]">{ex.explanation}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Bottom Chapter Prev/Next */}
          <div className="flex items-center justify-between gap-4 pt-6 border-t border-[#E5E7EB]">
            {prevChapter ? (
              <button
                type="button"
                onClick={() => selectChapter(prevChapter.id)}
                className="text-left group"
              >
                <div className="text-xs text-[#525B68]">Previous chapter</div>
                <div className="font-editorial text-lg text-[#162B49] group-hover:text-[#1E7F7A]">
                  ← {prevChapter.title}
                </div>
              </button>
            ) : (
              <div />
            )}

            {nextChapter && (
              <button
                type="button"
                onClick={() => selectChapter(nextChapter.id)}
                className="text-right group"
              >
                <div className="text-xs text-[#525B68]">Next chapter</div>
                <div className="font-editorial text-lg text-[#162B49] group-hover:text-[#1E7F7A]">
                  {nextChapter.title} →
                </div>
              </button>
            )}
          </div>
        </article>
      </div>
    );
  }

  // ==================== CHAPTER INDEX VIEW ====================
  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-10 space-y-8">
      <header className="border-b border-[#E5E7EB] pb-6">
        <p className="text-sm text-[#525B68]">
          Grammar reference · 21 complete chapters with tables, mistakes & self-checks
        </p>
        <h1 className="font-editorial text-3xl text-[#162B49] mt-1.5">
          German grammar handbook
        </h1>
        <p className="text-sm text-[#525B68] mt-2 max-w-2xl">
          Open any chapter below for a full book-style explanation with reference tables, real examples, common pitfalls, and instant practice.
        </p>
      </header>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                catFilter === cat
                  ? "bg-white text-[#162B49] shadow-sm"
                  : "text-[#525B68] hover:text-[#162B49]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg w-fit">
          {(["ALL", "A1", "A2", "B1", "B2"] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-2.5 py-1.5 text-xs font-mono rounded-md whitespace-nowrap ${
                levelFilter === lvl
                  ? "bg-white text-[#162B49] shadow-sm font-medium"
                  : "text-[#525B68] hover:text-[#162B49]"
              }`}
            >
              {lvl === "ALL" ? "All" : lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => selectChapter(g.id)}
            className="group text-left bg-white border border-[#E5E7EB] hover:border-[#1E7F7A] rounded-xl p-6 flex flex-col justify-between transition-colors"
          >
            <div>
              <div className="text-xs text-[#525B68] flex items-center justify-between gap-2">
                <span>
                  <span className="font-mono text-[#162B49]">
                    Ch. {String(g.chapterNumber || 0).padStart(2, "0")}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono">{g.cefr}</span>
                </span>
                <span className="font-mono tabular-nums text-[#1E7F7A]">
                  {g.understoodScore}%
                </span>
              </div>
              <h2 className="font-editorial text-xl text-[#162B49] mt-2.5 group-hover:text-[#1E7F7A] transition-colors leading-snug">
                {g.title}
              </h2>
              <p className="text-xs text-[#3B5B7E] mt-0.5">{g.germanTitle}</p>
              <p className="text-sm text-[#525B68] mt-3 leading-relaxed">
                {g.summary}
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-[#F0EFEA] flex items-center justify-between text-xs">
              <span className="font-mono text-[#525B68]">{g.category}</span>
              <span className="font-medium text-[#162B49] group-hover:text-[#1E7F7A]">
                Read chapter →
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
