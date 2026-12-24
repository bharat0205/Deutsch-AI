/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  AppRoute,
  AppState,
  CefrLevel,
  ComprehensionQuestion,
  ContentItem,
  ConversationSession,
  GrammarExerciseItem,
  ProviderStatus,
  TokenCategory,
  UserProfile,
  VocabularyItem,
  WordExplanation,
  WritingSubmission,
} from "./types";
import { localStorageAdapter } from "./lib/storage";
import {
  addTokenUsage,
  buildInitialState,
  hydrateState,
  todayKey,
} from "./lib/initialState";
import { applySm2Review, createInitialSchedule, isDueNow, Sm2Rating } from "./lib/sm2";
import { fetchHealth } from "./lib/api";
import { normalizeGermanWord, stopAllSpeech } from "./lib/audio";
import { SidebarShell } from "./components/SidebarShell";
import { ContentGeneratorModal } from "./components/ContentGeneratorModal";
import { HomePage } from "./pages/HomePage";
import { ExplorePage } from "./pages/ExplorePage";
import { ReadingPage } from "./pages/ReadingPage";
import { ListeningPage } from "./pages/ListeningPage";
import { SpeakingPage } from "./pages/SpeakingPage";
import { VocabularyPage } from "./pages/VocabularyPage";
import { GrammarPage } from "./pages/GrammarPage";
import { ProgressPage } from "./pages/ProgressPage";
import { SettingsPage } from "./pages/SettingsPage";

function clampSkill(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    const loaded = localStorageAdapter.load();
    return hydrateState(loaded);
  });
  const [route, setRoute] = useState<AppRoute>("home");
  const [activeContentId, setActiveContentId] = useState<string>(
    () => state.contents[0]?.id || "starter-a1-cafe"
  );
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [audioInfo, setAudioInfo] = useState<{ playing: boolean; title?: string }>({
    playing: false,
  });

  // Persist every state change cleanly to localStorage
  useEffect(() => {
    localStorageAdapter.save(state);
  }, [state]);

  // Query server health & active AI provider once
  useEffect(() => {
    fetchHealth()
      .then((res) => setProviderStatus(res.provider))
      .catch(() => setProviderStatus(null));
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const reportError = useCallback((msg: string) => {
    setErrorBanner(msg);
  }, []);

  const activeContent = useMemo(() => {
    return (
      state.contents.find((c) => c.id === activeContentId) || state.contents[0]
    );
  }, [state.contents, activeContentId]);

  const dueReviewCount = useMemo(
    () => state.vocabulary.filter((v) => isDueNow(state.schedules[v.id])).length,
    [state.vocabulary, state.schedules]
  );

  const todayMinutes = state.profile.dailyActivity[todayKey()]?.minutes || 0;

  const recycleWords = useMemo(
    () =>
      state.vocabulary
        .filter((v) => v.status === "new" || v.status === "needs_revision")
        .slice(0, 8)
        .map((v) => v.lemma),
    [state.vocabulary]
  );

  const weakGrammar = useMemo(
    () =>
      [...state.grammar]
        .sort((a, b) => a.understoodScore - b.understoodScore)
        .slice(0, 2)
        .map((g) => g.title),
    [state.grammar]
  );

  const recordMinutes = useCallback((minutes: number, field?: "stories" | "reviews" | "listening") => {
    const key = todayKey();
    setState((prev) => {
      const existing = prev.profile.dailyActivity[key] || {
        minutes: 0,
        stories: 0,
        reviews: 0,
        listening: 0,
      };
      const streak =
        prev.profile.lastActiveDate === key
          ? prev.profile.streakDays
          : prev.profile.streakDays + 1;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          lastActiveDate: key,
          streakDays: Math.max(1, streak),
          totalMinutes: prev.profile.totalMinutes + minutes,
          dailyActivity: {
            ...prev.profile.dailyActivity,
            [key]: {
              ...existing,
              minutes: existing.minutes + minutes,
              stories: existing.stories + (field === "stories" ? 1 : 0),
              reviews: existing.reviews + (field === "reviews" ? 1 : 0),
              listening: existing.listening + (field === "listening" ? 1 : 0),
            },
          },
        },
      };
    });
  }, []);

  const handleTokensUsed = useCallback(
    (category: TokenCategory, tokens: number, cached: boolean) => {
      setState((prev) => ({
        ...prev,
        tokenLedger: addTokenUsage(prev.tokenLedger, category, tokens, cached),
      }));
    },
    []
  );

  const handleOpenContent = (id: string, target: "reading" | "listening" = "reading") => {
    stopAllSpeech();
    setAudioInfo({ playing: false });
    setActiveContentId(id);
    setState((prev) => ({
      ...prev,
      contents: prev.contents.map((c) =>
        c.id === id ? { ...c, lastReadAt: new Date().toISOString() } : c
      ),
    }));
    setRoute(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveWord = (exp: WordExplanation, source?: ContentItem) => {
    const norm = normalizeGermanWord(exp.lemma || exp.word);
    setState((prev) => {
      const existing = prev.vocabulary.find(
        (v) => normalizeGermanWord(v.lemma) === norm
      );
      if (existing) {
        return {
          ...prev,
          vocabulary: prev.vocabulary.map((v) =>
            v.id === existing.id
              ? { ...v, encounters: v.encounters + 1, lastSeenAt: new Date().toISOString() }
              : v
          ),
        };
      }
      const id = `vocab-${norm}-${Date.now()}`;
      const newItem: VocabularyItem = {
        id,
        languageCode: "de",
        word: exp.word,
        lemma: exp.lemma || exp.word,
        article: exp.article || "",
        plural: exp.plural || "",
        conjugation: exp.conjugation,
        partOfSpeech: exp.partOfSpeech || "Word",
        english: exp.english,
        contextualMeaning: exp.contextualMeaning,
        exampleSentence: exp.exampleSentence,
        sourceContentId: source?.id,
        sourceTitle: source?.title,
        status: "new",
        encounters: 1,
        lastSeenAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        vocabulary: [newItem, ...prev.vocabulary],
        schedules: {
          ...prev.schedules,
          [id]: createInitialSchedule(id),
        },
        profile: {
          ...prev.profile,
          skills: {
            ...prev.profile.skills,
            vocabulary: clampSkill(prev.profile.skills.vocabulary + 1),
          },
        },
      };
    });
    notify(`Saved “${exp.lemma || exp.word}” to vocabulary.`);
  };

  const handleSaveWordBatch = (
    items: Array<{
      lemma: string;
      article: string;
      plural: string;
      partOfSpeech: string;
      english: string;
      exampleSentence: string;
    }>
  ) => {
    const seen = new Set(state.vocabulary.map((v) => normalizeGermanWord(v.lemma)));
    const now = new Date().toISOString();
    const newVocab: VocabularyItem[] = [];
    const newSchedules: AppState["schedules"] = {};

    items.forEach((form, idx) => {
      const norm = normalizeGermanWord(form.lemma);
      if (!norm || seen.has(norm)) return;
      seen.add(norm);
      const id = `vocab-${norm}-${Date.now()}-${idx}`;
      newVocab.push({
        id,
        languageCode: "de",
        word: form.lemma,
        lemma: form.lemma,
        article: form.article,
        plural: form.plural,
        partOfSpeech: form.partOfSpeech,
        english: form.english,
        contextualMeaning: "Saved from Core Word Bank",
        exampleSentence: form.exampleSentence || form.lemma,
        status: "new",
        encounters: 1,
        lastSeenAt: now,
        createdAt: now,
      });
      newSchedules[id] = createInitialSchedule(id);
    });

    if (newVocab.length === 0) return;

    setState((prev) => ({
      ...prev,
      vocabulary: [...newVocab, ...prev.vocabulary],
      schedules: { ...prev.schedules, ...newSchedules },
      profile: {
        ...prev.profile,
        skills: {
          ...prev.profile.skills,
          vocabulary: clampSkill(prev.profile.skills.vocabulary + Math.min(4, Math.ceil(newVocab.length / 4))),
        },
      },
    }));
    notify(`Added ${newVocab.length} core word${newVocab.length === 1 ? "" : "s"} to your notebook.`);
  };

  const handleSm2Review = (vocabId: string, rating: Sm2Rating) => {
    setState((prev) => {
      const currentSched = prev.schedules[vocabId] || createInitialSchedule(vocabId);
      const { schedule, nextStatus } = applySm2Review(currentSched, rating);
      const delta = rating === "again" ? -2 : rating === "easy" ? 2 : 1;
      return {
        ...prev,
        schedules: { ...prev.schedules, [vocabId]: schedule },
        vocabulary: prev.vocabulary.map((v) =>
          v.id === vocabId
            ? { ...v, status: nextStatus, lastSeenAt: new Date().toISOString() }
            : v
        ),
        profile: {
          ...prev.profile,
          skills: {
            ...prev.profile.skills,
            vocabulary: clampSkill(prev.profile.skills.vocabulary + delta),
          },
        },
      };
    });
    recordMinutes(1, "reviews");
  };

  const handleMarkComplete = (contentId: string, minutes: number) => {
    const target = state.contents.find((c) => c.id === contentId);
    if (!target) return;
    if (target.completed) {
      notify("Already marked as completed.");
      return;
    }
    setState((prev) => {
      const updatedGrammar = prev.grammar.map((g) => {
        if (!target.grammarTargets.includes(g.id)) return g;
        const firstSent = target.sentences[0]?.german;
        const alreadyHas = g.examples.some((e) => e.sourceTitle === target.title);
        return {
          ...g,
          encounteredCount: g.encounteredCount + 1,
          understoodScore: clampSkill(g.understoodScore + 3),
          examples:
            !alreadyHas && firstSent
              ? [{ sentence: firstSent, explanation: target.simplificationGuidance || g.summary, sourceTitle: target.title }, ...g.examples].slice(0, 4)
              : g.examples,
        };
      });

      return {
        ...prev,
        contents: prev.contents.map((c) =>
          c.id === contentId ? { ...c, completed: true, lastReadAt: new Date().toISOString() } : c
        ),
        grammar: updatedGrammar,
        profile: {
          ...prev.profile,
          storiesCompleted: prev.profile.storiesCompleted + 1,
          skills: {
            ...prev.profile.skills,
            reading: clampSkill(prev.profile.skills.reading + 3),
          },
        },
      };
    });
    recordMinutes(minutes, "stories");
    notify(`Completed “${target.title}”.`);
  };

  const handleMarkListened = (contentId: string, minutes: number) => {
    setState((prev) => ({
      ...prev,
      contents: prev.contents.map((c) =>
        c.id === contentId ? { ...c, listened: true } : c
      ),
      profile: {
        ...prev.profile,
        listeningSessions: prev.profile.listeningSessions + 1,
        skills: {
          ...prev.profile.skills,
          listening: clampSkill(prev.profile.skills.listening + 3),
        },
      },
    }));
    recordMinutes(minutes, "listening");
    notify("Listening session logged.");
  };

  const handleQuizAttempt = (payload: {
    question: ComprehensionQuestion;
    isCorrect: boolean;
    score: number;
    userAnswer: string;
    referenceSentence?: string;
    note?: string;
  }) => {
    const skillKey = payload.question.skill === "listening" ? "listening" : "reading";
    setState((prev) => ({
      ...prev,
      attempts: [
        {
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: skillKey === "listening" ? "listening_quiz" : "reading_quiz",
          contentId: activeContent?.id,
          skill: skillKey,
          isCorrect: payload.isCorrect,
          score: payload.score,
          promptSummary: payload.question.question,
          userAnswer: payload.userAnswer,
          referenceSentence: payload.referenceSentence,
          note: payload.note,
          createdAt: new Date().toISOString(),
        },
        ...prev.attempts.slice(0, 199),
      ],
      profile: {
        ...prev.profile,
        skills: {
          ...prev.profile.skills,
          [skillKey]: clampSkill(
            prev.profile.skills[skillKey] + (payload.isCorrect ? 3 : -1)
          ),
        },
      },
    }));
  };

  const handleSaveConversation = (session: ConversationSession) => {
    setState((prev) => {
      const exists = prev.conversations.some((c) => c.id === session.id);
      const nextList = exists
        ? prev.conversations.map((c) => (c.id === session.id ? session : c))
        : [session, ...prev.conversations];
      return {
        ...prev,
        conversations: nextList.slice(0, 30),
        profile: {
          ...prev.profile,
          skills: {
            ...prev.profile.skills,
            speaking: clampSkill(
              prev.profile.skills.speaking + (session.status === "completed" ? 4 : 0)
            ),
          },
        },
      };
    });
    if (session.status === "completed") recordMinutes(5);
  };

  const handleSaveWriting = (submission: WritingSubmission) => {
    setState((prev) => {
      const exists = prev.writings.some((w) => w.id === submission.id);
      const nextList = exists
        ? prev.writings.map((w) => (w.id === submission.id ? submission : w))
        : [submission, ...prev.writings];
      return {
        ...prev,
        writings: nextList.slice(0, 30),
        profile: {
          ...prev.profile,
          skills: {
            ...prev.profile.skills,
            writing: clampSkill(
              prev.profile.skills.writing + (submission.evaluation.overallScore >= 65 ? 3 : 1)
            ),
          },
        },
      };
    });
    recordMinutes(4);
  };

  return (
    <SidebarShell
      route={route}
      onNavigate={(r) => {
        setRoute(r);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      currentLevel={state.profile.currentLevel}
      todayMinutes={todayMinutes}
      dailyGoalMinutes={state.profile.dailyGoalMinutes}
      dueReviewCount={dueReviewCount}
      isPlayingAudio={audioInfo.playing}
      audioTitle={audioInfo.title}
      onStopAudio={() => {
        stopAllSpeech();
        setAudioInfo({ playing: false });
      }}
    >
      {/* Inline dismissible error banner */}
      {errorBanner && (
        <div className="bg-[#FDF2F2] border-b border-[#E5B8B8] px-5 py-3 flex items-center justify-between gap-4 text-sm text-[#A62626]">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            aria-label="Dismiss error"
            className="p-1 hover:bg-black/5 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {route === "home" && (
        <HomePage
          profile={state.profile}
          contents={state.contents}
          vocabulary={state.vocabulary}
          schedules={state.schedules}
          todayMinutes={todayMinutes}
          onChangeLevel={(lvl: CefrLevel) =>
            setState((prev) => ({ ...prev, profile: { ...prev.profile, currentLevel: lvl } }))
          }
          onOpenContent={handleOpenContent}
          onNavigate={setRoute}
          onOpenGenerator={() => setGeneratorOpen(true)}
        />
      )}

      {route === "explore" && (
        <ExplorePage
          contents={state.contents}
          onOpenContent={handleOpenContent}
          onOpenGenerator={() => setGeneratorOpen(true)}
        />
      )}

      {route === "reading" && activeContent && (
        <ReadingPage
          content={activeContent}
          vocabulary={state.vocabulary}
          wordCache={state.wordCache}
          englishHintMode={state.profile.englishHintMode}
          playbackRate={state.profile.playbackRate}
          onBack={() => setRoute("explore")}
          onOpenListening={() => setRoute("listening")}
          onCacheWord={(cacheKey, exp) =>
            setState((prev) => ({
              ...prev,
              wordCache: { ...prev.wordCache, [cacheKey]: exp },
            }))
          }
          onSaveWord={handleSaveWord}
          onToggleBookmark={(cid, sid) =>
            setState((prev) => ({
              ...prev,
              contents: prev.contents.map((c) => {
                if (c.id !== cid) return c;
                const exists = c.bookmarkedSentenceIds.includes(sid);
                return {
                  ...c,
                  bookmarkedSentenceIds: exists
                    ? c.bookmarkedSentenceIds.filter((id) => id !== sid)
                    : [...c.bookmarkedSentenceIds, sid],
                };
              }),
            }))
          }
          onMarkComplete={handleMarkComplete}
          onUpdateAdaptedContent={(updated, tokens, cached) => {
            setState((prev) => ({
              ...prev,
              contents: [updated, ...prev.contents.filter((c) => c.id !== updated.id)],
              tokenLedger: addTokenUsage(prev.tokenLedger, "content", tokens, cached),
            }));
            setActiveContentId(updated.id);
          }}
          onReportIssue={(contentId, reason, note) =>
            setState((prev) => ({
              ...prev,
              reports: [
                {
                  id: `rep-${Date.now()}`,
                  contentId,
                  reason,
                  note,
                  createdAt: new Date().toISOString(),
                },
                ...prev.reports,
              ],
            }))
          }
          onQuizAttempt={handleQuizAttempt}
          onTokensUsed={handleTokensUsed}
          onAudioState={(playing, title) => setAudioInfo({ playing, title })}
          onNotify={notify}
          onError={reportError}
        />
      )}

      {route === "listening" && activeContent && (
        <ListeningPage
          contents={state.contents}
          activeContent={activeContent}
          playbackRate={state.profile.playbackRate}
          providerStatus={providerStatus}
          onSelectContent={setActiveContentId}
          onChangePlaybackRate={(rate) =>
            setState((prev) => ({ ...prev, profile: { ...prev.profile, playbackRate: rate } }))
          }
          onMarkListened={handleMarkListened}
          onDictationAttempt={({ contentId, accuracy, sentence, attempt }) =>
            setState((prev) => ({
              ...prev,
              attempts: [
                {
                  id: `dic-${Date.now()}`,
                  kind: "dictation",
                  contentId,
                  skill: "listening",
                  isCorrect: accuracy >= 0.8,
                  score: accuracy,
                  promptSummary: "Dictation exercise",
                  userAnswer: attempt,
                  referenceSentence: sentence,
                  createdAt: new Date().toISOString(),
                },
                ...prev.attempts.slice(0, 199),
              ],
              profile: {
                ...prev.profile,
                skills: {
                  ...prev.profile.skills,
                  listening: clampSkill(
                    prev.profile.skills.listening + (accuracy >= 0.8 ? 2 : 0)
                  ),
                },
              },
            }))
          }
          onQuizAttempt={handleQuizAttempt}
          onTokensUsed={(tokens, cached) => handleTokensUsed("exercises", tokens, cached)}
          onAudioState={(playing, title) => setAudioInfo({ playing, title })}
          onNotify={notify}
          onError={reportError}
        />
      )}

      {route === "speaking" && (
        <SpeakingPage
          defaultLevel={state.profile.currentLevel}
          vocabulary={state.vocabulary}
          conversations={state.conversations}
          writings={state.writings}
          onSaveConversation={handleSaveConversation}
          onSaveWriting={handleSaveWriting}
          onSaveNewVocab={(exp) => handleSaveWord(exp)}
          onTokensUsed={(cat, tokens, cached) => handleTokensUsed(cat, tokens, cached)}
          onNotify={notify}
          onError={reportError}
        />
      )}

      {route === "vocabulary" && (
        <VocabularyPage
          vocabulary={state.vocabulary}
          schedules={state.schedules}
          onReview={handleSm2Review}
          onAddManual={(form) =>
            handleSaveWord({
              word: form.lemma,
              lemma: form.lemma,
              article: form.article,
              plural: form.plural,
              partOfSpeech: form.partOfSpeech,
              english: form.english,
              contextualMeaning: "Added manually by learner",
              exampleSentence: form.exampleSentence || form.lemma,
            })
          }
          onAddBatch={handleSaveWordBatch}
          onDelete={(id) =>
            setState((prev) => {
              const nextSched = { ...prev.schedules };
              delete nextSched[id];
              return {
                ...prev,
                vocabulary: prev.vocabulary.filter((v) => v.id !== id),
                schedules: nextSched,
              };
            })
          }
          onOpenSourceContent={(cid) => handleOpenContent(cid, "reading")}
        />
      )}

      {route === "grammar" && (
        <GrammarPage
          grammar={state.grammar}
          currentLevel={state.profile.currentLevel}
          onSaveExercises={(conceptId: string, exercises: GrammarExerciseItem[]) =>
            setState((prev) => ({
              ...prev,
              grammar: prev.grammar.map((g) =>
                g.id === conceptId ? { ...g, exercises } : g
              ),
            }))
          }
          onExerciseAttempt={(conceptId: string, isCorrect: boolean, prompt: string) => {
            setState((prev) => ({
              ...prev,
              grammar: prev.grammar.map((g) =>
                g.id === conceptId
                  ? {
                      ...g,
                      understoodScore: clampSkill(
                        g.understoodScore + (isCorrect ? 5 : -2)
                      ),
                      errorCount: g.errorCount + (isCorrect ? 0 : 1),
                    }
                  : g
              ),
              attempts: [
                {
                  id: `gr-${Date.now()}`,
                  kind: "grammar",
                  skill: "grammar",
                  isCorrect,
                  score: isCorrect ? 1 : 0,
                  promptSummary: prompt,
                  createdAt: new Date().toISOString(),
                },
                ...prev.attempts.slice(0, 199),
              ],
              profile: {
                ...prev.profile,
                skills: {
                  ...prev.profile.skills,
                  grammar: clampSkill(prev.profile.skills.grammar + (isCorrect ? 2 : -1)),
                },
              },
            }));
          }}
          onTokensUsed={(tokens, cached) => handleTokensUsed("exercises", tokens, cached)}
          onError={reportError}
        />
      )}

      {route === "progress" && (
        <ProgressPage
          profile={state.profile}
          vocabulary={state.vocabulary}
          grammar={state.grammar}
          attempts={state.attempts}
          conversations={state.conversations}
          writings={state.writings}
        />
      )}

      {route === "settings" && (
        <SettingsPage
          state={state}
          providerStatus={providerStatus}
          onUpdateProfile={(patch: Partial<UserProfile>) =>
            setState((prev) => ({
              ...prev,
              profile: { ...prev.profile, ...patch },
            }))
          }
          onClearWordCache={() =>
            setState((prev) => ({ ...prev, wordCache: {} }))
          }
          onImportState={(next) => {
            const hydrated = hydrateState(next);
            setState(hydrated);
            if (hydrated.contents[0]) setActiveContentId(hydrated.contents[0].id);
          }}
          onResetAll={() => {
            const fresh = buildInitialState();
            localStorageAdapter.clear();
            setState(fresh);
            setActiveContentId(fresh.contents[0].id);
            notify("All local progress has been reset.");
          }}
          onNotify={notify}
          onError={reportError}
        />
      )}

      <ContentGeneratorModal
        open={generatorOpen}
        onClose={() => setGeneratorOpen(false)}
        defaultLevel={state.profile.currentLevel}
        recycleWords={recycleWords}
        weakGrammar={weakGrammar}
        onCreated={(item, tokens, cached) => {
          setState((prev) => ({
            ...prev,
            contents: [item, ...prev.contents],
            tokenLedger: addTokenUsage(prev.tokenLedger, "content", tokens, cached),
          }));
          setActiveContentId(item.id);
          setRoute("reading");
          notify(`Generated “${item.title}” (${item.level}).`);
        }}
        onError={reportError}
      />

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#162B49] text-white text-sm px-4 py-2.5 rounded-lg shadow-lg"
        >
          {toast}
        </div>
      )}
    </SidebarShell>
  );
}
