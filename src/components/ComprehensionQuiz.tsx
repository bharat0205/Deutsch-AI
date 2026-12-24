import React, { useState } from "react";
import { Check, X, Loader2 } from "lucide-react";
import { CefrLevel, ComprehensionQuestion, SentenceItem } from "../types";
import { evaluateQuizAnswerApi } from "../lib/api";

interface ComprehensionQuizProps {
  questions: ComprehensionQuestion[];
  sentences: SentenceItem[];
  level: CefrLevel;
  skillContext: "reading" | "listening";
  onAttempt: (payload: {
    question: ComprehensionQuestion;
    isCorrect: boolean;
    score: number;
    userAnswer: string;
    referenceSentence?: string;
    note?: string;
  }) => void;
  onTokensUsed: (tokens: number, cached: boolean) => void;
  onError: (msg: string) => void;
}

interface AnswerState {
  value: string;
  submitted: boolean;
  isCorrect: boolean;
  feedback: string;
  betterExample?: string;
}

export const ComprehensionQuiz: React.FC<ComprehensionQuizProps> = ({
  questions,
  sentences,
  level,
  skillContext,
  onAttempt,
  onTokensUsed,
  onError,
}) => {
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const visibleQuestions = questions.filter((q) =>
    skillContext === "listening" ? q.skill === "listening" || questions.length <= 2 : true
  );
  const activeQuestions = visibleQuestions.length > 0 ? visibleQuestions : questions;

  const getReferenceSentence = (refId?: string) => {
    if (!refId) return undefined;
    return sentences.find((s) => s.id === refId)?.german;
  };

  const handleObjectiveSelect = (q: ComprehensionQuestion, chosen: string) => {
    const isCorrect = chosen.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
    const refSentence = getReferenceSentence(q.referenceSentenceId);
    setAnswers((prev) => ({
      ...prev,
      [q.id]: {
        value: chosen,
        submitted: true,
        isCorrect,
        feedback: q.explanation,
      },
    }));
    onAttempt({
      question: q,
      isCorrect,
      score: isCorrect ? 1 : 0,
      userAnswer: chosen,
      referenceSentence: refSentence,
      note: isCorrect ? undefined : q.explanation,
    });
  };

  const handleShortAnswerSubmit = async (q: ComprehensionQuestion) => {
    const currentVal = (answers[q.id]?.value || "").trim();
    if (!currentVal) return;

    setLoadingId(q.id);
    const refSentence = getReferenceSentence(q.referenceSentenceId);
    try {
      const res = await evaluateQuizAnswerApi({
        question: q.question,
        referenceAnswer: q.correctAnswer,
        contextSentence: refSentence || "",
        userAnswer: currentVal,
        level,
      });
      onTokensUsed(res.usage.totalTokens, res.cached);
      setAnswers((prev) => ({
        ...prev,
        [q.id]: {
          value: currentVal,
          submitted: true,
          isCorrect: res.evaluation.isCorrect,
          feedback: res.evaluation.feedback,
          betterExample: res.evaluation.betterExample,
        },
      }));
      onAttempt({
        question: q,
        isCorrect: res.evaluation.isCorrect,
        score: res.evaluation.score,
        userAnswer: currentVal,
        referenceSentence: refSentence,
        note: res.evaluation.feedback,
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not grade short answer.");
    } finally {
      setLoadingId(null);
    }
  };

  const completedCount = activeQuestions.filter((q) => answers[q.id]?.submitted).length;
  const correctCount = activeQuestions.filter((q) => answers[q.id]?.isCorrect).length;

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between border-b border-[#E5E7EB] pb-3">
        <div>
          <h2 className="font-editorial text-2xl text-[#162B49]">
            {skillContext === "listening" ? "Listening comprehension" : "Comprehension check"}
          </h2>
          <p className="text-xs text-[#525B68] mt-1">
            Measures actual understanding separately from vocabulary recall.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#525B68]">
          {completedCount}/{activeQuestions.length} answered
          {completedCount > 0 ? ` · ${correctCount} correct` : ""}
        </span>
      </div>

      <div className="space-y-5">
        {activeQuestions.map((q, idx) => {
          const state = answers[q.id];
          const refSentence = getReferenceSentence(q.referenceSentenceId);
          const isOpen = q.type === "short_answer" || !q.options || q.options.length === 0;

          return (
            <div key={q.id} className="bg-white border border-[#E5E7EB] rounded-xl p-5 sm:p-6">
              <div className="text-xs text-[#525B68] flex items-center gap-2 mb-2">
                <span className="font-mono tabular-nums text-[#162B49]">Question {idx + 1}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{q.type.replace("_", " ")}</span>
              </div>
              <p className="text-base font-medium text-[#1F2937] leading-snug">{q.question}</p>

              {!isOpen && q.options && (
                <div className="mt-4 grid sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt) => {
                    const selected = state?.value === opt;
                    const isRightOpt = state?.submitted && opt === q.correctAnswer;
                    const isWrongPick = state?.submitted && selected && !state.isCorrect;

                    let style = "border-[#E5E7EB] bg-white hover:bg-[#FAF9F6] text-[#1F2937]";
                    if (isRightOpt) style = "border-[#1E7F7A] bg-[#EBF5F4] text-[#162B49]";
                    else if (isWrongPick) style = "border-[#A62626] bg-[#FDF2F2] text-[#A62626]";

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={state?.submitted}
                        onClick={() => handleObjectiveSelect(q, opt)}
                        className={`text-left px-4 py-3 text-sm rounded-lg border transition-colors ${style} disabled:cursor-default`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {isOpen && (
                <div className="mt-4 space-y-3">
                  <textarea
                    rows={2}
                    value={state?.value || ""}
                    disabled={state?.submitted}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.id]: {
                          value: e.target.value,
                          submitted: false,
                          isCorrect: false,
                          feedback: "",
                        },
                      }))
                    }
                    placeholder="Write your answer in English or German..."
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white text-[#1F2937]"
                  />
                  {!state?.submitted && (
                    <button
                      type="button"
                      disabled={loadingId === q.id || !(state?.value || "").trim()}
                      onClick={() => handleShortAnswerSubmit(q)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg disabled:opacity-50"
                    >
                      {loadingId === q.id && <Loader2 className="w-4 h-4 animate-spin" />}
                      Check answer
                    </button>
                  )}
                </div>
              )}

              {state?.submitted && (
                <div
                  className={`mt-4 p-4 rounded-lg border text-sm ${
                    state.isCorrect
                      ? "bg-[#EBF5F4] border-[#B9DDD9] text-[#162B49]"
                      : "bg-[#FCF6EE] border-[#E8D2B5] text-[#5B370C]"
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium mb-1">
                    {state.isCorrect ? (
                      <>
                        <Check className="w-4 h-4 text-[#1E7F7A]" />
                        <span>Understood correctly</span>
                      </>
                    ) : (
                      <>
                        <X className="w-4 h-4 text-[#A62626]" />
                        <span>Review this detail</span>
                      </>
                    )}
                  </div>
                  <p className="leading-relaxed">{state.feedback}</p>
                  {state.betterExample && (
                    <p className="mt-2 text-xs text-[#525B68]">
                      Model answer: <span className="text-[#1F2937]">{state.betterExample}</span>
                    </p>
                  )}
                  {refSentence && (
                    <p className="mt-2 pt-2 border-t border-black/10 text-xs">
                      Source sentence: <span className="font-medium">“{refSentence}”</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
