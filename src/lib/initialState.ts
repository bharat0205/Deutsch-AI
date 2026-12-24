import { AppState, CefrLevel, ContentItem, TokenCategory, VocabularyItem } from "../types";
import { enrichGrammarWithChapters, INITIAL_GRAMMAR_CATALOG } from "../data/grammarCatalog";
import { STARTER_CONTENTS } from "../data/starterContent";
import { EXTRA_STARTER_CONTENTS } from "../data/starterContentExtra";
import { CURRENT_SCHEMA_VERSION } from "./storage";
import { createInitialSchedule } from "./sm2";

export const ALL_STARTER_CONTENTS: ContentItem[] = [
  ...STARTER_CONTENTS,
  ...EXTRA_STARTER_CONTENTS,
];

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function buildInitialState(): AppState {
  const starterVocab: VocabularyItem[] = [
    {
      id: "vocab-hafermilch",
      languageCode: "de",
      word: "Hafermilch",
      lemma: "Hafermilch",
      article: "die",
      plural: "–",
      partOfSpeech: "Noun",
      english: "oat milk",
      contextualMeaning: "Plant milk offered at the neighborhood café.",
      exampleSentence: "Nur ein bisschen Hafermilch, bitte.",
      sourceContentId: "starter-a1-cafe",
      sourceTitle: "Ein Morgen im Café am Markt",
      status: "new",
      encounters: 1,
      lastSeenAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    },
    {
      id: "vocab-baeckerei",
      languageCode: "de",
      word: "Bäckerei",
      lemma: "Bäckerei",
      article: "die",
      plural: "Bäckereien",
      partOfSpeech: "Noun",
      english: "bakery",
      contextualMeaning: "Small corner bakery visited every morning.",
      exampleSentence: "Direkt um die Ecke gibt es eine kleine Bäckerei.",
      sourceContentId: "starter-a1-munich",
      sourceTitle: "Meine erste Woche in München",
      status: "recognized",
      encounters: 2,
      lastSeenAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    },
    {
      id: "vocab-umsteigen",
      languageCode: "de",
      word: "umsteigen",
      lemma: "umsteigen",
      article: "",
      plural: "",
      conjugation: "steigt um · stieg um · ist umgestiegen",
      partOfSpeech: "Verb",
      english: "to transfer (trains/buses)",
      contextualMeaning: "Switching trains in Mannheim onto the S-Bahn.",
      exampleSentence: "Muss ich unterwegs noch einmal umsteigen?",
      sourceContentId: "starter-a2-station",
      sourceTitle: "Am Bahnhof nach Heidelberg",
      status: "needs_revision",
      encounters: 1,
      lastSeenAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    },
    {
      id: "vocab-anmeldefrist",
      languageCode: "de",
      word: "Anmeldefrist",
      lemma: "Anmeldefrist",
      article: "die",
      plural: "Anmeldefristen",
      partOfSpeech: "Noun",
      english: "registration deadline",
      contextualMeaning: "Cutoff date for registering for a university seminar.",
      exampleSentence: "Ich frage nach, weil ich die Anmeldefrist nicht verpassen möchte.",
      sourceContentId: "starter-b1-uni",
      sourceTitle: "Sprechstunde an der Universität",
      status: "new",
      encounters: 1,
      lastSeenAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    },
  ];

  const schedules: AppState["schedules"] = {};
  starterVocab.forEach((v) => {
    schedules[v.id] = createInitialSchedule(v.id);
  });

  const today = todayKey();

  return {
    version: CURRENT_SCHEMA_VERSION,
    profile: {
      id: "local-learner",
      name: "Learner",
      languageCode: "de",
      targetLanguageName: "German",
      currentLevel: "A1",
      startingLevel: "A1",
      dailyGoalMinutes: 20,
      streakDays: 1,
      lastActiveDate: today,
      englishHintMode: "on_demand",
      playbackRate: 0.95,
      preferredTopics: ["University & study", "Everyday life", "Cafés & food", "Travel & trains"],
      recurringMistakes: [],
      skills: {
        reading: 42,
        listening: 34,
        vocabulary: 38,
        grammar: 35,
        speaking: 24,
        writing: 22,
      },
      totalMinutes: 0,
      storiesCompleted: 0,
      listeningSessions: 0,
      dailyActivity: {
        [today]: { minutes: 0, stories: 0, reviews: 0, listening: 0 },
      },
      onboarded: true,
    },
    contents: ALL_STARTER_CONTENTS,
    vocabulary: starterVocab,
    schedules,
    grammar: INITIAL_GRAMMAR_CATALOG,
    attempts: [],
    conversations: [],
    writings: [],
    wordCache: {},
    reports: [],
    tokenLedger: {
      budgetTotal: 9_000_000,
      allocations: {
        explanations: 3_000_000,
        exercises: 2_000_000,
        conversation: 2_000_000,
        content: 1_200_000,
        contingency: 800_000,
      },
      used: {
        explanations: 0,
        exercises: 0,
        conversation: 0,
        content: 0,
        contingency: 0,
      },
      totalRequests: 0,
      cacheHits: 0,
    },
  };
}

export function hydrateState(saved: AppState | null): AppState {
  if (!saved) return buildInitialState();

  const existingIds = new Set((saved.contents || []).map((c) => c.id));
  const missingStarters = ALL_STARTER_CONTENTS.filter((item) => !existingIds.has(item.id));
  const mergedContents = [...(saved.contents || []), ...missingStarters];
  const mergedGrammar = enrichGrammarWithChapters(saved.grammar || []);
  const fresh = buildInitialState();

  return {
    ...fresh,
    ...saved,
    version: CURRENT_SCHEMA_VERSION,
    profile: { ...fresh.profile, ...(saved.profile || {}) },
    contents: mergedContents,
    vocabulary: saved.vocabulary || fresh.vocabulary,
    schedules: saved.schedules || fresh.schedules,
    grammar: mergedGrammar,
    attempts: saved.attempts || [],
    conversations: saved.conversations || [],
    writings: saved.writings || [],
    wordCache: saved.wordCache || {},
    reports: saved.reports || [],
    tokenLedger: saved.tokenLedger || fresh.tokenLedger,
  };
}

export const LEVEL_SEQUENCE: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function stepCefrLevel(level: CefrLevel, delta: -1 | 1): CefrLevel {
  const idx = LEVEL_SEQUENCE.indexOf(level);
  const next = Math.min(LEVEL_SEQUENCE.length - 1, Math.max(0, idx + delta));
  return LEVEL_SEQUENCE[next];
}

export function getNextRecommendedContent(
  contents: ContentItem[],
  currentLevel: CefrLevel,
  preferredTopics: string[]
): ContentItem {
  const unread = contents.filter((c) => !c.completed);
  const pool = unread.length > 0 ? unread : contents;
  const levelIdx = LEVEL_SEQUENCE.indexOf(currentLevel);

  const scored = pool.map((item) => {
    const itemIdx = LEVEL_SEQUENCE.indexOf(item.level);
    let score = 0;
    if (itemIdx === levelIdx) score += 10;
    else if (itemIdx === levelIdx + 1) score += 6; // i+1 stretch
    else if (itemIdx === levelIdx - 1) score += 3;
    if (preferredTopics.includes(item.topic)) score += 4;
    if (item.imageUrl) score += 1;
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].item;
}

export function addTokenUsage(
  ledger: AppState["tokenLedger"],
  category: TokenCategory,
  tokens: number,
  cached: boolean
): AppState["tokenLedger"] {
  if (cached) {
    return {
      ...ledger,
      cacheHits: ledger.cacheHits + 1,
    };
  }
  return {
    ...ledger,
    used: {
      ...ledger.used,
      [category]: ledger.used[category] + Math.max(0, tokens),
    },
    totalRequests: ledger.totalRequests + 1,
  };
}

export function formatContentTypeLabel(type: string): string {
  const map: Record<string, string> = {
    short_story: "Short story",
    long_story: "Long story",
    dialogue: "Dialogue",
    news_style: "News style",
    article: "Article",
    travel: "Travel",
    university: "University",
    culture: "Culture",
    science_tech: "Science & tech",
    personal: "Personal essay",
    fiction: "Fiction",
    everyday: "Everyday",
  };
  return map[type] || "Reading";
}
