export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type AppRoute =
  | "home"
  | "explore"
  | "reading"
  | "listening"
  | "speaking"
  | "vocabulary"
  | "grammar"
  | "progress"
  | "settings";

export type ContentType =
  | "short_story"
  | "long_story"
  | "dialogue"
  | "news_style"
  | "article"
  | "travel"
  | "university"
  | "culture"
  | "science_tech"
  | "personal"
  | "fiction"
  | "everyday";

export type VocabStatus =
  | "new"
  | "recognized"
  | "remembered"
  | "active"
  | "needs_revision";

export type QuestionType =
  | "multiple_choice"
  | "true_false"
  | "fill_blank"
  | "sentence_order"
  | "short_answer";

export type TokenCategory =
  | "explanations"
  | "exercises"
  | "conversation"
  | "content"
  | "contingency";

export interface SkillScores {
  reading: number;
  listening: number;
  vocabulary: number;
  grammar: number;
  speaking: number;
  writing: number;
}

export interface UserProfile {
  id: string;
  name: string;
  languageCode: "de";
  targetLanguageName: string;
  currentLevel: CefrLevel;
  startingLevel: CefrLevel;
  dailyGoalMinutes: number;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  englishHintMode: "hidden" | "on_demand" | "assisted";
  playbackRate: number;
  preferredTopics: string[];
  recurringMistakes: string[];
  skills: SkillScores;
  totalMinutes: number;
  storiesCompleted: number;
  listeningSessions: number;
  dailyActivity: Record<string, { minutes: number; stories: number; reviews: number; listening: number }>;
  onboarded: boolean;
}

export interface Speaker {
  id: string;
  name: string;
  role: string;
}

export interface SentenceItem {
  id: string;
  speakerId?: string;
  german: string;
  english: string;
  grammarNote?: string;
}

export interface ContentVocabHint {
  word: string;
  lemma: string;
  article?: string;
  plural?: string;
  conjugation?: string;
  partOfSpeech: string;
  english: string;
  contextualMeaning: string;
  caseAndOrder?: string;
  exampleSentence: string;
}

export interface ComprehensionQuestion {
  id: string;
  type: QuestionType;
  skill: "reading" | "listening";
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  referenceSentenceId?: string;
}

export interface ComplexityReport {
  targetLevel: string;
  estimatedLevel: string;
  wordCount: number;
  sentenceCount: number;
  avgSentenceLength: number;
  lexicalDiversity: number;
  subordinateClauseRate: number;
  longWordRate: number;
  matchesTarget: boolean;
  note: string;
}

export interface ContentIssueReport {
  id: string;
  contentId: string;
  reason: string;
  note: string;
  createdAt: string;
}

export interface ContentItem {
  id: string;
  languageCode: "de";
  title: string;
  summaryEn: string;
  level: CefrLevel;
  contentType: ContentType;
  topic: string;
  readingMinutes: number;
  imageUrl?: string;
  speakers: Speaker[];
  sentences: SentenceItem[];
  keyVocabulary: ContentVocabHint[];
  grammarTargets: string[];
  comprehensionQuestions: ComprehensionQuestion[];
  simplificationGuidance: string;
  source: "starter" | "generated";
  audioDeferred?: boolean;
  completed: boolean;
  listened: boolean;
  bookmarkedSentenceIds: string[];
  lastReadAt?: string;
  createdAt: string;
  complexity?: ComplexityReport;
}

export interface VocabularyItem {
  id: string;
  languageCode: "de";
  word: string;
  lemma: string;
  article: string;
  plural: string;
  conjugation?: string;
  partOfSpeech: string;
  english: string;
  contextualMeaning: string;
  exampleSentence: string;
  sourceContentId?: string;
  sourceTitle?: string;
  status: VocabStatus;
  encounters: number;
  lastSeenAt: string;
  createdAt: string;
}

export interface ReviewSchedule {
  vocabId: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string; // ISO
  lastRating?: "again" | "hard" | "good" | "easy";
  history: Array<{ date: string; rating: "again" | "hard" | "good" | "easy" }>;
}

export interface GrammarExerciseItem {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface GrammarTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface GrammarSection {
  heading: string;
  body: string;
  points?: string[];
}

export interface GrammarMistakePair {
  wrong: string;
  right: string;
  why: string;
}

export interface GrammarConcept {
  id: string;
  languageCode: "de";
  chapterNumber?: number;
  title: string;
  germanTitle: string;
  cefr: CefrLevel;
  category: "Cases" | "Verbs" | "Sentence Structure" | "Nouns & Pronouns" | "Modals & Mood";
  summary: string;
  quickPattern: string;
  encounteredCount: number;
  understoodScore: number; // 0..100
  errorCount: number;
  chapterOverview?: string;
  sections?: GrammarSection[];
  tables?: GrammarTable[];
  triggerWords?: string[];
  commonMistakes?: GrammarMistakePair[];
  examples: Array<{ sentence: string; translation?: string; explanation: string; sourceTitle?: string }>;
  builtInChecks?: GrammarExerciseItem[];
  exercises?: GrammarExerciseItem[];
}

export interface LearningAttempt {
  id: string;
  kind: "reading_quiz" | "listening_quiz" | "dictation" | "grammar" | "writing" | "speaking";
  contentId?: string;
  skill: keyof SkillScores;
  isCorrect: boolean;
  score: number; // 0..1
  promptSummary: string;
  userAnswer?: string;
  referenceSentence?: string;
  note?: string;
  createdAt: string;
}

export interface ConversationMessage {
  id: string;
  role: "user" | "partner";
  text: string;
  english?: string;
  gentleTip?: string;
  usefulExpression?: string;
  timestamp: string;
}

export interface ConversationFeedback {
  summary: string;
  corrections: Array<{ original: string; corrected: string; explanation: string }>;
  naturalExpressions: Array<{ german: string; english: string }>;
  newVocabulary: Array<{ word: string; article?: string; english: string }>;
  grammarWeaknesses: string[];
  recommendedPractice: string;
}

export interface ConversationSession {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  level: CefrLevel;
  messages: ConversationMessage[];
  targetVocab: string[];
  status: "active" | "completed";
  feedback?: ConversationFeedback;
  createdAt: string;
  updatedAt: string;
}

export interface WritingIssue {
  original: string;
  correction: string;
  type: string;
  explanation: string;
}

export interface WritingEvaluation {
  overallScore: number;
  strengthNote: string;
  correctedVersion: string;
  naturalAlternative: string;
  issues: WritingIssue[];
  grammarTags?: string[];
}

export interface WritingSubmission {
  id: string;
  category: string;
  promptTitle: string;
  promptText: string;
  level: CefrLevel;
  draft: string;
  evaluation: WritingEvaluation;
  rewriteDraft?: string;
  rewriteEvaluation?: WritingEvaluation;
  createdAt: string;
}

export interface WordExplanation {
  word: string;
  lemma: string;
  article?: string;
  plural?: string;
  conjugation?: string;
  partOfSpeech: string;
  english: string;
  contextualMeaning: string;
  caseAndOrder?: string;
  exampleSentence: string;
  cached?: boolean;
}

export interface TokenUsageLedger {
  budgetTotal: number;
  allocations: Record<TokenCategory, number>;
  used: Record<TokenCategory, number>;
  totalRequests: number;
  cacheHits: number;
}

export interface AppState {
  version: number;
  profile: UserProfile;
  contents: ContentItem[];
  vocabulary: VocabularyItem[];
  schedules: Record<string, ReviewSchedule>;
  grammar: GrammarConcept[];
  attempts: LearningAttempt[];
  conversations: ConversationSession[];
  writings: WritingSubmission[];
  wordCache: Record<string, WordExplanation>;
  reports: ContentIssueReport[];
  tokenLedger: TokenUsageLedger;
}

export interface ProviderStatus {
  activeProvider: "openai-compatible" | "gemini" | "unconfigured";
  model: string;
  hasTts: boolean;
  endpointLabel: string;
}
