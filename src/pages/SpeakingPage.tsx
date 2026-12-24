import React, { useMemo, useState } from "react";
import { Loader2, Mic, Send, Volume2, RotateCcw, Check } from "lucide-react";
import {
  CefrLevel,
  ConversationMessage,
  ConversationSession,
  VocabularyItem,
  WordExplanation,
  WritingSubmission,
} from "../types";
import { CONVERSATION_SCENARIOS, WRITING_PROMPTS } from "../data/scenarios";
import {
  conversationFeedbackApi,
  conversationTurnApi,
  evaluateWritingApi,
} from "../lib/api";
import { speakSingleSentence } from "../lib/audio";

interface SpeakingPageProps {
  defaultLevel: CefrLevel;
  vocabulary: VocabularyItem[];
  conversations: ConversationSession[];
  writings: WritingSubmission[];
  onSaveConversation: (session: ConversationSession) => void;
  onSaveWriting: (submission: WritingSubmission) => void;
  onSaveNewVocab: (exp: WordExplanation) => void;
  onTokensUsed: (category: "conversation" | "exercises", tokens: number, cached: boolean) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

export const SpeakingPage: React.FC<SpeakingPageProps> = ({
  defaultLevel,
  vocabulary,
  conversations,
  writings,
  onSaveConversation,
  onSaveWriting,
  onSaveNewVocab,
  onTokensUsed,
  onNotify,
  onError,
}) => {
  const [mode, setMode] = useState<"conversation" | "writing">("conversation");
  const [level, setLevel] = useState<CefrLevel>(defaultLevel);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  // Conversation state
  const [activeSession, setActiveSession] = useState<ConversationSession | null>(null);
  const [draftMsg, setDraftMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [endingFeedback, setEndingFeedback] = useState(false);
  const [showEnReplies, setShowEnReplies] = useState(false);
  const [listeningMic, setListeningMic] = useState(false);

  // Writing state
  const [selectedPromptId, setSelectedPromptId] = useState(WRITING_PROMPTS[0].id);
  const [writingDraft, setWritingDraft] = useState("");
  const [evaluatingWriting, setEvaluatingWriting] = useState(false);
  const [activeSubmission, setActiveSubmission] = useState<WritingSubmission | null>(null);
  const [rewriteDraft, setRewriteDraft] = useState("");
  const [evaluatingRewrite, setEvaluatingRewrite] = useState(false);

  const targetVocab = useMemo(
    () =>
      vocabulary
        .filter((v) => v.status === "new" || v.status === "needs_revision")
        .slice(0, 6)
        .map((v) => v.lemma),
    [vocabulary]
  );

  const filteredScenarios = useMemo(
    () =>
      CONVERSATION_SCENARIOS.filter(
        (s) => categoryFilter === "All" || s.category === categoryFilter
      ),
    [categoryFilter]
  );

  const selectedPrompt =
    WRITING_PROMPTS.find((p) => p.id === selectedPromptId) || WRITING_PROMPTS[0];

  const startScenario = async (scenarioId: string) => {
    const sc = CONVERSATION_SCENARIOS.find((s) => s.id === scenarioId);
    if (!sc) return;
    setSending(true);
    try {
      const res = await conversationTurnApi({
        scenario: sc.starterPrompt,
        level,
        targetVocab,
        messages: [],
      });
      onTokensUsed("conversation", res.usage.totalTokens, res.cached);
      const firstMsg: ConversationMessage = {
        id: `m-${Date.now()}`,
        role: "partner",
        text: res.turn.replyGerman,
        english: res.turn.replyEnglish,
        usefulExpression: res.turn.usefulExpression,
        timestamp: new Date().toISOString(),
      };
      const session: ConversationSession = {
        id: `conv-${Date.now()}`,
        scenarioId: sc.id,
        scenarioTitle: sc.title,
        level,
        messages: [firstMsg],
        targetVocab,
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setActiveSession(session);
      onSaveConversation(session);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not start conversation.");
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || !draftMsg.trim() || sending) return;
    const text = draftMsg.trim();
    setDraftMsg("");
    const userMsg: ConversationMessage = {
      id: `m-u-${Date.now()}`,
      role: "user",
      text,
      timestamp: new Date().toISOString(),
    };
    const nextMessages = [...activeSession.messages, userMsg];
    const optimistic: ConversationSession = {
      ...activeSession,
      messages: nextMessages,
      updatedAt: new Date().toISOString(),
    };
    setActiveSession(optimistic);
    setSending(true);

    try {
      const res = await conversationTurnApi({
        scenario: activeSession.scenarioTitle,
        level: activeSession.level,
        targetVocab: activeSession.targetVocab,
        messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
      });
      onTokensUsed("conversation", res.usage.totalTokens, res.cached);
      const partnerMsg: ConversationMessage = {
        id: `m-p-${Date.now()}`,
        role: "partner",
        text: res.turn.replyGerman,
        english: res.turn.replyEnglish,
        gentleTip: res.turn.gentleTip || undefined,
        usefulExpression: res.turn.usefulExpression || undefined,
        timestamp: new Date().toISOString(),
      };
      const updated: ConversationSession = {
        ...optimistic,
        messages: [...nextMessages, partnerMsg],
        updatedAt: new Date().toISOString(),
      };
      setActiveSession(updated);
      onSaveConversation(updated);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not send message.");
    } finally {
      setSending(false);
    }
  };

  const finishConversation = async () => {
    if (!activeSession || activeSession.messages.length < 2) return;
    setEndingFeedback(true);
    try {
      const res = await conversationFeedbackApi({
        scenario: activeSession.scenarioTitle,
        level: activeSession.level,
        messages: activeSession.messages.map((m) => ({ role: m.role, text: m.text })),
      });
      onTokensUsed("conversation", res.usage.totalTokens, res.cached);
      const done: ConversationSession = {
        ...activeSession,
        status: "completed",
        feedback: res.feedback,
        updatedAt: new Date().toISOString(),
      };
      setActiveSession(done);
      onSaveConversation(done);
      onNotify("Conversation feedback saved to your profile.");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not generate feedback report.");
    } finally {
      setEndingFeedback(false);
    }
  };

  const startVoiceDictation = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      onError("Voice input is not supported in this browser. Type your response instead.");
      return;
    }
    const rec = new SR();
    rec.lang = "de-DE";
    setListeningMic(true);
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || "";
      if (transcript) setDraftMsg((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListeningMic(false);
    rec.onend = () => setListeningMic(false);
    rec.start();
  };

  const submitWriting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (writingDraft.trim().length < 5) return;
    setEvaluatingWriting(true);
    try {
      const res = await evaluateWritingApi({
        taskPrompt: selectedPrompt.prompt,
        category: selectedPrompt.category,
        draft: writingDraft.trim(),
        level,
      });
      onTokensUsed("exercises", res.usage.totalTokens, res.cached);
      const sub: WritingSubmission = {
        id: `wr-${Date.now()}`,
        category: selectedPrompt.category,
        promptTitle: selectedPrompt.title,
        promptText: selectedPrompt.prompt,
        level,
        draft: writingDraft.trim(),
        evaluation: res.evaluation,
        createdAt: new Date().toISOString(),
      };
      setActiveSubmission(sub);
      setRewriteDraft(res.evaluation.correctedVersion);
      onSaveWriting(sub);
      onNotify("Writing evaluation complete.");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not evaluate your writing.");
    } finally {
      setEvaluatingWriting(false);
    }
  };

  const submitRewrite = async () => {
    if (!activeSubmission || rewriteDraft.trim().length < 5) return;
    setEvaluatingRewrite(true);
    try {
      const res = await evaluateWritingApi({
        taskPrompt: activeSubmission.promptText,
        category: activeSubmission.category,
        draft: rewriteDraft.trim(),
        level: activeSubmission.level,
      });
      onTokensUsed("exercises", res.usage.totalTokens, res.cached);
      const updated: WritingSubmission = {
        ...activeSubmission,
        rewriteDraft: rewriteDraft.trim(),
        rewriteEvaluation: res.evaluation,
      };
      setActiveSubmission(updated);
      onSaveWriting(updated);
      onNotify("Rewrite evaluated and saved.");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not evaluate your rewrite.");
    } finally {
      setEvaluatingRewrite(false);
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-10 space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6">
        <div>
          <p className="text-sm text-[#525B68]">Active production · Natural communication</p>
          <h1 className="font-editorial text-3xl text-[#162B49] mt-1.5">Speaking & writing practice</h1>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setMode("conversation")}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                mode === "conversation" ? "bg-white text-[#162B49] shadow-sm" : "text-[#525B68]"
              }`}
            >
              Conversation
            </button>
            <button
              type="button"
              onClick={() => setMode("writing")}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                mode === "writing" ? "bg-white text-[#162B49] shadow-sm" : "text-[#525B68]"
              }`}
            >
              Writing studio
            </button>
          </div>

          <select
            aria-label="Practice CEFR level"
            value={level}
            onChange={(e) => setLevel(e.target.value as CefrLevel)}
            className="px-3 py-1.5 text-xs font-mono bg-white border border-[#E5E7EB] rounded-lg text-[#162B49]"
          >
            {(["A1", "A2", "B1", "B2", "C1", "C2"] as CefrLevel[]).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* CONVERSATION MODE */}
      {mode === "conversation" && !activeSession && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center gap-1 bg-[#F3F2EE] p-1 rounded-lg w-fit">
            {["All", "Everyday", "University", "Living in Germany", "Topics"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  categoryFilter === cat ? "bg-white text-[#162B49] shadow-sm" : "text-[#525B68]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredScenarios.map((sc) => (
              <button
                key={sc.id}
                type="button"
                disabled={sending}
                onClick={() => startScenario(sc.id)}
                className="text-left bg-white border border-[#E5E7EB] hover:border-[#1E7F7A] rounded-xl p-5 flex flex-col justify-between transition-colors disabled:opacity-60"
              >
                <div>
                  <div className="text-xs text-[#525B68] flex items-center gap-1.5">
                    <span className="font-mono text-[#162B49]">{sc.recommendedLevel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{sc.category}</span>
                  </div>
                  <h2 className="font-editorial text-xl text-[#162B49] mt-2">{sc.title}</h2>
                  <p className="text-xs text-[#1E7F7A] mt-0.5">{sc.germanTitle}</p>
                  <p className="text-sm text-[#525B68] mt-2.5 leading-relaxed">{sc.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#F0EFEA] text-xs font-medium text-[#162B49]">
                  Start role-play
                </div>
              </button>
            ))}
          </div>

          {conversations.length > 0 && (
            <section className="pt-4 border-t border-[#E5E7EB] space-y-3">
              <h2 className="font-editorial text-xl text-[#162B49]">Past conversations</h2>
              <div className="divide-y divide-[#E5E7EB] bg-white border border-[#E5E7EB] rounded-xl">
                {conversations.slice(0, 6).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveSession(c)}
                    className="w-full px-5 py-3.5 text-left flex items-center justify-between hover:bg-[#FAF9F6]"
                  >
                    <div>
                      <div className="text-sm font-medium text-[#162B49]">{c.scenarioTitle}</div>
                      <div className="text-xs text-[#525B68] font-mono tabular-nums mt-0.5">
                        {c.level} · {c.messages.length} turns · {c.status === "completed" ? "Reviewed" : "In progress"}
                      </div>
                    </div>
                    <span className="text-xs text-[#3B5B7E]">Open</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {mode === "conversation" && activeSession && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#525B68]">
                  <span className="font-mono text-[#162B49]">{activeSession.level}</span> · Role-play
                </div>
                <h2 className="font-editorial text-xl text-[#162B49]">{activeSession.scenarioTitle}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEnReplies((v) => !v)}
                  className="text-xs text-[#3B5B7E] hover:text-[#162B49] px-2.5 py-1.5"
                >
                  {showEnReplies ? "Hide EN hints" : "Show EN hints"}
                </button>
                {activeSession.status === "active" && (
                  <button
                    type="button"
                    disabled={endingFeedback || activeSession.messages.length < 2}
                    onClick={finishConversation}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1E7F7A] hover:bg-[#186864] rounded-lg disabled:opacity-50"
                  >
                    {endingFeedback && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    End & review
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveSession(null)}
                  className="text-xs text-[#525B68] hover:text-[#162B49] px-2 py-1.5"
                >
                  All scenarios
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4 max-h-[500px] overflow-y-auto">
              {activeSession.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === "user"
                        ? "bg-[#162B49] text-white"
                        : "bg-[#F3F2EE] text-[#1F2937]"
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.role === "partner" && showEnReplies && m.english && (
                      <p className="mt-1.5 pt-1.5 border-t border-black/10 text-xs text-[#525B68]">
                        {m.english}
                      </p>
                    )}
                  </div>
                  {m.role === "partner" && (
                    <div className="mt-1 flex items-center gap-3 text-xs text-[#525B68]">
                      <button
                        type="button"
                        onClick={() => speakSingleSentence(m.text, { rate: 0.92 })}
                        className="inline-flex items-center gap-1 hover:text-[#162B49]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Listen
                      </button>
                      {m.usefulExpression && (
                        <span>Useful: <span className="text-[#1E7F7A]">{m.usefulExpression}</span></span>
                      )}
                    </div>
                  )}
                  {m.gentleTip && (
                    <p className="mt-1 text-xs text-[#9A5B13]">Gentle tip: {m.gentleTip}</p>
                  )}
                </div>
              ))}
              {sending && (
                <div className="flex items-center gap-2 text-xs text-[#525B68]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1E7F7A]" />
                  <span>Partner is replying...</span>
                </div>
              )}
            </div>

            {activeSession.status === "active" && (
              <form onSubmit={sendMessage} className="p-4 border-t border-[#E5E7EB] space-y-2">
                <div className="flex items-center gap-1.5">
                  {["ä", "ö", "ü", "ß"].map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setDraftMsg((prev) => prev + ch)}
                      className="w-7 h-7 text-xs bg-[#F3F2EE] hover:bg-[#E5E7EB] rounded text-[#162B49]"
                    >
                      {ch}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftMsg}
                    onChange={(e) => setDraftMsg(e.target.value)}
                    placeholder="Reply naturally in German..."
                    className="flex-1 px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={startVoiceDictation}
                    className={`p-2.5 rounded-lg border transition-colors ${
                      listeningMic
                        ? "border-[#1E7F7A] bg-[#EBF5F4] text-[#1E7F7A]"
                        : "border-[#E5E7EB] text-[#525B68] hover:text-[#162B49]"
                    }`}
                    aria-label="Speak German with microphone"
                    title="Voice input"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                  <button
                    type="submit"
                    disabled={!draftMsg.trim() || sending}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Feedback Panel */}
          <aside className="lg:col-span-4 space-y-4">
            {!activeSession.feedback ? (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 text-sm text-[#525B68] space-y-2">
                <h3 className="font-semibold text-[#162B49]">Conversation feedback</h3>
                <p>
                  Speak naturally without worrying about every mistake. When you click <strong className="font-medium text-[#162B49]">End & review</strong>, you will receive corrected sentences, natural German expressions, and recommended vocabulary.
                </p>
                {activeSession.targetVocab.length > 0 && (
                  <p className="pt-2 border-t border-[#F0EFEA] text-xs">
                    Recycling target words: {activeSession.targetVocab.join(", ")}
                  </p>
                )}
              </div>
            ) : (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-5 text-sm">
                <div>
                  <h3 className="font-editorial text-xl text-[#162B49]">Session review</h3>
                  <p className="text-[#525B68] mt-1 leading-relaxed">{activeSession.feedback.summary}</p>
                </div>

                {activeSession.feedback.corrections.length > 0 && (
                  <div className="pt-3 border-t border-[#F0EFEA] space-y-2.5">
                    <div className="text-xs font-semibold text-[#162B49]">Key corrections</div>
                    {activeSession.feedback.corrections.map((c, idx) => (
                      <div key={idx} className="text-xs space-y-0.5">
                        <div className="text-[#A62626] line-through">{c.original}</div>
                        <div className="text-[#1E7F7A] font-medium">{c.corrected}</div>
                        <div className="text-[#525B68]">{c.explanation}</div>
                      </div>
                    ))}
                  </div>
                )}

                {activeSession.feedback.naturalExpressions.length > 0 && (
                  <div className="pt-3 border-t border-[#F0EFEA] space-y-1.5">
                    <div className="text-xs font-semibold text-[#162B49]">More natural expressions</div>
                    {activeSession.feedback.naturalExpressions.map((ex, idx) => (
                      <div key={idx} className="text-xs">
                        <span className="font-medium text-[#162B49]">{ex.german}</span>
                        <span className="text-[#525B68]"> — {ex.english}</span>
                      </div>
                    ))}
                  </div>
                )}

                {activeSession.feedback.newVocabulary.length > 0 && (
                  <div className="pt-3 border-t border-[#F0EFEA] space-y-1.5">
                    <div className="text-xs font-semibold text-[#162B49]">Suggested vocabulary</div>
                    {activeSession.feedback.newVocabulary.map((nv, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs gap-2">
                        <span>
                          <span className="font-medium text-[#162B49]">
                            {nv.article ? `${nv.article} ` : ""}{nv.word}
                          </span>{" "}
                          <span className="text-[#525B68]">— {nv.english}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveNewVocab({
                              word: nv.word,
                              lemma: nv.word,
                              article: nv.article || "",
                              partOfSpeech: nv.article ? "Noun" : "Phrase",
                              english: nv.english,
                              contextualMeaning: `From conversation: ${activeSession.scenarioTitle}`,
                              exampleSentence: nv.word,
                            })
                          }
                          className="text-[#1E7F7A] font-medium shrink-0"
                        >
                          Save
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-[#F0EFEA] text-xs text-[#525B68]">
                  <span className="font-semibold text-[#162B49]">Recommended next: </span>
                  {activeSession.feedback.recommendedPractice}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* WRITING STUDIO MODE */}
      {mode === "writing" && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-2">
            <h2 className="text-xs font-semibold text-[#525B68] mb-3">Choose a writing task</h2>
            <div className="divide-y divide-[#E5E7EB] bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
              {WRITING_PROMPTS.map((p) => {
                const active = p.id === selectedPromptId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPromptId(p.id);
                      setActiveSubmission(null);
                      setWritingDraft("");
                    }}
                    className={`w-full text-left px-4 py-3.5 transition-colors ${
                      active ? "bg-[#F3F2EE]" : "hover:bg-[#FAF9F6]"
                    }`}
                  >
                    <div className="text-[11px] text-[#525B68] flex items-center gap-1.5">
                      <span className="font-mono text-[#162B49]">{p.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{p.category}</span>
                    </div>
                    <div className="text-sm font-medium text-[#162B49] mt-0.5">{p.title}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <form onSubmit={submitWriting} className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
              <div>
                <div className="text-xs text-[#525B68]">
                  <span className="font-mono text-[#162B49]">{selectedPrompt.level}</span> · {selectedPrompt.category}
                </div>
                <h2 className="font-editorial text-2xl text-[#162B49] mt-1">{selectedPrompt.title}</h2>
                <p className="text-sm text-[#1F2937] mt-2 leading-relaxed">{selectedPrompt.prompt}</p>
                <p className="text-xs text-[#1E7F7A] mt-1.5">Hint: {selectedPrompt.tip}</p>
              </div>

              <div className="flex items-center gap-1.5">
                {["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setWritingDraft((prev) => prev + ch)}
                    className="w-8 h-8 text-sm bg-[#F3F2EE] hover:bg-[#E5E7EB] text-[#162B49] rounded-md"
                  >
                    {ch}
                  </button>
                ))}
              </div>

              <textarea
                rows={5}
                value={writingDraft}
                onChange={(e) => setWritingDraft(e.target.value)}
                placeholder="Write your German response here..."
                className="w-full px-4 py-3 text-base border border-[#E5E7EB] rounded-lg bg-white text-[#1F2937]"
              />

              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tabular-nums text-[#525B68]">
                  {writingDraft.trim() ? writingDraft.trim().split(/\s+/).length : 0} words
                </span>
                <button
                  type="submit"
                  disabled={evaluatingWriting || writingDraft.trim().length < 5}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#162B49] hover:bg-[#1E3A63] rounded-lg disabled:opacity-50"
                >
                  {evaluatingWriting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Evaluate writing
                </button>
              </div>
            </form>

            {activeSubmission && (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
                <div className="flex items-baseline justify-between border-b border-[#E5E7EB] pb-3">
                  <h3 className="font-editorial text-2xl text-[#162B49]">Feedback & rewrite</h3>
                  <span className="font-mono text-sm tabular-nums text-[#1E7F7A]">
                    Score {activeSubmission.evaluation.overallScore}/100
                  </span>
                </div>

                <p className="text-sm text-[#1F2937]">{activeSubmission.evaluation.strengthNote}</p>

                <div className="grid sm:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 rounded-lg bg-[#EBF5F4]">
                    <div className="text-xs font-semibold text-[#162B49] mb-1">Corrected (meaning preserved)</div>
                    <p className="text-[#1F2937] leading-relaxed">{activeSubmission.evaluation.correctedVersion}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-[#F3F2EE]">
                    <div className="text-xs font-semibold text-[#162B49] mb-1">More natural phrasing</div>
                    <p className="text-[#1F2937] leading-relaxed">{activeSubmission.evaluation.naturalAlternative}</p>
                  </div>
                </div>

                {activeSubmission.evaluation.issues.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-[#525B68]">Specific improvements</div>
                    <ul className="divide-y divide-[#F0EFEA] border-t border-[#F0EFEA]">
                      {activeSubmission.evaluation.issues.map((issue, idx) => (
                        <li key={idx} className="py-2.5 text-sm">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[#A62626] line-through">{issue.original}</span>
                            <span aria-hidden="true">→</span>
                            <span className="text-[#1E7F7A] font-medium">{issue.correction}</span>
                            <span className="text-xs text-[#525B68] capitalize">({issue.type.replace("_", " ")})</span>
                          </div>
                          <p className="text-xs text-[#525B68] mt-1">{issue.explanation}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Rewrite Loop */}
                <div className="pt-4 border-t border-[#E5E7EB] space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#162B49]">
                    <RotateCcw className="w-4 h-4 text-[#1E7F7A]" />
                    <span>Rewrite in your own words</span>
                  </div>
                  <textarea
                    rows={3}
                    value={rewriteDraft}
                    onChange={(e) => setRewriteDraft(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-lg"
                  />
                  <button
                    type="button"
                    disabled={evaluatingRewrite}
                    onClick={submitRewrite}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E7F7A] hover:bg-[#186864] rounded-lg disabled:opacity-50"
                  >
                    {evaluatingRewrite && <Loader2 className="w-4 h-4 animate-spin" />}
                    Check rewrite
                  </button>
                  {activeSubmission.rewriteEvaluation && (
                    <div className="p-3 rounded-lg bg-[#EBF5F4] text-sm text-[#162B49] flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#1E7F7A]" />
                      <span>
                        Rewrite scored <strong className="font-mono">{activeSubmission.rewriteEvaluation.overallScore}/100</strong> — {activeSubmission.rewriteEvaluation.strengthNote}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {writings.length > 0 && (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
                <h3 className="text-xs font-semibold text-[#525B68] mb-2">Recent writing submissions</h3>
                <div className="divide-y divide-[#F0EFEA]">
                  {writings.slice(0, 5).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        setActiveSubmission(w);
                        setRewriteDraft(w.rewriteDraft || w.evaluation.correctedVersion);
                      }}
                      className="w-full py-2.5 flex items-center justify-between text-left hover:text-[#1E7F7A]"
                    >
                      <span className="text-sm text-[#162B49]">{w.promptTitle}</span>
                      <span className="font-mono text-xs tabular-nums text-[#525B68]">
                        {w.level} · {w.evaluation.overallScore}/100
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
